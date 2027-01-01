// Optional, local journal appearance. No diary entries are copied or modified.
(() => {
  'use strict';
  const diary=document.getElementById('minimalDiary'),timeline=document.getElementById('diaryTimeline'),composer=document.getElementById('diaryComposer');
  const header=diary?.querySelector('.journal-heading'),date=document.getElementById('journalDate');
  if(!diary||!timeline||!composer||!header||!date||document.getElementById('diaryBookToggle'))return;
  const KEY='zerkalo_diary_book_view_v1';
  let book=false,openingTimer=null,lastTab=document.body.dataset.minimalTab;
  try{book=window.ZerkaloStorage.getItem(KEY)==='book';}catch(_){}

  // A single page for narrow phones; the normal layout stays unchanged via display:contents.
  const pages=document.createElement('div');pages.id='diaryBookPages';
  timeline.before(pages);pages.append(timeline,composer);
  const cover=document.createElement('div');
  cover.id='diaryBookCover';cover.setAttribute('aria-hidden','true');
  cover.textContent='Дневник';pages.append(cover);

  const row=document.createElement('div');row.className='diary-heading-top';
  const toggle=document.createElement('button');toggle.id='diaryBookToggle';toggle.type='button';
  const bookIcon='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1v15"/><path d="M5 8h4m-4 4h4m6-4h4m-4 4h4"/></svg>';
  const starIcon='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5 14.9 8.5 21.5 9.5 16.8 14.2 18 21 12 17.8 6 21 7.2 14.2 2.5 9.5 9.1 8.5Z"/></svg>';
  const label=document.createElement('span');label.className='diary-book-toggle-label';
  toggle.innerHTML=bookIcon;toggle.append(label);
  date.before(row);row.append(date,toggle);
  const menu=document.createElement('div');menu.id='diaryBookMenu';menu.hidden=true;
  menu.setAttribute('aria-label','Меню дневника');
  header.append(menu);
  function closeMenu(){
    menu.hidden=true;
    if(book)toggle.setAttribute('aria-expanded','false');
  }
  function menuAction(text,action){
    const button=document.createElement('button');
    button.type='button';button.textContent=text;
    button.addEventListener('click',()=>{closeMenu();action();});
    menu.append(button);
  }
  menuAction('Обычный вид',()=>setBook(false));
  menuAction('Собеседник',()=>document.querySelector('#minimalNav button[data-tab="chat"]')?.click());
  menuAction('Закономерности',()=>document.querySelector('#minimalNav button[data-tab="patterns"]')?.click());
  menuAction('Настройки',()=>document.getElementById('minimalGear')?.click());
  document.addEventListener('pointerdown',event=>{
    if(!menu.hidden&&!event.target.closest('#diaryBookMenu,#diaryBookToggle'))closeMenu();
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!menu.hidden){closeMenu();toggle.focus({preventScroll:true});}
  });
  function stopOpening(){
    clearTimeout(openingTimer);openingTimer=null;
    delete pages.dataset.bookOpening;
  }
  function openBook(){
    stopOpening();
    if(!book||document.body.dataset.minimalTab!=='diary'||document.body.dataset.diaryEditor==='expanded'||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
    // Restart only on entry into the diary or explicit switching to book view.
    pages.dataset.bookOpening='true';
    openingTimer=setTimeout(stopOpening,800);
  }
  cover.addEventListener('animationend',stopOpening);
  function render(){
    diary.dataset.diaryView=book?'book':'standard';
    document.body.dataset.diaryBookView=diary.dataset.diaryView;
    closeMenu();
    toggle.innerHTML=book?starIcon:bookIcon;toggle.append(label);
    label.textContent=book?'Меню дневника':'Книга';
    toggle.setAttribute('aria-label',book?'Меню дневника':'Оформление старинной книги');
    toggle.title=book?'Меню дневника':'Оформление старинной книги';
    if(book){
      if(header.parentElement!==pages)pages.prepend(header);
      toggle.removeAttribute('aria-pressed');
      toggle.setAttribute('aria-controls','diaryBookMenu');
      toggle.setAttribute('aria-expanded','false');
    }else{
      if(header.parentElement===pages)pages.before(header);
      toggle.removeAttribute('aria-controls');toggle.removeAttribute('aria-expanded');
      toggle.setAttribute('aria-pressed','false');
    }
  }
  function setBook(value){
    book=value;
    try{window.ZerkaloStorage.setItem(KEY,book?'book':'standard');}catch(_){}
    render();
    if(book)openBook();else stopOpening();
  }
  toggle.addEventListener('click',()=>{
    if(!book){setBook(true);return;}
    stopOpening();
    menu.hidden=!menu.hidden;
    toggle.setAttribute('aria-expanded',String(!menu.hidden));
  });
  const observer=new MutationObserver(()=>{
    const tab=document.body.dataset.minimalTab;
    if(tab!=='diary'||document.body.dataset.diaryEditor==='expanded'){stopOpening();closeMenu();}
    else if(tab!==lastTab&&book){closeMenu();openBook();}
    lastTab=tab;
  });
  observer.observe(document.body,{attributes:true,attributeFilter:['data-minimal-tab','data-diary-editor']});
  render();
  if(book)openBook();
})();
