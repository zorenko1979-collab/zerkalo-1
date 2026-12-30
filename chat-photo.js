(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const composer = $('composer'), send = $('chatsend'), message = $('chatmessage');
  if (!composer || !send || !message || $('chatPhotoAttach')) return;

  let draft = null, selecting = false, generation = 0;
  const DB='zerkalo_chat_photos_v1', STORE='photos', USED='zerkalo_chat_photos_used_v1';
  const validImage=image=>typeof image==='string'&&image.length<=1900000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(image);
  const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9-]{1,100}$/.test(id);
  function open(){
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open(window.ZerkaloStorage.dbName(DB),1);
      req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE,{keyPath:'id'});};
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error||new Error('Ошибка хранилища'));
      req.onblocked=()=>reject(new Error('Хранилище занято'));
    });
  }
  async function operation(mode,action){
    const db=await open();
    return new Promise((resolve,reject)=>{
      let tx,req;
      try{
        tx=db.transaction(STORE,mode);
        req=action(tx.objectStore(STORE));
      }catch(error){db.close();reject(error);return;}
      tx.oncomplete=()=>{db.close();resolve(req.result);};
      tx.onabort=tx.onerror=()=>{db.close();reject(tx.error||new Error('Ошибка хранилища'));};
    });
  }
  async function save(id,image){
    if(!validId(id)||!validImage(image))throw new Error('Не удалось подготовить фото');
    await operation('readwrite',store=>store.put({id,image}));
    try{window.ZerkaloStorage.setItem(USED,'1');}catch(_){}
  }
  async function clearHistory(){
    try{await operation('readwrite',store=>store.clear());}
    catch(error){
      if(window.ZerkaloStorage.getItem(USED)==='1')throw error;
    }
    window.ZerkaloStorage.removeItem(USED);
  }
  function mountStored(element,id,immediateImage){
    if(element.querySelector('.zk-chat-photo-history'))return;
    const host=document.createElement('div');
    host.className='zk-chat-photo-history';
    const draw=image=>{
      if(!validImage(image)){
        host.textContent=window.ZerkaloI18n.t('Фото недоступно на этом устройстве.');
        return;
      }
      const img=document.createElement('img');
      img.alt=window.ZerkaloI18n.t('Фото в переписке');
      img.src=image;img.decoding='async';
      host.replaceChildren(img);
    };
    element.prepend(host);
    if(validImage(immediateImage)){draw(immediateImage);return;}
    if(!validId(id)){draw(null);return;}
    operation('readonly',store=>store.get(id)).then(item=>{
      if(host.isConnected)draw(item?.image);
    }).catch(()=>{if(host.isConnected)draw(null);});
  }
  const css = document.createElement('style');
  css.textContent = `
    #composer.has-chat-photo{flex-wrap:wrap}
    #composer.has-chat-photo #chatsend{display:inline-flex}
    #chatPhotoPreview{flex:0 0 100%;display:flex;align-items:center;gap:9px;padding:6px 3px;border-bottom:1px solid var(--zk-line,rgba(128,128,128,.3))}
    #chatPhotoPreview[hidden]{display:none!important}
    #chatPhotoPreview img{width:64px;height:64px;object-fit:cover;border-radius:8px;flex:none}
    #chatPhotoPreview span{flex:1;min-width:0;font-size:12px;line-height:1.4;color:var(--zk-content,inherit)}
    #chatPhotoRemove{flex:none;min-width:36px;min-height:36px;padding:4px;font-size:22px;background:transparent;color:inherit;border:none}
    #chatPhotoAttach:disabled,#chatPhotoRemove:disabled{opacity:.45}
    #composer.preparing-chat-photo #chatsend{opacity:.45;pointer-events:none}
    .zk-chat-photo-history{margin:0 0 7px;max-width:100%;font-size:12px;color:var(--zk-muted,inherit)}
    .zk-chat-photo-history img{display:block;width:min(240px,100%);aspect-ratio:4/3;object-fit:contain;border-radius:10px;max-width:100%;max-height:220px}
  `;
  document.head.append(css);

  const attach = document.createElement('button');
  attach.type = 'button';
  attach.id = 'chatPhotoAttach';
  attach.className = 'icon-btn';
  attach.setAttribute('aria-label','Прикрепить фото');
  attach.title = 'Прикрепить фото';
  attach.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 13 6-6a3 3 0 1 1 4 4l-8 8a5 5 0 0 1-7-7l9-9a7 7 0 0 1 10 10l-8 8"/></svg>';

  const picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = 'image/*';
  picker.hidden = true;
  const preview = document.createElement('div');
  preview.id = 'chatPhotoPreview';
  preview.hidden = true;
  const thumb = document.createElement('img');
  thumb.alt = 'Выбранное фото';
  const label = document.createElement('span');
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.id = 'chatPhotoRemove';
  remove.textContent = '×';
  remove.setAttribute('aria-label','Убрать фото');
  preview.append(thumb,label,remove);
  composer.prepend(preview);
  composer.insertBefore(attach,$('voiceBtn') || send);
  composer.append(picker);

  function clear(expected) {
    if (expected && expected !== draft) return;
    generation++;
    draft = null;
    thumb.removeAttribute('src');
    preview.hidden = true;
    composer.classList.remove('has-chat-photo');
    picker.value = '';
  }
  async function choose(blob,fromDiary) {
    if (send.disabled||selecting) throw new Error('Дождись ответа Собеседника');
    if (!blob?.type?.startsWith('image/')) throw new Error('Выбери фотографию');
    if (blob.size > 20 * 1024 * 1024) throw new Error('Фото больше 20 МБ');
    if (draft && !confirm('Заменить уже прикреплённое фото?')) return false;
    const ticket=++generation, status=$('chatstatus'), previous=status?.textContent;
    selecting=true;sync();
    if(status)status.textContent='Подготавливаю фото…';
    try{
      // Snapshot File immediately. Android content-provider file access can become stale.
      let bytes;
      try{bytes=await blob.arrayBuffer();}
      catch(_){throw new Error('Не удалось прочитать фото');}
      const copy=new Blob([bytes],{type:blob.type});
      const image=await window.ZerkaloPhotoAnalysis.prepareImage(copy);
      if(!validImage(image))throw new Error('Не удалось подготовить фото');
      if(ticket!==generation||send.disabled)return false;
      draft={image,fromDiary};
      thumb.src=image;
      label.textContent=fromDiary
        ? 'Фото из дневника. Напиши или произнеси вопрос. Фото отправится только после подтверждения.'
        : 'Фото прикреплено. Напиши или произнеси вопрос. Фото отправится только после подтверждения.';
      preview.hidden=false;
      composer.classList.add('has-chat-photo');
      return true;
    }finally{
      selecting=false;sync();
      if(status&&window.ZerkaloI18n.sourceText(status)==='Подготавливаю фото…')status.textContent=previous||'';
    }
  }

  attach.onclick = () => { if(!send.disabled&&!selecting)picker.click(); };
  picker.onchange = async () => {
    const blob = picker.files?.[0];
    if (!blob) return;
    try { await choose(blob,false); }
    catch(error) { alert(error.message); }
    finally { picker.value = ''; }
  };
  remove.onclick = () => { if(!send.disabled&&!selecting)clear(); };
  window.addEventListener('pagehide',()=>clear());
  const sync = () => {
    attach.disabled = remove.disabled = picker.disabled = send.disabled||selecting;
    if(selecting)composer.classList.add('preparing-chat-photo');
    else composer.classList.remove('preparing-chat-photo');
  };
  new MutationObserver(sync).observe(send,{attributes:true,attributeFilter:['disabled']});
  sync();
  window.ZerkaloChatPhoto = Object.freeze({
    current: () => draft,
    isPreparing:()=>selecting,
    clear,save,mountStored,clearHistory,
    prepare: async selected => {
      if (!selected || selected !== draft || !validImage(selected.image)) throw new Error('Фото не выбрано');
      return selected.image;
    },
    async attachDiary(blob) {
      if (!await choose(blob,true)) return;
      document.querySelector('#minimalNav button[data-tab="chat"]')?.click();
    }
  });
  // Existing history is rendered before this script is loaded.
  document.querySelectorAll('[data-chat-photo-id]').forEach(element=>{
    mountStored(element,element.dataset.chatPhotoId);
  });
})();
