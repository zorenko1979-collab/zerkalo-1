'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ids=new Map(),handlers={},requests=[],archives=[],bubbles=[],local=new Map(),dbs=new Map(),alerts=[];
let confirmed=true,replyStatus=200,account='A',prepares=0,readCount=0,failWrite=false;
const IMAGE='data:image/jpeg;base64,/9j/4A==';
class Elem {
  constructor(tag='div'){this.tag=tag;this.children=[];this.attrs={};this.classes=new Set();this.classList={add:c=>this.classes.add(c),remove:c=>this.classes.delete(c)};this.value='';this.textContent='';this.disabled=false;this.checked=false;this.hidden=false;this.scrollTop=0;this.scrollHeight=100;this.clientHeight=100;this.style={};this.isConnected=true;this.dataset={};}
  set id(s){this._id=s;ids.set(s,this)} get id(){return this._id}
  setAttribute(k,v){this.attrs[k]=v} removeAttribute(k){delete this.attrs[k];delete this[k]}
  append(...args){this.children.push(...args)} prepend(x){this.children.unshift(x)} replaceChildren(...args){this.children=args}
  querySelector(s){return this.children.find(x=>'.'+x.className===s)||null}
  insertBefore(x,y){assert(this.children.includes(y));this.children.splice(this.children.indexOf(y),0,x)}
  click(){return this.onclick?.()} dispatchEvent(){}
}
const el=id=>{if(!ids.has(id)){const e=new Elem();e.id=id;}return ids.get(id)};
const composer=el('composer'),send=el('chatsend'),msg=el('chatmessage'),voice=el('voiceBtn');el('chatstatus');
composer.append(msg,voice,send);
const document={head:new Elem('head'),createElement:tag=>new Elem(tag),getElementById:id=>ids.get(id)||null,querySelector:()=>({click(){handlers.diaryOpened=true;}}),querySelectorAll:()=>[]};
const indexedDB={open(name){
  const req={};queueMicrotask(()=>{
    if(!dbs.has(name))dbs.set(name,new Map());
    const rows=dbs.get(name);
    req.result={objectStoreNames:{contains:()=>true},close(){},transaction(){
      const tx={objectStore(){return {
        put(row){const q={};queueMicrotask(()=>{if(failWrite){tx.error=Error('quota');tx.onabort();return;}rows.set(row.id,row);q.result=row.id;tx.oncomplete()});return q},
        get(id){const q={};queueMicrotask(()=>{q.result=rows.get(id);tx.oncomplete()});return q},
        clear(){const q={};queueMicrotask(()=>{rows.clear();tx.oncomplete()});return q}
      }}};return tx;}
    };
    req.onsuccess();
  });return req;
}};
const window={addEventListener:(k,v)=>handlers[k]=v,ZerkaloPhotoAnalysis:{prepareImage:async blob=>{prepares++;assert(blob instanceof Blob);assert(blob.type.startsWith('image/'));return IMAGE;}},ZerkaloI18n:{t:x=>x,lang:()=> 'ru',sourceText:e=>e.textContent},ZerkaloDiaryAnalysis:{parse:()=>null},ZerkaloAccount:{request:async (url,opts)=>{requests.push(JSON.parse(opts.body));return {ok:replyStatus===200,status:replyStatus,json:async()=>replyStatus===200?{reply:'Mock reply',activeProfileCount:0}:{error:'quota'}};}},ZerkaloChatScroll:{reply(){}},ZerkaloStorage:{dbName:k=>account+':'+k,setItem:(k,v)=>local.set(account+':'+k,v),getItem:k=>local.get(account+':'+k)||null,removeItem:k=>local.delete(account+':'+k)},ZerkaloConversationArchive:{save:async a=>archives.push(a)}};
const ctx={window,document,indexedDB,Blob,console,confirm:()=>confirmed,alert:m=>alerts.push(m),MutationObserver:class{observe(){}},Event:class{},crypto:require('node:crypto').webcrypto,Date,Math,JSON,Boolean};
ctx.$=el;ctx.pendingMemory=null;ctx.memoryStatus=()=>{};ctx.myExperience=[];ctx.entries=[];ctx.chatHistory=[];ctx.CHAT_KEY='stored_chat';ctx.individualityProfile=[];ctx.chatBubble=(who,text,photoId,image)=>{const e=new Elem();if(photoId||image)window.ZerkaloChatPhoto.mountStored(e,photoId,image);bubbles.push({who,text,photoId,e});return e;};ctx.applyMemoryOperation=()=>{};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('chat-photo.js','utf8'),ctx);
const html=fs.readFileSync('index.html','utf8'),match=html.match(/\$\('chatsend'\)\.onclick=async\(\)=>\{[\s\S]*?\n\};\n\nfunction load\(\)/);
assert(match);
const profileSelector=html.match(/const activeIndividualityProfiles = [\s\S]*?;\nconst profilePayloadFits/);
assert(profileSelector);vm.runInContext(profileSelector[0].slice(0,profileSelector[0].lastIndexOf('\nconst profilePayloadFits')),ctx);
vm.runInContext(match[0].slice(0,match[0].lastIndexOf('\n\nfunction load()')),ctx);
const attach=el('chatPhotoAttach'),preview=el('chatPhotoPreview'),remove=el('chatPhotoRemove'),picker=composer.children.find(e=>e.tag==='input');
const photo={type:'image/png',size:42,arrayBuffer:async()=>{readCount++;return new Uint8Array([0,1,2]).buffer}};
const settle=()=>new Promise(r=>setImmediate(r));
(async()=>{
  assert(attach&&!attach.disabled&&preview.hidden);
  picker.files=[photo];await picker.onchange();assert(!preview.hidden);assert.equal(prepares,1);assert.equal(readCount,1);
  confirmed=false;await send.onclick();assert.equal(requests.length,0);assert(!preview.hidden);assert.equal(dbs.size,0);
  confirmed=true;replyStatus=429;await send.onclick();assert.equal(requests.length,1);assert(!preview.hidden);assert.equal(archives.length,0);
  replyStatus=200;msg.value='Что на фото?';await send.onclick();assert.equal(requests.length,2);assert.equal(requests.at(-1).imageConsent,true);assert.equal(requests.at(-1).image,IMAGE);assert.equal(archives.length,1);assert.equal(el('individualityRequestStatus').textContent,'В последний запрос передано профилей: 0');assert(preview.hidden);assert.equal(msg.value,'');assert.equal(readCount,1);assert.equal(prepares,1);
  const id=archives[0].photoId;assert(id);assert.equal(dbs.get('A:zerkalo_chat_photos_v1').get(id).image,IMAGE);
  assert(archives[0].user.includes('[Фото приложено к этому сообщению]'));assert(!JSON.stringify(archives).includes('data:image'));assert(!JSON.stringify([...local]).includes('data:image'));
  assert.equal(bubbles[0].e.children[0].children[0].src,IMAGE);
  // New page / restored conversation: the persisted reference resolves locally.
  const restored=new Elem();window.ZerkaloChatPhoto.mountStored(restored,id);await settle();assert.equal(restored.children[0].children[0].src,IMAGE);
  account='B';const other=new Elem();window.ZerkaloChatPhoto.mountStored(other,id);await settle();assert.equal(other.children[0].textContent,'Фото недоступно на этом устройстве.');
  await window.ZerkaloChatPhoto.save('b-photo',IMAGE);account='A';
  msg.value='Текст';await send.onclick();assert.equal(requests.length,3);assert(!('image' in requests[2]));assert(!JSON.stringify(requests[2]).includes('data:image'));assert.equal(requests[2].message,'Текст');
  await window.ZerkaloChatPhoto.attachDiary(photo);assert(handlers.diaryOpened);assert(!preview.hidden);
  picker.files=[{type:'image/png',size:12,arrayBuffer:async()=>{throw Error('stale file')}}];await picker.onchange();assert(alerts.includes('Не удалось прочитать фото'));assert(!preview.hidden);remove.click();assert(preview.hidden);
  await window.ZerkaloChatPhoto.attachDiary(photo);handlers.pagehide();assert(preview.hidden);assert.equal(window.ZerkaloChatPhoto.current(),null);
  // If local storage fails, the answer and current on-screen image remain, but no false saved reference is recorded.
  picker.files=[photo];await picker.onchange();failWrite=true;msg.value='Ещё фото';await send.onclick();failWrite=false;
  assert.equal(archives.at(-1).photoId,undefined);assert(el('chatstatus').textContent.startsWith('Не удалось сохранить фото'));assert(preview.hidden);
  await window.ZerkaloChatPhoto.clearHistory();assert.equal(dbs.get('A:zerkalo_chat_photos_v1').size,0);assert.equal(dbs.get('B:zerkalo_chat_photos_v1').size,1);
  console.log('PASS: prepare once, cancel/retry, local photo persistence, restore, account isolation, no resending, file read error, storage failure, and scoped deletion.');
})().catch(e=>{console.error(e);process.exitCode=1;});
