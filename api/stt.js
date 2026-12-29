// POST /api/chat/stt (файл api/chat/stt.js) — распознавание речи (режим «Качественный»).
// Тело запроса: аудио как есть (audio/webm, audio/mp4, audio/ogg, audio/wav).
// Заголовки: X-Voice-Device (анонимный id), X-Voice-Duration (сек), X-Voice-Lang (auto|uk|ru|en),
//            X-Zerkalo-Access-Code (если используется).
// Ответ: { text } или { code, error }.
const v = require('../lib/voice-common');

const MAX_BYTES = 3 * 1024 * 1024; // ~1–3 минуты речи
const EXT = { 'audio/webm': 'webm', 'audio/mp4': 'mp4', 'audio/mpeg': 'mp3', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/x-m4a': 'm4a' };

module.exports = async (req, res) => {
  const cfg = v.config();
  if (!await v.guard(req, res, cfg)) return;

  let audio;
  try { audio = await v.readRaw(req, MAX_BYTES); }
  catch (e) { return v.send(res, e.code === 'size' ? 413 : 400, { code: 'size', error: 'Слишком длинная фраза' }); }
  if (audio.length < 1500) return v.send(res, 200, { text: '' }); // тишина / щелчок

  // Длительность: берём заявленную клиентом, но не меньше оценки по размеру файла
  const claimed = Math.min(120, Math.max(0.5, Number(req.headers['x-voice-duration']) || 0));
  const seconds = Math.max(claimed, audio.length / 16000);
  const r = await v.reserve(req, cfg, seconds, seconds / 60 * cfg.sttPerMin);
  if (!r.ok) return v.send(res, r.status, r.body);
  res.setHeader('X-Voice-Usage', r.usage);

  const type = String(req.headers['content-type'] || 'audio/webm').split(';')[0].trim();
  const lang = String(req.headers['x-voice-lang'] || 'auto');

  if (!cfg.key) { // тестовый режим без OpenAI
    return v.send(res, 200, { text: `[тест] распознано ${seconds.toFixed(1)} с речи`, mock: true });
  }

  try {
    const form = new FormData();
    form.append('file', new Blob([audio], { type }), 'speech.' + (EXT[type] || 'webm'));
    form.append('model', cfg.sttModel);
    form.append('response_format', 'json');
    if (['uk', 'ru', 'en'].includes(lang)) form.append('language', lang);
    const ai = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST', headers: { Authorization: 'Bearer ' + cfg.key }, body: form, signal: AbortSignal.timeout(25000),
    });
    if (!ai.ok) throw Object.assign(new Error('openai ' + ai.status), { status: ai.status });
    const data = await ai.json();
    return v.send(res, 200, { text: String(data.text || '').trim() });
  } catch (e) {
    console.error('voice upstream:', e.message); // видно в Vercel → Logs
    await r.rollback();
    return v.send(res, 502, { code: 'upstream', reason: e.status ? 'openai_' + e.status : e.name, error: 'Сервис распознавания не ответил' });
  }
};

