(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const button = $('voice');
  const input = $('input');
  const status = $('status');

  if (!button || !input || !status) return;

  const SR = window.SpeechRecognition
    || window.webkitSpeechRecognition;

  const controls = [$('save'), $('cancel')].filter(Boolean);
  const join = (a,b) =>
    [a.trim(),b.trim()].filter(Boolean).join(' ');

  let session = null;

  function language() {
    let lang = 'auto';
    try {
      lang = JSON.parse(
        localStorage.getItem('zerkalo_voice_v1') || '{}'
      ).lang || 'auto';
    } catch(e) {}

    if (lang === 'auto') {
      lang = (navigator.language || 'ru').slice(0,2);
    }

    return {
      ru:'ru-RU',uk:'uk-UA',en:'en-US'
    }[lang] || 'ru-RU';
  }

  function update(s) {
    input.value = join(s.saved,join(s.final,s.interim));
  }

  function finish(s,message) {
    if (session !== s) return;

    clearTimeout(s.retry);
    clearTimeout(s.deadline);
    update(s);
    session = null;

    if (s.rec) {
      s.rec.onresult = s.rec.onerror = s.rec.onend = null;
      try { s.rec.abort(); } catch(e) {}
    }

    input.readOnly = false;
    controls.forEach(c => c.disabled = false);
    button.textContent = '🎙 Записать голосом';
    button.setAttribute('aria-pressed','false');

    status.textContent = message ||
      'Диктовка завершена. Проверь текст и сохрани.';
  }

  function stop(s) {
    if (session !== s || !s.active) return;

    s.active = false;
    clearTimeout(s.retry);

    button.textContent = 'Завершаю…';
    status.textContent = 'Завершаю диктовку…';

    if (!s.rec) return finish(s);

    s.deadline = setTimeout(() => finish(s),2500);

    try {
      s.rec.stop();
    } catch(e) {
      finish(s);
    }
  }

  function listen(s) {
    if (session !== s || !s.active) return;

    const r = new SR();
    s.rec = r;
    s.final = '';
    s.interim = '';

    let error = '';

    r.lang = s.lang;
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;

    r.onresult = e => {
      if (session !== s || s.rec !== r) return;

      let final = '', interim = '';

      for (let i = 0; i < e.results.length; i++) {
        const text = e.results[i][0].transcript;

        if (e.results[i].isFinal) {
          final = join(final,text);
        } else {
          interim = join(interim,text);
        }
      }

      s.final = final;
      s.interim = interim;

      update(s);

      status.textContent = s.active
        ? 'Слушаю…'
        : 'Завершаю диктовку…';
    };

    r.onerror = e => {
      if (session === s && s.rec === r) {
        error = e.error || 'error';
      }
    };

    r.onend = () => {
      if (session !== s || s.rec !== r) return;

      s.saved = join(
        s.saved,join(s.final,s.interim)
      );

      s.final = s.interim = '';
      s.rec = null;

      update(s);

      if (!s.active) return finish(s);

      if (error && !['no-speech','aborted'].includes(error)) {
        return finish(s,
          'Распознавание прервано. Текст сохранён в черновике. Нажми микрофон для продолжения.'
        );
      }

      status.textContent = 'Слушаю…';
      s.retry = setTimeout(() => listen(s),300);
    };

    try {
      r.start();
    } catch(e) {
      s.rec = null;
      finish(s,'Микрофон недоступен. Черновик сохранён.');
    }
  }

  button.onclick = () => {
    if (session) return stop(session);

    if (!SR) {
      status.textContent =
        'Диктовка не поддерживается этим браузером.';
      return;
    }

    session = {
      active:true,
      saved:input.value,
      final:'',
      interim:'',
      lang:language(),
      rec:null,
      retry:null,
      deadline:null
    };

    input.readOnly = true;
    controls.forEach(c => c.disabled = true);

    button.textContent = '■ Закончить запись';
    button.setAttribute('aria-pressed','true');

    status.textContent =
      'Слушаю… Делай паузы и продолжай говорить.';

    listen(session);
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && session) stop(session);
  });

  window.addEventListener('pagehide', () => {
    if (session) finish(session);
  });
})();
