(() => {
  const button = document.getElementById('patterns');
  const result = document.getElementById('result');

  if (!button || !result ||
      document.getElementById('pattern-period')) return;

  const el = (tag, value, cls) => {
    const node = document.createElement(tag);
    if (value) node.textContent = value;
    if (cls) node.className = cls;
    return node;
  };

  let panel = button.parentElement;

  while (panel && !panel.contains(result)) {
    panel = panel.parentElement;
  }

  if (panel && panel !== document.body &&
      panel !== document.documentElement) {
    for (const node of panel.querySelectorAll('p,div')) {
      if (node.textContent.trim().startsWith(
        'Пока здесь работает прежний поиск'
      ) && node.children.length === 0) {
        node.remove();
      }
    }
  }

  const label = el('label', 'Период анализа');
  label.htmlFor = 'pattern-period';
  label.style.display = 'block';

  const period = el('select');
  period.id = 'pattern-period';

  period.style.cssText =
    'display:block;width:100%;margin:8px 0 12px;padding:12px;border:1px solid #59635d;border-radius:14px;background:#1a1c1f;color:#fff;font:inherit;';

  for (const [value, title] of [
    ['7', 'Последние 7 дней'],
    ['30', 'Последние 30 дней'],
    ['90', 'Последние 3 месяца'],
    ['all', 'Все записи']
  ]) {
    const option = el('option', title);
    option.value = value;
    period.append(option);
  }

  period.value = '30';
  button.before(label, period);

  button.textContent = 'Найти закономерности';
  button.onclick = null;

  result.setAttribute('aria-live', 'polite');
  result.replaceChildren();

  function show(message) {
    result.replaceChildren(
      el('div', message, 'pattern')
    );
  }

  period.addEventListener('change', () => {
    result.replaceChildren();
  });

  async function analyse() {
    let entries;

    try {
      const raw = JSON.parse(
        localStorage.getItem('zerkalo1_entries') || '[]'
      );

      if (!Array.isArray(raw)) throw new Error();

      entries = raw.filter(e =>
        e &&
        typeof e.text === 'string' &&
        e.text.trim() &&
        Number.isFinite(Number(e.t))
      );

    } catch (_) {
      show('Не удалось прочитать дневник. Записи не изменены.');
      return;
    }

    if (period.value !== 'all') {
      const since =
        Date.now() - Number(period.value) * 86400000;

      entries = entries.filter(e => Number(e.t) >= since);
    }

    if (entries.length < 3) {
      show('Пока мало данных: ' + entries.length +
           ' записей. Нужно хотя бы три.');
      return;
    }

    if (entries.length > 200 ||
        entries.reduce((n, e) => n + e.text.length, 0) > 60000) {
      show('Слишком много записей. Выбери меньший период.');
      return;
    }

    if (!confirm(
      'Передать выбранные записи (' + entries.length +
      ') в OpenAI для анализа? Дневник останется без изменений. Запрос использует платный API.'
    )) return;

    button.disabled = true;
    period.disabled = true;

    show('ЗЕРКАЛО ищет связи между записями…');

    const body = JSON.stringify({
      entries: entries.map(e => ({
        t: e.t,
        text: e.text
      })),
      consent: true
    });

    const request = code => fetch('/api/chat/patterns', {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        ...(code ? {
          'X-Zerkalo-Access-Code': code
        } : {})
      },
      body
    });

    try {
      let response = await request('');

      if (response.status === 401) {
        const code = (
          prompt('Введи код доступа ЗЕРКАЛА') || ''
        ).trim();

        if (!code) {
          show('Анализ отменён.');
          return;
        }

        response = await request(code);
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || 'Сервер не ответил');
      }

      if (!Array.isArray(data.patterns)) {
        throw new Error('Некорректный ответ сервера');
      }

      if (!data.patterns.length) {
        show('По выбранным записям надёжных закономерностей пока не найдено.');
        return;
      }

      result.replaceChildren(
        el('div', 'Проанализировано записей: ' +
           data.count, 'small')
      );

      for (const pattern of data.patterns) {
        const card = el('div', '', 'pattern');

        card.append(
          el('b', pattern.observation)
        );

        const details = el('details');
        details.style.marginTop = '10px';

        details.append(el('summary', 'Исходные записи'));

        for (const entry of pattern.evidence) {
          const source = el('div', '', 'card');

          source.append(
            el('div',
              new Date(entry.date).toLocaleString('ru-RU'),
              'date')
          );

          const quote = el('div', entry.text);
          quote.style.whiteSpace = 'pre-wrap';

          source.append(quote);
          details.append(source);
        }

        card.append(details);

        if (pattern.uncertainty) {
          card.append(
            el('p', pattern.uncertainty, 'small')
          );
        }

        result.append(card);
      }

    } catch (error) {
      show('Не удалось выполнить анализ: ' + error.message);

    } finally {
      button.disabled = false;
      period.disabled = false;
    }
  }

  button.addEventListener('click', event => {
    event.preventDefault();
    event.stopImmediatePropagation();

    if (event.isTrusted && !button.disabled) {
      analyse();
    }
  }, true);
})();
