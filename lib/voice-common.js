// Общая логика платного голоса: настройки, проверка доступа, лимиты, учёт.
// Используется api/stt.js и api/tts.js. Зависимостей нет (Node 18+, глобальный fetch).
//
// Переменные окружения (Vercel → Settings → Environment Variables):
//   OPENAI_API_KEY                 ключ OpenAI (тот же, что для чата). Без него — тестовый режим (mock).
//   VOICE_PAID_ENABLED             "false" = платный голос полностью выключен (по умолчанию включён)
//   VOICE_STT_MODEL                модель распознавания (по умолчанию gpt-4o-mini-transcribe)
//   VOICE_TTS_MODEL                модель озвучки (по умолчанию gpt-4o-mini-tts)
//   VOICE_TTS_VOICE                голос по умолчанию (nova)
//   VOICE_TTS_INSTRUCTIONS         необязательно: манера речи для озвучки
//   VOICE_LIMIT_DEVICE_SEC_DAY     секунд платного голоса в сутки на устройство/код (1200 = 20 мин)
//   VOICE_LIMIT_IP_SEC_DAY         секунд в сутки с одного IP (6000 = 100 мин, запас для мобильных сетей)
//   VOICE_MONTHLY_BUDGET_USD       общий месячный лимит на все платные голосовые функции (5)
//   VOICE_COST_STT_PER_MIN         оценка цены распознавания, $/мин (0.006, с запасом)
//   VOICE_COST_TTS_PER_1K_CHARS    оценка цены озвучки, $ за 1000 символов (0.02, с запасом)
//   UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN  (или KV_REST_API_URL / KV_REST_API_TOKEN)
//   Account identity is verified by lib/account-auth.js before each paid request.
//   VOICE_LIMITS_MEMORY            "1" только для локальной проверки: счётчики в памяти вместо Redis

const crypto = require('crypto');
const accountAuth = require('./account-auth');
const dailyQuota = require('./daily-quota');

const env = (k, d) => (process.env[k] === undefined || process.env[k] === '' ? d : process.env[k]);
const num = (k, d) => { const v = Number(env(k, d)); return Number.isFinite(v) && v >= 0 ? v : d; };

function config() {
  return {
    enabled: String(env('VOICE_PAID_ENABLED', 'true')).toLowerCase() !== 'false',
    key: env('OPENAI_API_KEY', ''),
    sttModel: env('VOICE_STT_MODEL', 'gpt-4o-mini-transcribe'),
    ttsModel: env('VOICE_TTS_MODEL', 'gpt-4o-mini-tts'),
    ttsVoice: env('VOICE_TTS_VOICE', 'nova'),
    ttsInstructions: env('VOICE_TTS_INSTRUCTIONS', ''),
    devSecDay: Math.min(600,num('VOICE_LIMIT_DEVICE_SEC_DAY',600)),
    ipSecDay: num('VOICE_LIMIT_IP_SEC_DAY', 6000),
    budgetMicro: Math.round(num('VOICE_MONTHLY_BUDGET_USD', 5) * 1e6),
    sttPerMin: num('VOICE_COST_STT_PER_MIN', 0.006),
    ttsPer1k: num('VOICE_COST_TTS_PER_1K_CHARS', 0.02),
    redisUrl: env('UPSTASH_REDIS_REST_URL', env('KV_REST_API_URL', '')),
    redisToken: env('UPSTASH_REDIS_REST_TOKEN', env('KV_REST_API_TOKEN', '')),
    memory: env('VOICE_LIMITS_MEMORY', '') === '1',
  };
}

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

// Запросы только со своего сайта (чтобы чужие страницы не тратили ваш лимит)
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch (e) { return false; }
}

function clientIp(req) {
  const xf = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return xf || String(req.headers['x-real-ip'] || req.socket?.remoteAddress || 'unknown');
}

// Кого считаем «пользователем»: код доступа (если есть) или анонимный id устройства
function identity(req, cfg) {
  return req.zerkaloAccountUser ? {id:'a_'+req.zerkaloAccountUser} : {error:'code'};
}

const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 24);
const day = () => new Date().toISOString().slice(0, 10).replace(/-/g, '');
const month = () => new Date().toISOString().slice(0, 7).replace('-', '');

