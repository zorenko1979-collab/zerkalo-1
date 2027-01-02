/* ЗЕРКАЛО — голосовой режим (этап 2).
   Подключается одной строкой перед </body>:  <script src="voice.js"></script>
   Ничего не меняет в логике чата: распознанная фраза уходит через существующую кнопку отправки,
   поэтому память, профили, история и формат запросов остаются прежними. Ответ берётся из нового
   пузыря ЗЕРКАЛА и озвучивается. Настройки хранятся отдельно: zerkalo_voice_v1, zerkalo_voice_device. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  if (!$('chatsend') || !$('chatmessage') || !$('chatlog')) return;

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const FREE_OK = !!SR && 'speechSynthesis' in window;
  const PAID_OK = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  const VOICES = [['nova', 'Нова (женский)'], ['shimmer', 'Шиммер (женский)'], ['coral', 'Корал (женский)'], ['sage', 'Сейдж (спокойный)'], ['alloy', 'Эллой (нейтральный)'], ['echo', 'Эхо (мужской)'], ['onyx', 'Оникс (низкий мужской)'], ['ash', 'Эш (мужской)']];

  /* ---------- настройки ---------- */
  const KEY = 'zerkalo_voice_v1';
  // rate — скорость речи (0.8–1.3), pause — тишина перед отправкой фразы (мс), gender — голос бесплатного режима
  const RATES = [[0.8, 'Медленно'], [0.9, 'Чуть медленнее'], [1, 'Обычно'], [1.15, 'Чуть быстрее'], [1.3, 'Быстро']];
  const PAUSES = [[1500, 'Короткая (~1,5 с)'], [2000, 'Средняя (~2 с)'], [3000, 'Длинная (~3 с)']];
  const S = Object.assign({ mode: 'free', lang: 'auto', voice: 'nova', rate: 1, pause: 1500, gender: 'female' }, (() => { try { return JSON.parse(window.ZerkaloStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  if (!RATES.some(([r]) => r === S.rate)) S.rate = 1;
  if (S.pause === 2500) S.pause = 2000; else if (S.pause === 3500) S.pause = 3000; // прежние значения
  if (!PAUSES.some(([p]) => p === S.pause)) S.pause = 1500;
  if (S.gender !== 'male') S.gender = 'female';
  const save = () => { try { window.ZerkaloStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const deviceId = (() => {
    let id = window.ZerkaloStorage.getItem('zerkalo_voice_device');
    if (!/^[a-zA-Z0-9-]{16,64}$/.test(id || '')) {
      id = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2));
      try { window.ZerkaloStorage.setItem('zerkalo_voice_device', id); } catch (e) {}
    }
    return id;
  })();
  try { sessionStorage.removeItem('zerkalo_voice_code'); } catch (e) {} // прежние версии хранили код, теперь вход общий с чатом

  /* ---------- оформление ---------- */
  const css = document.createElement('style');
  css.textContent = `
#voiceBtn.on{background:rgba(120,220,190,.28)}
.composer.has-text #voiceBtn{display:none}
.composer textarea::placeholder{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media (max-width:400px){.composer .icon-btn{width:40px}.composer{gap:2px}}
#voicebar{display:none;align-items:center;gap:12px;max-width:640px;width:100%;margin:0 auto 8px;padding:10px 14px;border-radius:22px;
  background:var(--glass-strong,rgba(28,34,34,.62));border:1px solid var(--glass-border,rgba(255,255,255,.14));
  -webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#f2f4f3}
body.voice-on #voicebar{display:flex}
#voiceOrb{flex:none;width:44px;height:44px;border-radius:50%;border:0;cursor:pointer;background:rgba(255,255,255,.14);
  box-shadow:0 0 0 calc(var(--lvl,0)*14px) rgba(120,220,190,.25);transition:box-shadow .08s,background .2s}
#voicebar[data-st=listening] #voiceOrb{background:rgba(120,220,190,.55)}
#voicebar[data-st=hearing] #voiceOrb{background:rgba(120,220,190,.9)}
#voicebar[data-st=thinking] #voiceOrb{background:rgba(255,255,255,.3);animation:vpulse 1s infinite}
#voicebar[data-st=speaking] #voiceOrb{background:rgba(170,190,255,.7)}
#voicebar[data-st=tap] #voiceOrb{background:rgba(255,255,255,.22);outline:2px dashed rgba(255,255,255,.5)}
@keyframes vpulse{50%{opacity:.45}}
#voiceText{flex:1;min-width:0;font-size:14px;line-height:1.35}
#voiceText small{display:block;opacity:.6;font-size:12px}
#voicebar,#voicebar *{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:manipulation}
#voiceStop{flex:none;border:0;border-radius:16px;padding:8px 12px;background:rgba(255,255,255,.12);color:inherit;font:inherit;cursor:pointer}
.voice-card label{display:block;margin:8px 0 4px}
.voice-card .row{display:flex;gap:8px;flex-wrap:wrap}
.voice-card .row button{flex:1;min-width:120px}
.voice-card .row button.active{outline:2px solid rgba(120,220,190,.8)}
.voice-card .hint{font-size:12px;opacity:.7;margin-top:6px}`;
  document.head.appendChild(css);

  const btn = document.createElement('button');
  btn.id = 'voiceBtn'; btn.type = 'button'; btn.className = 'icon-btn';
  btn.setAttribute('aria-label', 'Голосовой режим');
  btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/></svg>';
  $('composer').insertBefore(btn, $('micBtn') || $('chatsend'));

  const bar = document.createElement('div');
  bar.id = 'voicebar';
  bar.innerHTML = '<button id="voiceOrb" type="button" aria-label="Говорить / перебить"></button><div id="voiceText"></div><button id="voiceStop" type="button">Стоп</button>';
  $('composer').parentNode.insertBefore(bar, $('composer'));

  const setState = (st, text, sub) => {
    bar.dataset.st = st;
    $('voiceText').innerHTML = '';
    // Hide recognized words in the full-screen reflection, not the voice state or error.
    if(st==='hearing' && /^Слышу:/.test(text||'')){
      const full=document.createElement('span');full.className='zk-voice-transcript';full.textContent=text;
      const short=document.createElement('span');short.className='zk-voice-short';short.textContent='Слышу…';
      $('voiceText').append(full,short);
    }else $('voiceText').append(text || '');
    if (sub) { const s = document.createElement('small'); s.textContent = sub; if(/^«/.test(sub))s.className='zk-voice-transcript'; $('voiceText').append(s); }
  };
  const modeLabel = () => (V.mode === 'quality' ? 'Качественный голос' : (V.note ? 'Бесплатный голос (' + V.note.replace(/\.$/, '').toLowerCase() + ')' : 'Бесплатный голос') + ' · язык: ' + LANG_BY[langCode()]);

  // Диагностика для проверки на устройствах: открыть страницу с ?vdebug — внизу появится журнал голоса
  let DBG = (() => { const m = location.search.match(/[?&]vdebug(=0)?/); if (m) { try { m[1] ? window.ZerkaloStorage.removeItem('zerkalo_voice_debug') : window.ZerkaloStorage.setItem('zerkalo_voice_debug', '1'); } catch (e) {} return !m[1]; } return window.ZerkaloStorage.getItem('zerkalo_voice_debug') === '1'; })();
  const dlog = (...a) => {
    if (!DBG) return;
    let el = $('vdebug');
    if (!el) { el = document.createElement('pre'); el.id = 'vdebug'; el.style.cssText = 'position:fixed;left:4px;right:4px;top:4px;z-index:99999;max-height:38vh;overflow:auto;margin:0;padding:6px;background:rgba(0,0,0,.85);color:#9f9;font:11px/1.3 monospace;white-space:pre-wrap;pointer-events:none'; document.body.appendChild(el); }
    el.textContent = (new Date().toTimeString().slice(0, 8) + ' ' + a.join(' ') + '\n' + el.textContent).slice(0, 4000);
  };
  const STANDALONE = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const NO_FREE_HOME = 'На iPhone в приложении с главного экрана бесплатное распознавание речи не работает (ограничение iOS). Откройте ЗЕРКАЛО в Safari или включите качественный голос.';
  /* ---------- общий движок ---------- */
  const V = { on: false, mode: S.mode, busy: false, gen: 0 };

  function langCode() {
    if (S.lang !== 'auto') return S.lang;
    const n = (navigator.language || 'ru').slice(0, 2);
    return ['uk', 'ru', 'en'].includes(n) ? n : 'ru';
  }
  const BCP = { uk: 'uk-UA', ru: 'ru-RU', en: 'en-US' };
  // Язык ответа по большинству букв: английский ответ с парой русских слов всё равно озвучиваем по-английски
  function textLang(t) {
    const lat = (t.match(/[a-z]/gi) || []).length, cyr = (t.match(/[а-яёіїєґ]/gi) || []).length;
    if (lat > cyr) return 'en';
    if (!cyr) return 'en';
    const uk = (t.match(/[іїєґ]/gi) || []).length, ru = (t.match(/[ыэъё]/gi) || []).length;
    return uk > ru ? 'uk' : ru > uk ? 'ru' : S.lang === 'uk' ? 'uk' : 'ru'; // букв-признаков нет: верим настройке
  }
  // Android озвучивает при той же скорости заметно медленнее iPhone, поэтому там шаг скорости больше
  const ANDROID = /Android/i.test(navigator.userAgent);
  const ttsRate = () => ANDROID ? Math.round((1 + (S.rate - 1) * 1.6) * 100) / 100 : S.rate;

  // Текст для озвучки: без символов разметки (звёздочки, решётки, обратные кавычки, ссылки). В чате текст не меняется.
  function spoken(text) {
    return String(text)
      .replace(/```[^\n`]*\n?/g, '\n')
      .replace(/!?\[([^\]\n]+)\]\([^)\n]*\)/g, '$1')
      .replace(/https?:\/\/\S+/g, ' ')
      .replace(/(\d)[ \t]*\*[ \t]*(?=\d)/g, '$1 × ')
      .split('\n').map(l => l
        .replace(/^\s*(?:>\s*)+/, '')
        .replace(/^\s*(?:[-*_=]\s*){3,}$/, '')
        .replace(/^\s*\|?[\s:|-]*-{3,}[\s:|-]*$/, '')
        .replace(/^\s*#{1,6}\s+/, '')
        .replace(/^\s*[-*+•]\s+/, '')
        .replace(/\s*\|\s*/g, ', ').replace(/^[\s,]+|[\s,]+$/g, '')
        .replace(/~~|[*`]/g, '').replace(/_+/g, ' ').replace(/(^|\s)#+(?=\s|$)/g, '$1').trim())
      .filter(l => /[^\s.,:;!?-]/.test(l))
      .map(l => /[.!?…:;,]["»”)]*$/.test(l) ? l : l + '.') // заголовок или пункт списка: пауза в конце строки
      .join(' ').replace(/[ \t]+/g, ' ').replace(/ +(?=[,.!?;:])/g, '').trim();
  }

  function chunks(text, max = 380) {
    const parts = String(text).replace(/\s+/g, ' ').match(/[^.!?…]+[.!?…]*\s*/g) || [text];
    const out = []; let cur = '';
    for (const p of parts) {
      if ((cur + p).length > max && cur) { out.push(cur.trim()); cur = ''; }
      if (p.length > max) { for (let i = 0; i < p.length; i += max) out.push(p.slice(i, i + max).trim()); continue; }
      cur += p;
    }
    if (cur.trim()) out.push(cur.trim());
    return out.filter(Boolean);
  }

  // Отправка через существующий чат. Возвращает текст ответа или null.
  async function askMirror(text) {
    const log = $('chatlog'), before = log.querySelectorAll('.bubble.ai').length;
    const m = $('chatmessage');
    m.value = text; m.dispatchEvent(new Event('input'));
    const h = $('chatsend').onclick;
    if (typeof h === 'function') await h.call($('chatsend')); else { $('chatsend').click(); await waitFor(() => !$('chatsend').disabled, 60000); }
    const ai = log.querySelectorAll('.bubble.ai');
    return ai.length > before ? ai[ai.length - 1].textContent : null;
  }
  const waitFor = (fn, ms) => new Promise(r => { const t0 = Date.now(); const i = setInterval(() => { if (fn() || Date.now() - t0 > ms) { clearInterval(i); r(); } }, 100); });

  async function handleUtterance(text, g) {
    if (!text || g !== V.gen) return listen(g);
    dropHeld();
    setState('thinking', 'ЗЕРКАЛО думает…', '«' + text + '»');
    const reply = await askMirror(text);
    if (g !== V.gen) return;
    if (!reply && window.ZerkaloAccount?.planStatus==='expired') { stop(window.ZerkaloI18n.t('Пробный период закончился. Дневник и резервные копии по-прежнему доступны.'));return; }
    if (!reply) { dlog('нет ответа чата'); setState('listening', 'Не удалось получить ответ', $('chatstatus')?.textContent || ''); return later(() => listen(g), 1500); }
    await speak(reply, g);
    if (g === V.gen) listen(g);
  }
  const later = (fn, ms) => setTimeout(fn, ms);

  /* ---------- серверные ошибки платного режима ---------- */
  function paidUnavailable(code, msg, scope) {
    if(code==='trial_expired'||code==='plan_unavailable'){
      stop(msg||'Не удалось проверить пробный период. Попробуй позже.');return false;
    }
    const why = code === 'limit' ? (scope === 'budget' ? 'Месячный лимит качественного голоса исчерпан.' : 'Лимит качественного голоса на сегодня исчерпан.')
      : code === 'disabled' ? 'Качественный голос выключен.'
      : code === 'accounting' ? 'Качественный голос недоступен.'
      : msg || 'Качественный голос недоступен.';
    if (FREE_OK) {
      V.mode = 'free'; V.note = why; paidStop();
      $('chatstatus').textContent = why + ' Сейчас бесплатный.';
      stopPaidAudio();
      setState('listening', why, 'Сейчас бесплатный голос');
      return true;
    }
    stop(why + ' Можно продолжить текстом.');
    return false;
  }
  // Адреса внутри /api/chat: туда браузер присылает cookie входа чата, поэтому второй код не нужен.
  const API = { stt: '/api/chat/stt', tts: '/api/chat/tts' };
  async function voiceFetch(url, opts) {
    const r = await window.ZerkaloAccount.request(url, Object.assign({}, opts, {
      headers: Object.assign({ 'X-Voice-Device': deviceId }, opts.headers || {})
    }));
    const used = r.headers.get('X-Voice-Usage'); if (used) dlog('учёт:', used);
    return r;
  }
  // Запрос с одним повтором при разовом сбое (обрыв сети, 5xx). Отказы по делу (лимит, выключатель,
  // код, учёт) не повторяем. Ошибка: { code, msg }, code пустой = временный сбой.
  const FINAL = ['limit', 'disabled', 'accounting', 'auth', 'device', 'origin', 'trial_expired', 'plan_unavailable', 'daily_limit', 'quota_unavailable'];
  async function paidRequest(url, opts) {
    for (let i = 0; ; i++) {
      let d = {}, status = 0;
      try {
        const r = await voiceFetch(url, opts);
        if (r.ok) return r;
        status = r.status; d = await r.json().catch(() => ({}));
      } catch (e) { if (e.name === 'AbortError') throw e; d = { reason: e.message }; }
      dlog('сбой', url, status, d.code || '', d.reason || '');
      const final = FINAL.includes(d.code);
      if (final || i || (status >= 400 && status < 500)) throw Object.assign(new Error('voice'), { code: final ? d.code : '', msg: d.error, scope: d.scope });
      await new Promise(r => later(r, 500));
    }
  }

  // Проверка кода доступа без расхода: пустой запрос к озвучке (сервер отвечает 400 «нет текста», если код принят)
  async function paidAuth(g) {
    try {
      const r = await voiceFetch(API.tts, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if(!V.on || g!==V.gen)return false;
      dlog('auth', r.status);
      if(r.status===402||r.status===503){
        const data=await r.json().catch(()=>({}));
        if(!V.on || g!==V.gen)return false;
        if(data.code==='trial_expired'||data.code==='plan_unavailable'){
          paidUnavailable(data.code,data.error);return false;
        }
      }
      return r.ok || r.status === 400;
    } catch (e) { return true; } // сеть: дальше сработает обычная обработка ошибок
  }

  /* ======================= КАЧЕСТВЕННЫЙ РЕЖИМ (OpenAI) ======================= */
  const P = { stream: null, ctx: null, an: null, buf: null, rec: null, recChunks: [], recStart: 0, timer: null, floor: 0.01,
              speaking: false, heardAt: 0, softAt: 0, loud: 0, peak: 0, tickAt: 0, quietAt: 0, mime: '', audio: null, end: null, say: null, held: null, echo: 0, playAt: 0, fails: 0 };

  // iPhone разрешает звук, только если его впервые запустили сразу после нажатия. Поэтому короткую тишину
  // включаем прямо в обработчике нажатия, до проверки кода и разрешения микрофона, и дальше играем в этом же элементе.
  const SILENCE = 'data:audio/wav;base64,' + btoa('RIFF\x44\x03\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0\x40\x1f\0\0\x40\x1f\0\0\x01\0\x08\0data\x20\x03\0\0' + '\x80'.repeat(800));
  function unlockAudio() {
    if (P.end) return; // сейчас звучит ответ
    if (!P.audio) { P.audio = new Audio(); P.audio.playsInline = true; }
    P.audio.src = SILENCE;
    P.audio.play().catch(e => { if (e.name !== 'AbortError') dlog('разблокировка звука:', e.name); });
  }
  async function paidStart(g) {
    const acquired = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    // Permission can be granted after the user exits the mirror. Never retain stale tracks.
    if(!V.on || g!==V.gen){acquired.getTracks().forEach(t=>t.stop());return false;}
    P.stream = acquired;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    P.ctx = ctx;
    await ctx.resume();
    if(!V.on || g!==V.gen)return false;
    const src = ctx.createMediaStreamSource(acquired);
    P.an = P.ctx.createAnalyser(); P.an.fftSize = 1024; src.connect(P.an);
    P.buf = new Float32Array(P.an.fftSize);
    P.mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
    unlockAudio();
    P.timer = setInterval(vadTick, 50);
    return true;
  }
  function paidStop() {
    clearInterval(P.timer); P.timer = null;
    stopRecorder(true); stopPaidAudio(); dropHeld();
    P.stream?.getTracks().forEach(t => t.stop()); P.stream = null;
    P.ctx?.close().catch(() => {}); P.ctx = null;
  }
  function level() {
    P.an.getFloatTimeDomainData(P.buf);
    let s = 0; for (let i = 0; i < P.buf.length; i++) s += P.buf[i] * P.buf[i];
    return Math.sqrt(s / P.buf.length);
  }
  function startRecorder() {
    stopRecorder(true);
    // У каждой записи свой список кусков. Остановленная запись отдаёт последний кусок с опозданием, и раньше он
    // попадал в начало новой: файл выходил повреждённым, и OpenAI отвечал 400.
    const list = []; P.recChunks = list; P.recStart = Date.now();
    P.rec = new MediaRecorder(P.stream, P.mime ? { mimeType: P.mime } : undefined);
    P.rec.ondataavailable = e => { if (e.data && e.data.size) list.push(e.data); };
    P.rec.start(250);
  }
  function stopRecorder(discard) {
    const r = P.rec, list = P.recChunks; P.rec = null;
    if (!r || r.state === 'inactive') return Promise.resolve(null);
    return new Promise(res => {
      r.onstop = () => res(discard ? null : new Blob(list, { type: r.mimeType || P.mime || 'audio/webm' }));
      try { r.stop(); } catch (e) { res(null); }
    });
  }

  // Определение речи по громкости с адаптивным порогом шума
  function vadTick() {
    if (!V.on || V.mode !== 'quality' || !P.an) return;
    const lvl = level(), now = Date.now();
    const dt = Math.min(120, now - (P.tickAt || now)); P.tickAt = now;
    const st = bar.dataset.st;
    bar.style.setProperty('--lvl', Math.min(1, lvl * 12).toFixed(2));
    const base = Math.max(0.012, P.floor * 2.8);
    if (st === 'speaking') {
      // Порог выше уровня, с которым микрофон слышит сам динамик (P.echo). Первые 0,6 с он ещё не измерен,
      // а подавление эха на Android включается не сразу, поэтому там порог просто повыше.
      if (!P.playAt) return; // говорит голос телефона или звук ещё не пошёл
      const learning = now - P.playAt < 600;
      const thr = Math.max(base * 2, learning ? 0.12 : 0.03, P.echo * 1.6);
      // Запись начинаем уже с тихого начала слова, а решение «это перебивание» принимаем по громкости:
      // набралось 140 мс громкого голоса, или 80 мс, если звук вместе с тихими краями длиннее 90 мс
      // (в слове «стоп» громкая только гласная, около 100 мс; стук короче). Если это был кашель, ответ потом продолжится. Короткие провалы между слогами (до 400 мс) слово не обрывают.
      const soft = Math.max(base, P.echo * 1.3);
      if (lvl > soft) {
        if (!P.heardAt) { P.heardAt = now; P.loud = 0; P.peak = 0; startRecorder(); }
        P.softAt = now; P.peak = Math.max(P.peak, lvl);
        if (lvl > thr) P.loud += dt;
        if (P.loud >= 140 || (P.loud >= 80 && now - P.heardAt >= 90)) { P.heardAt = 0; bargeIn(); }
      } else if (P.heardAt && now - P.softAt > 400) {
        const t0 = P.heardAt; P.heardAt = 0; stopRecorder(true);
        dlog('звук короткий или тихий, ответ не прерываю: пик ' + P.peak.toFixed(3) + ', порог ' + thr.toFixed(3) + ', громко ' + P.loud + ' мс, всего ' + (P.softAt - t0) + ' мс');
      }
      // Эхо запоминаем сразу только в первые 0,6 с. Дальше поднимаем медленно, иначе тихое начало слова
      // принималось за эхо, порог рос вслед за голосом и короткое «стоп» его не догоняло.
      if (lvl <= thr) P.echo = Math.min(0.12, lvl <= P.echo ? Math.max(P.echo * 0.98, lvl) : learning ? lvl : P.echo + (lvl - P.echo) * 0.05);
      return;
    }
    if (st !== 'listening' && st !== 'hearing') return;
    if (lvl < base) P.floor = P.floor * 0.95 + lvl * 0.05;
    if (lvl > base) {
      if (!P.speaking) { P.heardAt = P.heardAt || now; if (now - P.heardAt > 150) { P.speaking = true; setState('hearing', 'Слышу…', modeLabel()); } }
      P.quietAt = 0;
    } else {
      P.heardAt = 0;
      if (P.speaking) {
        P.quietAt = P.quietAt || now;
        if (now - P.quietAt > S.pause) { P.speaking = false; P.quietAt = 0; finishPhrase(); }
      } else if (now - P.recStart > 8000) startRecorder(); // долгая тишина: не копим пустую запись
    }
    if (P.speaking && now - P.recStart > 30000) { P.speaking = false; finishPhrase(); }
  }

  async function finishPhrase() {
    const g = V.gen;
    const dur = (Date.now() - P.recStart) / 1000;
    const blob = await stopRecorder(false);
    if (!blob || g !== V.gen) return;
    if (DBG) blob.slice(0, 12).arrayBuffer().then(b => { // файл целый, если начинается с заголовка webm, mp4, ogg
      const h = String.fromCharCode(...new Uint8Array(b));
      dlog('запись ' + Math.round(blob.size / 1024) + ' КБ, ' + dur.toFixed(1) + ' с,', h.startsWith('\x1aE\xdf\xa3') || h.slice(4, 8) === 'ftyp' || h.startsWith('OggS') ? 'файл целый' : 'ФАЙЛ ПОВРЕЖДЁН');
    });
    setState('thinking', 'Распознаю…', modeLabel());
    let text;
    try {
      const r = await paidRequest(API.stt, { method: 'POST', headers: { 'Content-Type': blob.type, 'X-Voice-Duration': dur.toFixed(1), 'X-Voice-Lang': S.lang }, body: blob });
      text = String((await r.json().catch(() => ({}))).text || '').trim();
      P.fails = 0;
    } catch (e) {
      if (g !== V.gen) return;
      if (e.code || ++P.fails >= 3) { P.fails = 0; dropHeld(); if (paidUnavailable(e.code, e.msg, e.scope)) listen(g); return; }
      dropHeld();
      setState('listening', 'Не расслышал из-за сбоя связи', 'Повторите, пожалуйста');
      return later(() => listen(g), 1500);
    }
    if (g !== V.gen) return;
    // Ответ прервал шум или эхо самого ЗЕРКАЛА, а не слова: договариваем с того же места
    if (P.held && (!text || isEcho(text, P.held.text))) { dlog('ложное перебивание, продолжаю ответ'); return resumeHeld(g); }
    handleUtterance(text, g);
  }
  const words = t => String(t).toLowerCase().match(/[a-zа-яёіїєґ0-9]+/gi) || [];
  function isEcho(text, reply) {
    const w = words(text), own = new Set(words(reply));
    return w.length >= 3 && w.filter(x => own.has(x)).length / w.length >= 0.75;
  }

  // Ответ по частям. Состояние «говорит» ставим, только когда звук действительно пошёл: пока озвучка
  // загружается (1–3 с), случайный шум не должен её отменять.
  async function paidSpeak(text, g) {
    const s = { text, parts: chunks(text), i: 0, at: 0, abort: new AbortController(), urls: [] };
    P.echo = 0;
    return playSay(s, g);
  }
  const loadPart = (s, i) => i >= s.parts.length ? null : s.urls[i] = s.urls[i] || paidRequest(API.tts, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: s.parts[i], voice: S.voice }), signal: s.abort.signal })
    .then(r => r.blob()).then(b => ({ url: URL.createObjectURL(b) }), err => ({ err }));
  async function playSay(s, g) {
    P.say = s; P.playAt = 0;
    setState('thinking', 'Готовлю голос…', modeLabel());
    for (; s.i < s.parts.length; s.i++, s.at = 0) {
      const part = await loadPart(s, s.i);
      if (g !== V.gen) return;
      loadPart(s, s.i + 1); // готовим следующий кусок, пока звучит текущий
      let end = 'failed', err = part.err;
      if (part.url) end = await playPart(part.url, s, g);
      if (g !== V.gen || end === 'stopped') return;
      if (end === 'ended') { URL.revokeObjectURL(part.url); continue; }
      // Не озвучилось: остаток ответа читает голос телефона, молча не пропускаем
      const rest = s.parts.slice(s.i).join(' '); dropSay(s); P.say = null; P.playAt = 0;
      dlog('озвучка не удалась:', err ? err.code || 'сбой' : 'звук не запустился');
      if (err && err.code && !paidUnavailable(err.code, err.msg, err.scope)) return;
      if (V.mode === 'quality') $('chatstatus').textContent = 'Сбой качественной озвучки, этот ответ читает голос устройства.';
      return freeSpeak(rest, g);
    }
    P.say = null; P.playAt = 0;
  }
  // 'ended' — дозвучало, 'stopped' — остановили мы, 'failed' — звук не пошёл
  function playPart(url, s, g) {
    return new Promise(res => {
      const a = P.audio; let wd = null, retried = false;
      const done = r => { clearTimeout(wd); a.onended = a.onerror = a.onpause = a.onplaying = null; P.end = null; res(r); };
      P.end = done;
      const play = () => { clearTimeout(wd); wd = later(() => done('failed'), 5000); a.play().catch(e => { if (P.end !== done || e.name === 'AbortError') return; dlog('play:', e.name); if (retried) return done('failed'); retried = true; clearTimeout(wd); later(() => { if (P.end === done) play(); }, 400); }); };
      a.onplaying = () => { clearTimeout(wd); if (!P.playAt) P.playAt = Date.now(); setState('speaking', 'ЗЕРКАЛО говорит', 'Начните говорить или нажмите круг, чтобы перебить'); };
      a.onended = () => done('ended');
      a.onerror = () => done('failed');
      // Паузу поставили не мы (Android забрал звук на момент): пробуем продолжить один раз
      a.onpause = () => { if (a.ended) return; if (retried) return done('failed'); retried = true; dlog('звук прервала система'); later(() => { if (P.end === done) play(); }, 300); };
      a.src = url;
      if (s.at) a.currentTime = s.at;
      // скорость меняется на устройстве, без доплаты; высота голоса сохраняется
      a.defaultPlaybackRate = a.playbackRate = S.rate;
      a.preservesPitch = a.webkitPreservesPitch = true;
      play();
    });
  }
  function dropSay(s) { if (!s) return; s.abort.abort(); s.urls.forEach(p => p.then(x => x.url && URL.revokeObjectURL(x.url))); }
  function dropHeld() { dropSay(P.held); P.held = null; }
  function resumeHeld(g) {
    const s = P.held; P.held = null;
    playSay(s, g).then(() => { if (g === V.gen) listen(g); });
  }
  function pauseAudio() {
    const end = P.end;
    if (P.audio) { P.audio.onpause = null; P.audio.pause(); }
    if (end) end('stopped');
    P.playAt = 0;
  }
  function stopPaidAudio() { pauseAudio(); dropSay(P.say); P.say = null; }

  /* ======================= БЕСПЛАТНЫЙ РЕЖИМ (устройство) ======================= */
  const F = { rec: null, wait: null, deaf: 0, tag: 0 };
  // Если телефон не принимает один код языка, пробуем запасной
  const TAGS = { uk: ['uk-UA', 'uk'], ru: ['ru-RU', 'ru'], en: ['en-US', 'en'] };
  const LANG_BY = { uk: 'украинский', ru: 'русский', en: 'английский' };
  const noLangHelp = l => 'Распознавание телефона не слышит ' + LANG_BY[l] + ' язык. ' + (PAID_OK ? 'Включите качественный голос (он понимает ' + LANG_BY[l] + ') или добавьте' : 'Добавьте') + ' язык в голосовой ввод ' + (ANDROID ? 'Google: Настройки → Система → Языки → Распознавание речи.' : 'устройства.');
  // acc — уже услышанная часть фразы. Если выбрана пауза длиннее короткой, после конца фразы
  // слушаем ещё (S.pause − 900) мс: продолжение склеивается, тишина — фраза уходит.
  // Android: match the working journal recognizer (continuous capture), then submit
  // the accumulated transcript after the selected pause. Never overlap recognizers.
  function freeAndroidListen(g, acc = '') {
    if (!V.on || g !== V.gen || F.rec) return;
    const r = new SR(); F.rec = r;
    const lang = langCode();
    if (F.lang !== lang) { F.lang = lang; F.tag = F.deaf = F.fails = 0; }
    r.lang = TAGS[lang][F.tag % 2]; r.continuous = true;
    r.interimResults = true; r.maxAlternatives = 1;
    let text = '', err = '', heard = false, ready = false, finishing = false;
    let startTimer, stopTimer;
    const startedAt = Date.now();
    const live = () => V.on && g === V.gen && F.rec === r;
    const join = () => [acc, text].filter(Boolean).join(' ').trim();
    const clear = () => { clearTimeout(F.wait); clearTimeout(startTimer); clearTimeout(stopTimer); };
    F.cancel = clear;
    const end = (abort = false) => {
      if (!live()) return;
      clear(); F.rec = null; F.finish = F.cancel = null;
      r.onresult = r.onerror = r.onend = r.onstart = r.onaudiostart = r.onspeechstart = r.onspeechend = null;
      if (abort) try { r.abort(); } catch (_) {}
      if (err === 'not-allowed' || err === 'service-not-allowed') return stop('Нет доступа к микрофону.');
      if (join()) { F.fails = F.deaf = 0; return handleUtterance(join(), g); }
      if (err === 'language-not-supported' || (heard && !err)) {
        if (++F.deaf < 2) { F.tag++; return later(() => listen(g), 300); }
        return stop(noLangHelp(lang));
      }
      if (err && err !== 'no-speech' && err !== 'aborted') return stop('Распознавание речи на этом устройстве недоступно. Можно продолжить текстом.');
      F.fails = Date.now() - startedAt < 1500 ? (F.fails || 0) + 1 : 0;
      if (F.fails >= 3) return stop('Распознавание речи на этом устройстве недоступно. Можно продолжить текстом.');
      later(() => listen(g), 300);
    };
    const flush = () => {
      if (!live() || finishing || !join()) return;
      finishing = true; clearTimeout(F.wait); clearTimeout(startTimer);
      stopTimer = later(() => end(true), 1800);
      try { r.stop(); } catch (_) { end(true); }
    };
    F.finish = flush;
    const arm = () => {
      clearTimeout(F.wait);
      if (live() && !finishing && join()) F.wait = later(flush, S.pause);
    };
    const micReady = () => {
      if (!live()) return;
      ready = true; clearTimeout(startTimer);
      dlog('android continuous mic ready');
    };
    r.onstart = () => dlog('android continuous rec start');
    r.onaudiostart = micReady;
    r.onspeechstart = () => { if (!live()) return; micReady(); heard = true; clearTimeout(F.wait); };
    r.onspeechend = () => { if (live()) arm(); };
    r.onresult = e => {
      if (!live()) return;
      micReady(); heard = true;
   text = Array.from(e.results).reduce((acc, row) => {
  const t = (row[0]?.transcript || '').trim();
  if (!t || acc.endsWith(t)) return acc;
  if (t.startsWith(acc)) return t;
  return (acc + ' ' + t).trim();
}, '');
      if (join()) { setState('hearing', 'Слышу: ' + join(), modeLabel()); arm(); }
    };
    r.onerror = e => {
      if (!live()) return;
      err = e.error || 'error'; dlog('android continuous error', err);
      // Some browser implementations omit onend after a fatal error.
      clearTimeout(stopTimer); stopTimer = later(() => end(true), 1200);
    };
    r.onend = () => end();
    setState('listening', 'Слушаю…', modeLabel());
    startTimer = later(() => {
      if (!live() || ready || heard) return;
      err = 'audio-capture'; end(true);
    }, 8000);
    try { r.start(); } catch (_) { err = 'audio-capture'; end(true); }
  }
  function freeListen(g, acc = '') {
    if (ANDROID) return freeAndroidListen(g, acc);
    if (IOS && bar.dataset.st !== 'tap-go') { setState('tap', 'Нажмите круг и говорите', modeLabel()); return; }
    const r = new SR(); F.rec = r;
    const lang = langCode(); if (F.lang !== lang) { F.lang = lang; F.tag = F.deaf = 0; }
    r.lang = TAGS[lang][F.tag % 2]; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    let text = '', err = '';
    const join = () => (acc + ' ' + text).trim();
    clearTimeout(F.wait);
    // Ждём продолжения фразы с момента, когда микрофон реально включился (на Android перезапуск
    // распознавания занимает до секунды), и перестаём ждать, как только снова слышен голос.
    let heard = false;
    const armWait = () => { if (acc && !heard && !text) { clearTimeout(F.wait); F.wait = later(() => { if (!text && !heard) try { r.abort(); } catch (e) {} }, S.pause - 500); } };
    r.onaudiostart = () => { dlog('mic on'); armWait(); };
    r.onspeechstart = () => { heard = true; clearTimeout(F.wait); dlog('speech'); };
    if (acc) F.wait = later(() => { if (!text && !heard) try { r.abort(); } catch (e) {} }, S.pause + 1000); // запасной таймер
    r.onresult = e => { let t = ''; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; text = t.trim(); if (text) { clearTimeout(F.wait); setState('hearing', 'Слышу: ' + join(), modeLabel()); } };
    r.onerror = e => { err = e.error || 'error'; dlog('rec error', err); };
    r.onstart = () => { dlog('rec start', STANDALONE ? '(с главного экрана)' : ''); };
    r.onend = () => {
      F.rec = null; clearTimeout(F.wait); dlog('rec end', text ? 'текст' : 'тишина', 'pause=' + S.pause, acc ? '(продолжение)' : '');
      if (g !== V.gen) return;
      if (text) F.deaf = 0;
      if (text) return S.pause > 900 && !IOS ? freeListen(g, join()) : handleUtterance(join(), g);
      if (acc) return handleUtterance(acc, g);
      if (err === 'not-allowed' || err === 'service-not-allowed') return stop(IOS ? 'Нет доступа к распознаванию. Включите Диктовку: Настройки → Основные → Клавиатура.' : 'Нет доступа к микрофону.');
      // Язык не поддерживается или речь слышна, а текста нет: пробуем запасной код языка, потом объясняем, что делать
      const unsupported = err === 'language-not-supported';
      if (unsupported || (heard && err !== 'aborted' && err !== 'network')) {
        F.deaf++; F.tag++; dlog('нет текста для', r.lang, err);
        if (unsupported && F.deaf >= 2) { F.deaf = 0; return stop(noLangHelp(lang)); }
        if (F.deaf >= 3) { F.deaf = 0; $('chatstatus').textContent = noLangHelp(lang); }
        return later(() => listen(g), 300);
      }
      // Распознавание сразу обрывается без звука: так бывает в приложении с главного экрана iPhone.
      F.fails = Date.now() - (F.t0 || 0) < 1200 ? (F.fails || 0) + 1 : 0;
      if (F.fails >= 3) { F.fails = 0; return stop(IOS && STANDALONE
        ? NO_FREE_HOME
        : 'Распознавание речи на этом устройстве недоступно. Можно продолжить текстом.'); }
      later(() => listen(g), 300); // тишина: слушаем дальше
    };
    setState('listening', 'Слушаю…', modeLabel());
    F.t0 = Date.now();
    try { r.start(); } catch (e) { later(() => listen(g), 500); }
  }
  // Голоса устройства не помечены полом, поэтому узнаём его по имени (Google, Apple, Microsoft, Samsung).
  const MALE = /\b(male|man|мужск|чоловіч)|david|mark|guy|george|james|daniel|alex\b|aaron|arthur|rishi|thomas|jorge|diego|juan|maxim|dmitr|pavel|yuri|ostap|pyotr|ivan|oleg|#male/i;
  const FEMALE = /\b(female|woman|женск|жіноч)|zira|hazel|susan|samantha|karen|moira|tessa|victoria|allison|ava|serena|aria|jenny|emma|irina|milena|katya|svetlana|daria|lesya|polina|natasha|#female/i;
  // Голоса-«эффекты» iOS/macOS (робот, пузыри и т. п.) не подходят для разговора
  const NOVELTY = /\b(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|albert|fred|junior|kathy|ralph)\b/i;
  const SILENT = new Set(); // голоса, которые на этом устройстве не зазвучали
  function pickVoice(all, lang) {
    const list = all.filter(v => v.lang && v.lang.toLowerCase().startsWith(lang) && !NOVELTY.test(v.name) && !SILENT.has(v.voiceURI));
    if (!list.length) return null;
    const want = S.gender === 'male' ? MALE : FEMALE, other = S.gender === 'male' ? FEMALE : MALE;
    return list.find(v => want.test(v.name + ' ' + v.voiceURI) && !other.test(v.name))
      || list.find(v => want.test(v.name + ' ' + v.voiceURI))
      || (S.gender === 'male' ? list.find(v => !FEMALE.test(v.name + ' ' + v.voiceURI)) : null)
      || list[0];
  }
  // iPhone: озвучка работает, только если первый раз её запустили нажатием пользователя.
  // Поэтому при включении голосового режима (нажатие кнопки) проговариваем пустую фразу без звука.
  let speechUnlocked = false;
  function unlockSpeech() {
    if (speechUnlocked || !('speechSynthesis' in window)) return;
    try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; window.speechSynthesis.speak(u); speechUnlocked = true; dlog('озвучка разблокирована'); } catch (e) {}
  }
  async function freeSpeak(text, g) {
    // iPhone отдаёт динамик не сразу после распознавания речи: ждём, пока микрофон освободится
    if (F.rec) { const r = F.rec; F.rec = null; r.onend = r.onerror = r.onresult = null; try { r.abort(); } catch (e) {} }
    if (IOS) await new Promise(r => later(r, 350));
    if (g !== V.gen) return;
    return new Promise(res => {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) synth.cancel();
      const lang = textLang(text); // по тексту ответа: ЗЕРКАЛО может ответить не на языке вопроса
      const all = synth.getVoices(), voice = pickVoice(all, lang);
      dlog('speak lang=' + lang, 'gender=' + S.gender, 'rate=' + ttsRate(), 'voices=' + all.length, 'for lang: ' + all.filter(v => v.lang && v.lang.toLowerCase().startsWith(lang)).map(v => v.name + (v.localService ? '' : '(net)')).join(', '), '→ ' + (voice ? voice.name : 'системный'), 'paused=' + synth.paused);
      const parts = chunks(text, 220); let i = 0;
      setState('speaking', 'ЗЕРКАЛО говорит', 'Нажмите круг, чтобы перебить');
      const silent = () => { dlog('нет голоса для', lang); $('chatstatus').textContent = 'На этом устройстве нет голоса для языка ответа (' + LANG_BY[lang] + '): ответ только текстом. Добавьте голос (' + (IOS ? 'Настройки → Универсальный доступ → Устный контент → Голоса' : 'в настройках синтеза речи') + ') или включите качественный режим.'; res(); };
      const nextPart = () => {
        if (g !== V.gen || bar.dataset.st !== 'speaking' || i >= parts.length) return res();
        say(parts[i++], voice);
      };
      // Некоторые голоса в списке ещё не скачаны на устройство (так бывает на iPhone) и молчат.
      // Если речь не началась за 2 с, повторяем фразу системным голосом и больше этот голос не выбираем.
      const say = (part, v) => {
        const u = new SpeechSynthesisUtterance(part);
        u.lang = BCP[lang]; if (v) u.voice = v;
        u.rate = ttsRate();
        // на устройстве нет мужского голоса для этого языка: делаем голос ниже по тону
        if (S.gender === 'male' && !(v && MALE.test(v.name + ' ' + v.voiceURI))) u.pitch = 0.7;
        let started = false;
        const wd = later(() => {
          if (started || g !== V.gen || bar.dataset.st !== 'speaking') return;
          if (!v) { u.onend = u.onerror = null; synth.cancel(); return silent(); }
          dlog('нет звука 2 с:', v.name, '→ системный'); SILENT.add(v.voiceURI); u.onend = u.onerror = null; synth.cancel();
          say(part, null);
        }, v ? 2000 : 4000);
        u.onstart = () => { started = true; clearTimeout(wd); dlog('onstart', v ? v.name : 'системный'); };
        u.onend = () => { clearTimeout(wd); dlog('onend', started ? '' : '(без onstart)'); nextPart(); };
        u.onerror = e => { clearTimeout(wd); dlog('onerror', e && e.error); if (!started && v && g === V.gen && bar.dataset.st === 'speaking') { SILENT.add(v.voiceURI); return say(part, null); } if (!started && g === V.gen && bar.dataset.st === 'speaking') return silent(); res(); };
        synth.speak(u);
      };
      nextPart();
    });
  }

  /* ---------- управление ---------- */
  // Пока на экране вопрос «Подтвердить / Отменить» об изменении памяти, чат не принимает сообщения:
  // ждём ответа пользователя и только потом снова слушаем.
  const memoryPending = () => { const r = $('memoryReview'); return !!(r && !r.hidden); };
  function listen(g) {
    if (!V.on || g !== V.gen) return;
    if (memoryPending()) {
      stopRecorder(true);
      setState('thinking', 'Подтвердите или отмените изменение памяти на экране', 'Потом разговор продолжится');
      return later(() => listen(g), 500);
    }
    if (V.mode === 'quality' && P.heardAt && P.loud && P.rec && bar.dataset.st === 'speaking') {
      // ответ закончился, пока человек уже говорил: не выбрасываем начатую запись
      P.heardAt = 0; P.speaking = true; P.quietAt = 0; dlog('ответ закончился посреди слова, дослушиваю');
      return setState('hearing', 'Слышу…', modeLabel());
    }
    if (V.mode === 'quality') { P.speaking = false; P.heardAt = 0; startRecorder(); setState('listening', 'Слушаю… Говорите', modeLabel()); }
    else freeListen(g);
  }
  async function speak(text, g) {
    const t = spoken(text);
    if (!t) return; // в ответе только символы: озвучивать нечего
    return V.mode === 'quality' ? paidSpeak(t, g) : freeSpeak(t, g);
  }

  // Перебили голосом: замолкаем и продолжаем уже начатую запись фразы пользователя
  function bargeIn() {
    ++V.gen;
    // ответ не выбрасываем: если это был шум, договорим с этого места (чуть раньше, чтобы не терять слово)
    const s = P.say; P.say = null;
    if (s) { s.at = Math.max(0, P.audio.currentTime - 0.4); dropHeld(); P.held = s; }
    pauseAudio();
    dlog('перебивание голосом, порог эха ' + P.echo.toFixed(3));
    P.speaking = true; P.quietAt = 0;
    setState('hearing', 'Слышу…', modeLabel());
  }
  function interrupt() {
    const g = ++V.gen;
    stopPaidAudio();
    try { window.speechSynthesis?.cancel(); } catch (e) {}
    if (V.mode === 'free' && IOS) { bar.dataset.st = 'tap-go'; return freeListen(g); }
    listen(g);
  }

  async function start() {
    if (V.on) return;
    V.mode = S.mode === 'quality' && PAID_OK ? 'quality' : 'free';
    // Android speech recognition must start directly, without a silent TTS utterance competing for audio focus.
    if (!ANDROID || V.mode === 'quality') unlockSpeech();
    if (V.mode === 'free' && IOS && STANDALONE) { $('chatstatus').textContent = NO_FREE_HOME; return; }
    if (V.mode === 'free' && !FREE_OK) {
      $('chatstatus').textContent = 'Голосовой режим не поддерживается этим устройством. Можно общаться текстом.';
      return;
    }
    if (V.mode === 'quality') unlockAudio(); // тоже синхронно
    V.on = true; const g=++V.gen; V.note = ''; if (V.mode === 'free' && ANDROID) F.fails = F.deaf = F.tag = 0;
    dlog('voice.js 2.23, start mode=' + V.mode, 'lang=' + S.lang, 'pause=' + S.pause, 'rate=' + S.rate, 'IOS=' + IOS, 'FREE_OK=' + FREE_OK, 'PAID_OK=' + PAID_OK);
    document.body.classList.add('voice-on'); btn.classList.add('on');
    setState('thinking', 'Включаю микрофон…', modeLabel());
    try {
      // код доступа спрашиваем сразу, а не посреди первой фразы
      if (V.mode === 'quality') {
        const permitted=await paidAuth(g);
        if(!V.on||g!==V.gen)return;
        if(!permitted&&!paidUnavailable('auth','Качественный голос недоступен.'))return;
      }
      if(window.ZerkaloAccount?.planStatus==='expired'){
        stop('Пробный период закончился. Дневник и резервные копии по-прежнему доступны.');return;
      }
      if (V.mode === 'quality') { if(!await paidStart(g))return; }
      else if (IOS) { bar.dataset.st = 'tap-go'; }
      listen(g);
    } catch (e) {
      if(!V.on||g!==V.gen)return;
      stop(e && e.name === 'NotAllowedError' ? 'Нет доступа к микрофону. Разрешите микрофон для этого сайта.' : 'Не удалось включить микрофон.');
    }
  }
  function stop(reason) {
    dlog('stop', reason || '');
    V.on = false; V.gen++;
    paidStop();
    if (F.cancel) F.cancel(); F.cancel = F.finish = null;
    clearTimeout(F.wait);
    // iPhone дольше держит микрофон после abort(): сначала stop(), потом abort(), обработчики снимаем
    if (F.rec) { const r = F.rec; F.rec = null; r.onend = r.onerror = r.onresult = null; try { r.stop(); } catch (e) {} try { r.abort(); } catch (e) {} }
    try { window.speechSynthesis?.cancel(); } catch (e) {}
    document.body.classList.remove('voice-on'); btn.classList.remove('on');
    if (reason) $('chatstatus').textContent = reason;
  }

  btn.onclick = () => (V.on ? stop() : start());
  $('voiceStop').onclick = () => stop();
  $('voiceOrb').onclick = () => {
    if (!ANDROID || V.mode === 'quality') unlockSpeech();
    const st = bar.dataset.st;
    if (st === 'hearing' && V.mode === 'free' && ANDROID && F.finish) return F.finish();
    if (st === 'speaking') return interrupt();
    if (st === 'tap') { bar.dataset.st = 'tap-go'; return freeListen(V.gen); }
    if (st === 'hearing' && V.mode === 'quality') { P.speaking = false; return finishPhrase(); } // «я закончил»
  };
  // микрофон не остаётся включённым в фоне
  document.addEventListener('visibilitychange', () => { if (document.hidden && V.on) stop('Голосовой режим выключен: приложение свернули.'); });
  window.addEventListener('pagehide', () => V.on && stop());

  /* ---------- карточка настроек ---------- */
  const pane = $('paneSettings');
  if (pane) {
    const card = document.createElement('div');
    card.className = 'card voice-card';
    card.innerHTML = `<h3>🎙 Голосовой режим</h3>
      <div class="row"><button type="button" data-vmode="quality">Качественный</button><button type="button" data-vmode="free">Бесплатный</button></div>
      <div class="hint" id="vModeHint"></div>
      <label for="vLang">Язык речи</label>
      <select id="vLang"><option value="auto">Автоматически</option><option value="uk">Українська</option><option value="ru">Русский</option><option value="en">English</option></select>
      <div class="hint" id="vLangHint"></div>
      <label for="vVoice">Голос (качественный режим)</label>
      <select id="vVoice">${VOICES.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select>
      <label>Голос (бесплатный режим)</label>
      <div class="row"><button type="button" data-vgender="female">Женский</button><button type="button" data-vgender="male">Мужской</button></div>
      <div class="hint" id="vGenderHint"></div>
      <label for="vRate">Скорость речи</label>
      <select id="vRate">${RATES.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select>
      <label for="vPause">Пауза перед отправкой</label>
      <select id="vPause">${PAUSES.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select>
      <div class="hint">Сколько молчать, чтобы фраза ушла. Длиннее — можно подумать посреди фразы.${IOS ? ' На iPhone в бесплатном режиме пауза короткая: так работает распознавание Safari.' : ''}</div>`;
    const languageCard=pane.querySelector('.zk-language-card'); if(languageCard)languageCard.after(card);else pane.insertBefore(card,pane.firstChild);
    const hint = () => {
      card.querySelectorAll('[data-vmode]').forEach(b => b.classList.toggle('active', b.dataset.vmode === S.mode));
      card.querySelector('[data-vmode=quality]').disabled = !PAID_OK;
      card.querySelector('[data-vmode=free]').disabled = !FREE_OK;
      $('vModeHint').textContent = S.mode === 'quality'
        ? 'Живой голос и разговор без кнопок. Использует платный сервис, действуют дневной и месячный лимиты.'
        : IOS && STANDALONE ? 'В приложении с главного экрана iPhone бесплатное распознавание речи не работает (ограничение iOS): используйте качественный голос или откройте ЗЕРКАЛО в Safari.'
        : FREE_OK ? (IOS ? 'Бесплатно, средствами устройства. На iPhone: нажмите круг и говорите.' : 'Бесплатно, средствами устройства. Качество голоса зависит от телефона.')
        : 'Бесплатный режим не поддерживается этим устройством.';
      $('vLangHint').textContent = S.mode === 'quality' ? '' : 'Бесплатное распознавание слушает один язык: '
        + (S.lang === 'auto' ? 'сейчас язык телефона (' + LANG_BY[langCode()] + ').' : LANG_BY[S.lang] + '.') + ' Говорите на нём; разные языки сам различает качественный режим.';
      $('vLang').value = S.lang; $('vVoice').value = S.voice; $('vRate').value = S.rate; $('vPause').value = S.pause;
      card.querySelectorAll('[data-vgender]').forEach(b => b.classList.toggle('active', b.dataset.vgender === S.gender));
      // мужского голоса для языка на устройстве может не быть: подсказываем, где его добавить
      const all = 'speechSynthesis' in window ? speechSynthesis.getVoices() : [];
      const NAMES = { uk: 'украинского', ru: 'русского', en: 'английского' };
      const miss = S.gender !== 'male' ? [] : (S.lang === 'auto' ? ['uk', 'ru', 'en'] : [S.lang]).filter(l => {
        const list = all.filter(v => v.lang && v.lang.toLowerCase().startsWith(l) && !NOVELTY.test(v.name));
        return list.length && !list.some(v => MALE.test(v.name + ' ' + v.voiceURI));
      });
      $('vGenderHint').textContent = miss.length
        ? 'На этом устройстве нет мужского голоса для ' + miss.map(l => NAMES[l]).join(', ') + ' языка, голос будет ниже по тону. Добавить: '
          + (IOS ? 'Настройки → Универсальный доступ → Устный контент → Голоса.' : 'настройки синтеза речи устройства (Google).')
        : '';
      // Языки, для которых на устройстве вообще нет голоса: бесплатный режим ответит на них только текстом
      const NAMES2 = { uk: 'украинского', ru: 'русского', en: 'английского' };
      const none = all.length ? (S.lang === 'auto' ? ['uk', 'ru', 'en'] : [S.lang]).filter(l => !all.some(v => v.lang && v.lang.toLowerCase().startsWith(l))) : [];
      if (none.length && S.mode === 'free') $('vGenderHint').textContent += (miss.length ? ' ' : '') + 'Нет голоса для ' + none.map(l => NAMES2[l]).join(', ')
        + ' языка: в бесплатном режиме ответы на нём будут только текстом. Добавить: '
        + (IOS ? 'Настройки → Универсальный доступ → Устный контент → Голоса.' : /Windows/.test(navigator.userAgent) ? 'Параметры Windows → Время и язык → Речь → Добавить голоса.' : 'настройки синтеза речи устройства (Google).');
    };
    if ('speechSynthesis' in window) speechSynthesis.addEventListener?.('voiceschanged', () => hint());
    card.addEventListener('click', e => {
      const gb = e.target.closest('[data-vgender]');
      if (gb) { S.gender = gb.dataset.vgender; save(); hint(); return; }
      const b = e.target.closest('[data-vmode]'); if (!b || b.disabled) return; S.mode = b.dataset.vmode; save(); hint(); if (V.on) { stop(); start(); }
    });
    $('vRate').onchange = e => { S.rate = +e.target.value; save(); if (P.audio) P.audio.playbackRate = S.rate; };
    $('vPause').onchange = e => { S.pause = +e.target.value; save(); };
    $('vLang').onchange = e => { S.lang = e.target.value; save(); hint(); };
    $('vVoice').onchange = e => { S.voice = e.target.value; save(); };
    hint();
  }
  if (!PAID_OK && !FREE_OK) btn.style.display = 'none';
})();
