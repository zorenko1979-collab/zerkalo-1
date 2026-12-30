(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const composer = $('composer'), send = $('chatsend'), message = $('chatmessage');
  if (!composer || !send || !message || $('chatPhotoAttach')) return;

  let draft = null, previewUrl = null;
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
    draft = null;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    thumb.removeAttribute('src');
    preview.hidden = true;
    composer.classList.remove('has-chat-photo');
    picker.value = '';
  }
  function choose(blob,fromDiary) {
    if (send.disabled) throw new Error('Дождись ответа Собеседника');
    if (!blob?.type?.startsWith('image/')) throw new Error('Выбери фотографию');
    if (blob.size > 20 * 1024 * 1024) throw new Error('Фото больше 20 МБ');
    if (draft && !confirm('Заменить уже прикреплённое фото?')) return false;
    clear();
    draft = {blob,fromDiary};
    previewUrl = URL.createObjectURL(blob);
    thumb.src = previewUrl;
    label.textContent = fromDiary
      ? 'Фото из дневника. Напиши или произнеси вопрос. Фото отправится только после подтверждения.'
      : 'Фото прикреплено. Напиши или произнеси вопрос. Фото отправится только после подтверждения.';
    preview.hidden = false;
    composer.classList.add('has-chat-photo');
    return true;
  }

  attach.onclick = () => { if(!send.disabled)picker.click(); };
  picker.onchange = () => {
    const blob = picker.files?.[0];
    if (!blob) return;
    try { choose(blob,false); }
    catch(error) { alert(error.message); }
    finally { picker.value = ''; }
  };
  remove.onclick = () => { if(!send.disabled)clear(); };
  window.addEventListener('pagehide',()=>clear());
  const sync = () => {
    attach.disabled = remove.disabled = picker.disabled = send.disabled;
  };
  new MutationObserver(sync).observe(send,{attributes:true,attributeFilter:['disabled']});
  sync();
  window.ZerkaloChatPhoto = Object.freeze({
    current: () => draft,
    clear,
    prepare: async selected => {
      if (!selected || selected !== draft) throw new Error('Фото не выбрано');
      return await window.ZerkaloPhotoAnalysis.prepareImage(selected.blob);
    },
    attachDiary(blob) {
      if (!choose(blob,true)) return;
      document.querySelector('#minimalNav button[data-tab="chat"]')?.click();
    }
  });
})();
