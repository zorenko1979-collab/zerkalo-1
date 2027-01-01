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
  toggle.innerHTML=bookIcon;
  const label=document.createElement('span');toggle.append(label);
  date.before(row);row.append(date,toggle);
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
    label.textContent=book?'Обычный вид':'Книга';
    toggle.setAttribute('aria-label',book?'Вернуть обычный вид дневника':'Оформление старинной книги');
    toggle.setAttribute('aria-pressed',String(book));
    toggle.title=book?'Вернуть обычный вид дневника':'Оформление старинной книги';
  }
  toggle.addEventListener('click',()=>{
    book=!book;
    try{window.ZerkaloStorage.setItem(KEY,book?'book':'standard');}catch(_){}
    render();
    if(book)openBook();else stopOpening();
  });
  const observer=new MutationObserver(()=>{
    const tab=document.body.dataset.minimalTab;
    if(tab!=='diary'||document.body.dataset.diaryEditor==='expanded')stopOpening();
    else if(tab!==lastTab&&book)openBook();
    lastTab=tab;
  });
  observer.observe(document.body,{attributes:true,attributeFilter:['data-minimal-tab','data-diary-editor']});
  render();
  if(book)openBook();
})();