// ---- хранилище счётчиков ----
const mem = new Map();
async function pipeline(cfg, cmds) {
  if (cfg.redisUrl && cfg.redisToken) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 2500);
    try {
      const r = await fetch(cfg.redisUrl.replace(/\/$/, '') + '/pipeline', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + cfg.redisToken, 'Content-Type': 'application/json' },
        body: JSON.stringify(cmds),
        signal: ctl.signal,
      });
      if (!r.ok) throw new Error('redis ' + r.status);
      const out = await r.json();
      if (!Array.isArray(out) || out.some(x => x && x.error)) throw new Error('redis error');
      return out.map(x => x.result);
    } finally { clearTimeout(t); }
  }
  if (cfg.memory) {
    return cmds.map(([op, k, v]) => {
      if (op === 'INCRBY') { const n = (mem.get(k) || 0) + Number(v); mem.set(k, n); return n; }
      if (op === 'DECRBY') { const n = (mem.get(k) || 0) - Number(v); mem.set(k, n); return n; }
      return 1; // EXPIRE
    });
  }
  throw new Error('no accounting storage');
}

// Резервирует расход ДО обращения к OpenAI. Если любой лимит превышен — откатывает и отказывает.
// Если учёт недоступен — отказывает (платный запрос не проходит без учёта).
async function reserve(req, cfg, seconds, costUsd) {
  const who = identity(req, cfg);
  if (who.error === 'code') return { status: 401, body: { code: 'auth', reason: 'voice_code', error: 'Нужен код доступа' } };
  if (who.error) return { status: 400, body: { code: 'device', error: 'Нет id устройства' } };

  const sec = Math.max(1, Math.ceil(seconds));
  const micro = Math.max(1, Math.ceil(costUsd * 1e6));
  const kDev = `voice:u:${who.id}:${day()}`;
  const kIp = `voice:ip:${hash(clientIp(req))}:${day()}`;
  const kMon = `voice:budget:${month()}`;

  let r;
  try {
    r = await pipeline(cfg, [
      ['INCRBY', kDev, sec], ['EXPIRE', kDev, 172800],
      ['INCRBY', kIp, sec], ['EXPIRE', kIp, 172800],
      ['INCRBY', kMon, micro], ['EXPIRE', kMon, 3456000],
    ]);
  } catch (e) {
    return { status: 503, body: { code: 'accounting', error: 'Учёт лимитов недоступен, платный голос временно выключен' } };
  }
  const [dev, , ip, , mon] = r.map(Number);
  const over = dev > cfg.devSecDay ? 'device' : ip > cfg.ipSecDay ? 'ip' : mon > cfg.budgetMicro ? 'budget' : null;
  const rollback = () => pipeline(cfg, [['DECRBY', kDev, sec], ['DECRBY', kIp, sec], ['DECRBY', kMon, micro]]).catch(() => {});
  if (over) {
    await rollback();
    return { status: 429, body: { code: 'limit', scope: over, error: 'Лимит платного голоса исчерпан' } };
  }
  // Supabase also enforces an atomic per-account daily quota. Preserve existing
  // IP/month budget protection, and roll back Redis if DB denies admission.
  const daily=await dailyQuota.reserve(req,'voice',sec);
  if(!daily.ok){await rollback();return {status:daily.status,body:daily.body};}
  // сколько уже учтено: видно в журнале ?vdebug, удобно проверять лимиты на своём сервере
  const usage = `${dev}/${cfg.devSecDay}s;ip=${ip}/${cfg.ipSecDay}s;month=$${(mon / 1e6).toFixed(4)}/$${(cfg.budgetMicro / 1e6).toFixed(2)}`;
  return { ok: true, rollback, usage };
}

// All paid voice routes share the verified account boundary, not a device-provided ID.
async function guard(req, res, cfg) {
  if (req.method !== 'POST') { send(res, 405, {code:'method',error:'Method not allowed'}); return false; }
  if (!await accountAuth.requireAccount(req,res)) return false;
  if (!cfg.enabled) { send(res, 403, {code:'disabled',error:'Платный голос выключен на сервере'}); return false; }
  return true;
}

function readRaw(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size > maxBytes) { reject(Object.assign(new Error('too big'), { code: 'size' })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJson(req, maxBytes) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch (e) { return {}; } }
  const raw = await readRaw(req, maxBytes);
  try { return JSON.parse(raw.toString('utf8') || '{}'); } catch (e) { return {}; }
}

module.exports = { config, send, guard, reserve, readRaw, readJson };

