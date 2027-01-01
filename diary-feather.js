// Local, optional visual effect. The native textarea retains its caret, selection and accessibility.
(() => {
  'use strict';
  const input=document.getElementById('input'),composer=document.getElementById('diaryComposer');
  const title=document.querySelector('#diaryEditorHead .diary-editor-title');
  const icon=title?.querySelector('svg');
  if(!input||!composer||!title||!icon)return;
  const KEY='zerkalo_diary_feather_v1';
  let enabled=true;
  try{enabled=window.ZerkaloStorage.getItem(KEY)!=='off';}catch(_){}
  const toggle=document.createElement('button');
  toggle.id='diaryFeatherToggle';toggle.type='button';
  toggle.setAttribute('aria-label','Эффект пера');
  toggle.title='Включить или выключить эффект пера';
  toggle.setAttribute('aria-pressed',String(enabled));
  title.insertBefore(toggle,icon);toggle.append(icon);

  const feather=document.createElement('div');
  feather.id='diaryWritingFeather';feather.hidden=true;feather.setAttribute('aria-hidden','true');
  feather.innerHTML='<svg aria-hidden="true" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><path class="feather-vane" d="M29 3C20 0 10 9 8 16c-1 3 0 6 1 7 7 1 13-4 16-9 2-3 4-7 4-11Z"/><path class="feather-quill" d="M9 23 24 8M12 20l7-.5M16 16l.5-5"/><path class="feather-tip" d="M3 29 10 22"/></svg>';
  composer.append(feather);

  const mirror=document.createElement('div');
  mirror.setAttribute('aria-hidden','true');
  mirror.style.cssText='position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none;box-sizing:border-box;border:0;margin:0;max-width:none;min-width:0;height:auto;min-height:0;max-height:none;overflow:visible;white-space:pre-wrap;overflow-wrap:break-word;';
  document.body.append(mirror);
  const marker=document.createElement('span');
  const props=['fontFamily','fontSize','fontWeight','fontStyle','fontVariant','fontStretch','fontKerning','fontFeatureSettings','lineHeight','letterSpacing','wordSpacing','textIndent','textTransform','textAlign','direction','tabSize','paddingTop','paddingRight','paddingBottom','paddingLeft','whiteSpace','overflowWrap','wordBreak'];
  let frame=null,writingTimer=null,composing=false;

  function hide(){
    feather.hidden=true;
    mirror.replaceChildren();
    delete feather.dataset.writing;
  }
  function active(){
    return enabled&&!composing&&document.body.dataset.diaryEditor==='expanded'&&
      document.activeElement===input&&!input.disabled&&!input.readOnly&&
      input.selectionStart!==null&&input.selectionStart===input.selectionEnd&&input.clientWidth>0;
  }
  function position(){
    frame=null;
    if(!active()){hide();return;}
    // Match the visible textarea's content width, wrapping and typography.
    const style=getComputedStyle(input);
    for(const prop of props)mirror.style[prop]=style[prop];
    mirror.style.width=input.clientWidth+'px';
    const caret=input.selectionStart;
    // Include the text after the caret so words wrap just as in the textarea.
    marker.textContent=input.value.slice(caret)||'\u200b';
    mirror.replaceChildren(document.createTextNode(input.value.slice(0,caret)),marker);
    const markerRect=marker.getClientRects()[0],mirrorRect=mirror.getBoundingClientRect();
    if(!markerRect){hide();return;}
    const box=input.getBoundingClientRect(),parent=composer.getBoundingClientRect();
    const x=box.left+input.clientLeft+markerRect.left-mirrorRect.left-input.scrollLeft;
    const y=box.top+input.clientTop+markerRect.bottom-mirrorRect.top-input.scrollTop;
    const glyphTop=box.top+input.clientTop+markerRect.top-mirrorRect.top-input.scrollTop;
    // The decoration must never appear outside the textarea while it is scrolled.
    const clipLeft=Math.max(box.left,parent.left),clipRight=Math.min(box.right,parent.right);
    const clipTop=Math.max(box.top,parent.top),clipBottom=Math.min(box.bottom,parent.bottom);
    mirror.replaceChildren();
    if(!Number.isFinite(x)||!Number.isFinite(y)||x<clipLeft-1||x>clipRight+1||glyphTop<clipTop-1||y>clipBottom+1){hide();return;}
    feather.dataset.flipped=String(x+31>clipRight);
    feather.style.left=(x-parent.left-composer.clientLeft+composer.scrollLeft)+'px';
    feather.style.top=(y-parent.top-composer.clientTop+composer.scrollTop)+'px';
    feather.hidden=false;
  }
  function schedule(){
    if(frame===null)frame=requestAnimationFrame(position);
  }
  function onTyping(){
    if(enabled&&!composing&&document.activeElement===input){
      feather.dataset.writing='true';
      clearTimeout(writingTimer);
      writingTimer=setTimeout(()=>{delete feather.dataset.writing;},240);
    }
    schedule();
  }
  // Tapping the toggle should not move the typing focus or close the keyboard.
  toggle.addEventListener('pointerdown',e=>{if(document.activeElement===input)e.preventDefault();});
  toggle.addEventListener('click',()=>{
    enabled=!enabled;toggle.setAttribute('aria-pressed',String(enabled));
    try{window.ZerkaloStorage.setItem(KEY,enabled?'on':'off');}catch(_){}
    if(!enabled)hide();else schedule();
  });
  input.addEventListener('input',onTyping);
  for(const event of ['focus','click','keyup','select','scroll','pointerup'])input.addEventListener(event,schedule);
  input.addEventListener('blur',hide);
  input.addEventListener('compositionstart',()=>{composing=true;hide();});
  input.addEventListener('compositionend',()=>{composing=false;schedule();});
  document.addEventListener('selectionchange',()=>{if(document.activeElement===input)schedule();});
  composer.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  window.visualViewport?.addEventListener('resize',schedule,{passive:true});
  window.visualViewport?.addEventListener('scroll',schedule,{passive:true});
  if(window.ResizeObserver)new ResizeObserver(schedule).observe(input);
  const observer=new MutationObserver(()=>{if(active())schedule();else hide();});
  observer.observe(document.body,{attributes:true,attributeFilter:['data-diary-editor']});
  observer.observe(input,{attributes:true,attributeFilter:['disabled','readonly']});
  document.addEventListener('zerkalo:language',schedule);
})();
