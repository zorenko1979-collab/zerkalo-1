(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const ids = ['app','stage','composer','sheet','menuBtn','sheetClose','paneRecords','input','actions','voice','write','show','patterns','send','result','entries','status'];
  if(ids.some(id => !$(id)) || $('minimalNav')) return;

  const app = $('app');
  const icon = (paths) => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>';
  const icons = {
    diary:icon('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M3 7h4M3 12h4M3 17h4m10-9-5 5-1 3 3-1 5-5"/>'),
    chat:icon('<path d="M19 10a6 6 0 0 1-6 6H8l-4 3v-5a6 6 0 0 1-1-4 6 6 0 0 1 6-6h4a6 6 0 0 1 6 6Z"/><path d="M17 8h1a4 4 0 0 1 3 7v4l-3-2h-3"/>'),
    patterns:icon('<rect x="9" y="2" width="6" height="5" rx="1.5"/><rect x="2" y="17" width="6" height="5" rx="1.5"/><rect x="16" y="17" width="6" height="5" rx="1.5"/><path d="M12 7v5M5 17v-5h14v5"/>'),
    gear:icon('<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="8"/>')
  };

  const head = document.createElement('header');
  head.id='minimalHead';
  const brand=app.querySelector('.brand');
  if(brand){
    brand.removeAttribute('aria-hidden');
    brand.replaceChildren();
    const logo=document.createElement('img');
    logo.src='icons/zerkalo-logo.webp';
    logo.alt='';
    logo.width=38;logo.height=38;
    const name=document.createElement('strong');name.textContent='ЗЕРКАЛО';
    brand.append(logo,name);
    head.append(brand);
  }
  const gear=document.createElement('button');
  gear.id='minimalGear';gear.type='button';gear.innerHTML=icons.gear;
  gear.setAttribute('aria-label','Настройки');
  gear.setAttribute('aria-controls','sheet');
  head.append(gear);app.prepend(head);

  const diary=document.createElement('section');
  diary.id='minimalDiary';diary.className='minimalPage';
  diary.innerHTML='<header class="journal-heading"><div id="journalDate"></div><h1>Мой дневник</h1></header><div id="diaryTimeline" aria-label="Записи дневника"></div><div id="diaryComposer"></div>';
  app.insertBefore(diary,$('stage'));
  const updateDate=()=>{$('journalDate').textContent=new Date().toLocaleDateString(window.ZerkaloI18n.locale(),{weekday:'long',day:'numeric',month:'long'});};updateDate();document.addEventListener('zerkalo:language',updateDate);
  $('diaryTimeline').append($('entries'));
  $('entries').hidden=false;
  $('input').placeholder='Что сейчас у тебя в голове?';
  $('input').setAttribute('aria-label','Новая запись дневника');
  $('voice').textContent='Голос';
  $('voice').setAttribute('aria-label','Записать голосом');
  $('voice').setAttribute('aria-pressed','false');
  $('cancel').textContent='×';
  $('cancel').setAttribute('aria-label','Очистить черновик');
  $('cancel').title='Очистить черновик';
  $('diaryComposer').append($('input'),$('voice'),$('actions'),$('status'),$('show'),$('write'));
  $('show').hidden=true;$('write').hidden=true;
  let pinned=true;
  const timeline=$('diaryTimeline');
  function scrollDiary(){
    if(document.body.dataset.minimalTab!=='diary') return;
    timeline.scrollTop=timeline.scrollHeight;
  }
  timeline.addEventListener('scroll',()=>{
    if(document.body.dataset.minimalTab==='diary') pinned=timeline.scrollHeight-timeline.clientHeight-timeline.scrollTop<70;
  },{passive:true});
  if(window.ResizeObserver) new ResizeObserver(()=>{if(pinned)scrollDiary()}).observe($('entries'));
  document.addEventListener('zerkalo:diary-render',e=>{
    if(e.detail?.scrollEnd) pinned=true;
    if(pinned) requestAnimationFrame(scrollDiary);
  });
  $('input').addEventListener('focus',()=>{if(pinned)requestAnimationFrame(scrollDiary)});
  if(window.visualViewport)visualViewport.addEventListener('resize',()=>{if(pinned)requestAnimationFrame(scrollDiary)});

  const chatHead=document.createElement('header');
  chatHead.id='journalChatHead';chatHead.className='journal-heading';
  chatHead.innerHTML='<h1>Я слушаю.</h1>';
  app.insertBefore(chatHead,$('stage'));

  const patterns=document.createElement('section');
  patterns.id='minimalPatterns';patterns.className='minimalPage';
  patterns.innerHTML='<header class="journal-heading"><h1>Закономерности</h1></header><div id="minimalPatternBox"><div id="minimalPatternStatus" class="status" role="status"></div></div>';
  app.insertBefore(patterns,$('stage'));
  $('send').textContent='Скопировать записи для анализа';
  $('minimalPatternBox').append($('patterns'),$('result'),$('send'));

  const dataStatus=document.createElement('div');
  dataStatus.className='status';dataStatus.setAttribute('role','status');
  $('paneRecords').append(dataStatus);
  const syncStatus=()=>{
    const t=window.ZerkaloI18n.sourceText($('status'));
    if(document.body.dataset.minimalTab==='patterns') $('minimalPatternStatus').textContent=t;
    dataStatus.textContent=t;
  };
  new MutationObserver(syncStatus).observe($('status'),{childList:true,subtree:true,characterData:true});
  syncStatus();
  const dataTab=document.querySelector('[data-pane="paneRecords"]');
  if(dataTab)dataTab.textContent='Данные';

  const nav=document.createElement('nav');nav.id='minimalNav';nav.setAttribute('aria-label','Разделы ЗЕРКАЛА');
  const tabs=[['diary','Дневник'],['chat','Собеседник'],['patterns','Закономерности']];
  function select(tab){
    if(document.body.dataset.minimalTab==='diary'&&tab!=='diary'&&$('voice').getAttribute('aria-pressed')==='true'){
      if(!/^Завершаю/.test(window.ZerkaloI18n.sourceText($('status')))) $('voice').click();
      return;
    }
    if(tab!=='chat'&&document.body.classList.contains('voice-on'))$('voiceStop')?.click();
    if(document.body.classList.contains('sheet-open'))$('sheetClose').click();
    document.activeElement?.blur();
    if(document.body.dataset.minimalTab==='chat'&&tab!=='chat')window.ZerkaloChatScroll?.leave();
    document.body.dataset.minimalTab=tab;
    nav.querySelectorAll('button').forEach(b=>{
      if(b.dataset.tab===tab)b.setAttribute('aria-current','page');
      else b.removeAttribute('aria-current');
    });
    if(tab==='chat')requestAnimationFrame(()=>window.ZerkaloChatScroll?.enter());
    if(tab==='diary'){pinned=true;requestAnimationFrame(scrollDiary)}
    if(tab==='patterns')$('minimalPatternStatus').textContent='';
  }
  for(const [tab,name] of tabs){
    const b=document.createElement('button');b.type='button';b.dataset.tab=tab;
    b.innerHTML=icons[tab];const label=document.createElement('span');label.textContent=name;b.append(label);
    b.onclick=()=>select(tab);nav.append(b);
  }
  app.append(nav);
  gear.onclick=()=>{
    if(document.body.classList.contains('sheet-open'))$('sheetClose').click();
    else{document.querySelector('[data-pane="paneSettings"]')?.click();$('menuBtn').click()}
  };
  $('newConversation')?.addEventListener('click',()=>select('chat'));
  select('diary');
})();
