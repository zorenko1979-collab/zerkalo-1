(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const ids = ['app','stage','composer','sheet','menuBtn',
    'sheetClose','paneRecords','input','actions','voice',
    'write','show','patterns','send','result','entries','status'];

  if (ids.some(id => !$(id)) || $('minimalNav')) return;

  const app = $('app');
  const style = document.createElement('style');

  style.textContent = `
    #minimalHead,#minimalNav,.minimalPage {
      width:100%;max-width:640px;margin:0 auto
    }
    #minimalHead {
      display:flex;align-items:center;
      justify-content:space-between;
      gap:8px;flex:none;padding-bottom:12px
    }
    #minimalHead .brand {
      flex:1;padding-left:44px
    }
    #minimalGear {
      flex:none;width:44px;height:44px;
      background:rgba(20,27,25,.78);
      border:1px solid #ffffff25;
      border-radius:50%;color:#fff;font-size:23px
    }
    .minimalPage {
      flex:1;min-height:0;overflow-y:auto;
      padding:6px 0 12px;display:none
    }
    body[data-minimal-tab="diary"] #minimalDiary,
    body[data-minimal-tab="patterns"] #minimalPatterns {
      display:block
    }
    body:not([data-minimal-tab="chat"]) #stage,
    body:not([data-minimal-tab="chat"]) #composer,
    body:not([data-minimal-tab="chat"]) #voicebar {
      display:none!important
    }
    #minimalNav {
      display:flex;flex:none;
      background:rgba(20,27,25,.92);
      border:1px solid #ffffff25;
      border-radius:24px;overflow:hidden;
      gap:2px;padding:5px;
      margin-bottom:calc(var(--safe-b) + 8px)
    }
    #minimalNav button {
      flex:1;min-width:0;min-height:44px;
      border:0;border-radius:17px;
      background:transparent;color:#c9d3ce;
      font:inherit;font-size:clamp(11px,3.4vw,14px);
      padding:6px 2px;cursor:pointer
    }
    #minimalNav button[aria-current="page"] {
      background:#dfe8e0;color:#18251f
    }
    .minimalBox {
      background:rgba(24,32,29,.93);
      border:1px solid #ffffff26;
      border-radius:22px;padding:16px;color:#edf2ee
    }
    .minimalPage h2 {
      font-size:23px;font-weight:500;margin:0 0 14px
    }
    .minimalPage button {
      color:#edf2ee;background:#35453e;
      border:1px solid #ffffff26;
      border-radius:14px;min-height:44px;
      padding:10px 12px;font:inherit;cursor:pointer
    }
    #minimalDiary #input {
      display:block!important;width:100%;
      min-height:125px;resize:vertical;
      background:#161f1b;color:#f2f6f3;
      border:1px solid #ffffff35;
      border-radius:15px;padding:12px;
      font:inherit;font-size:16px
    }
    #minimalDiary #actions {
      display:grid!important;
      grid-template-columns:1fr 1fr;margin-top:8px
    }
    #minimalDiary #save {
      background:#dfe8e0;color:#18251f
    }
    #minimalDiary #voice {
      width:100%;margin-bottom:12px
    }
    #minimalDiary #show {
      width:100%;margin-top:12px
    }
    #minimalDiary #write,
    #minimalDiary #entries[hidden] {
      display:none!important
    }
    .minimalPage .status {
      color:#d5dfd9;margin:10px 0;min-height:0
    }
    #minimalPatterns button {
      width:100%;margin:8px 0
    }
    #minimalPatterns p {
      font-size:13px;color:#c9d3ce;line-height:1.5
    }
    #composer #menuBtn,#composer #micBtn,
    #composer #kbdBtn,#composer .sep {
      display:none!important
    }
    #paneRecords > .row:empty {display:none}
    #composer {margin-bottom:8px}
  `;

  document.head.appendChild(style);

  const head = document.createElement('header');
  head.id = 'minimalHead';

  const brand = app.querySelector('.brand');
  if (brand) head.append(brand);

  const gear = document.createElement('button');
  gear.id = 'minimalGear';
  gear.type = 'button';
  gear.textContent = '⚙';
  gear.setAttribute('aria-label','Настройки');
  head.append(gear);
  app.prepend(head);

  const diary = document.createElement('section');
  diary.id = 'minimalDiary';
  diary.className = 'minimalPage';
  diary.innerHTML = '<div class="minimalBox" id="minimalEntryBox"><h2>Дневник</h2></div>';
  app.insertBefore(diary,$('stage'));

  $('voice').textContent = '🎙 Записать голосом';
  $('input').placeholder = 'Запиши всё, что сейчас в голове…';
  $('show').textContent = 'Мои записи';

  $('minimalEntryBox').append(
    $('voice'),$('input'),$('actions'),$('status'),
    $('show'),$('entries'),$('write')
  );

  $('entries').hidden = true;

  $('show').addEventListener('click', () => {
    $('entries').hidden = !$('entries').hidden;
    $('show').textContent = $('entries').hidden
      ? 'Мои записи' : 'Скрыть записи';
  });

  const patterns = document.createElement('section');
  patterns.id = 'minimalPatterns';
  patterns.className = 'minimalPage';
  patterns.innerHTML = '<div class="minimalBox" id="minimalPatternBox"><h2>Закономерности</h2><p>Пока здесь работает прежний поиск повторяющихся слов. Анализ связей с помощью ИИ добавим отдельно.</p><div id="minimalPatternStatus" class="status" role="status"></div></div>';

  app.insertBefore(patterns,$('stage'));

  $('send').textContent = 'Скопировать записи для анализа';

  $('minimalPatternBox').append(
    $('patterns'),$('result'),$('send')
  );

  const dataStatus = document.createElement('div');
  dataStatus.className = 'status';
  dataStatus.setAttribute('role','status');
  $('paneRecords').append(dataStatus);

  const syncStatus = () => {
    const t = $('status').textContent;
    $('minimalPatternStatus').textContent = t;
    dataStatus.textContent = t;
  };

  new MutationObserver(syncStatus).observe(
    $('status'),
    {childList:true,subtree:true,characterData:true}
  );

  syncStatus();

  const dataTab = document.querySelector(
    '[data-pane="paneRecords"]'
  );
  if(dataTab) dataTab.textContent = 'Данные';

  const nav = document.createElement('nav');
  nav.id = 'minimalNav';
  nav.setAttribute('aria-label','Разделы ЗЕРКАЛА');

  const tabs = [
    ['diary','Дневник'],
    ['chat','Собеседник'],
    ['patterns','Закономерности']
  ];

  function select(tab) {
    if (
      document.body.dataset.minimalTab === 'diary'
      && tab !== 'diary'
      && /^(Слушаю|Слышу:)/.test($('status').textContent)
    ) {
      $('voice').click();
      return;
    }

    if(tab !== 'chat'
      && document.body.classList.contains('voice-on')) {
      $('voiceStop')?.click();
    }

    if(document.body.classList.contains('sheet-open')) {
      $('sheetClose').click();
    }

    document.activeElement?.blur();
    document.body.dataset.minimalTab = tab;

    nav.querySelectorAll('button').forEach(b => {
      if(b.dataset.tab === tab) {
        b.setAttribute('aria-current','page');
      } else {
        b.removeAttribute('aria-current');
      }
    });

    if(tab === 'chat' && $('chatlog')) {
      $('chatlog').scrollTop = $('chatlog').scrollHeight;
    }
  }

  for(const [tab,name] of tabs) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = name;
    b.dataset.tab = tab;
    b.onclick = () => select(tab);
    nav.append(b);
  }

  app.append(nav);

  gear.onclick = () => {
    if(document.body.classList.contains('sheet-open')) {
      $('sheetClose').click();
    } else {
      document.querySelector(
        '[data-pane="paneSettings"]'
      )?.click();
      $('menuBtn').click();
    }
  };

  $('newConversation')?.addEventListener(
    'click', () => select('chat')
  );

  select('diary');
})();
