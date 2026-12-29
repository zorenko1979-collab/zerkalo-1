// POST /api/chat/tts (файл api/chat/tts.js) — озвучка ответа (режим «Качественный»).
// Тело: { text, voice? }  (text до 1200 символов; длинные ответы клиент режет по предложениям)
// Ответ: audio/mpeg или { code, error }.
const v = require('../lib/voice-common');

const VOICES = ['alloy', 'ash', 'ballad', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer', 'verse'];
const CHARS_PER_SEC = 15; // ~900 символов в минуту речи

// Тестовый звук: короткий тон, длина зависит от текста (чтобы проверить очередь и перебивание без OpenAI)
function mockWav(seconds) {
  const rate = 16000, n = Math.round(rate * seconds), buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const env = Math.min(1, i / 800, (n - i) / 800);
    buf.writeInt16LE(Math.round(Math.sin(2 * Math.PI * 330 * i / rate) * 5000 * env), 44 + i * 2);
  }
  return buf;
}

module.exports = async (req, res) => {
  const cfg = v.config();
  if (!await v.guard(req, res, cfg)) return;

  const body = await v.readJson(req, 20000).catch(() => ({}));
  const text = String(body.text || '').trim().slice(0, 1200);
  if (!text) return v.send(res, 400, { code: 'empty', error: 'Нет текста' });
  const voice = VOICES.includes(body.voice) ? body.voice : cfg.ttsVoice;

  const seconds = text.length / CHARS_PER_SEC;
  const r = await v.reserve(req, cfg, seconds, text.length / 1000 * cfg.ttsPer1k);
  if (!r.ok) return v.send(res, r.status, r.body);
  res.setHeader('X-Voice-Usage', r.usage);

  if (!cfg.key) {
    const wav = mockWav(Math.min(4, 0.6 + seconds / 4));
    res.statusCode = 200;
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'no-store');
    return res.end(wav);
  }

  try {
    const payload = { model: cfg.ttsModel, voice, input: text, response_format: 'mp3' };
    if (cfg.ttsInstructions) payload.instructions = cfg.ttsInstructions;
    const ai = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + cfg.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload), signal: AbortSignal.timeout(25000),
    });
    if (!ai.ok) throw Object.assign(new Error('openai ' + ai.status), { status: ai.status });
    const audio = Buffer.from(await ai.arrayBuffer());
    res.statusCode = 200;
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    return res.end(audio);
  } catch (e) {
    console.error('voice upstream:', e.message); // видно в Vercel → Logs
    await r.rollback();
    return v.send(res, 502, { code: 'upstream', reason: e.status ? 'openai_' + e.status : e.name, error: 'Сервис озвучки не ответил' });
  }
};

