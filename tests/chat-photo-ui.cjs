'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const ids=new Map(), handlers={}, requests=[], archives=[], bubbles=[], stored=[];
let confirmed=true, replyStatus=200, nextUrl=0, revoked=[];
class Elem {
  constructor(tag='div'){this.tag=tag;this.children=[];this.attrs={};this.classes=new Set();this.classList={add:c=>this.classes.add(c),remove:c=>this.classes.delete(c)};this.value='';this.textContent='';this.disabled=false;this.checked=false;this.hidden=false;this.scrollTop=0;this.scrollHeight=100;this.clientHeight=100;this.style={};}
  set id(s){this._id=s;ids.set(s,this)} get id(){return this._id}
  setAttribute(k,v){this.attrs[k]=v} removeAttribute(k){delete this.attrs[k];delete this[k]}
  append(...args){this.children.push(...args)} prepend(x){this.children.unshift(x)}
  insertBefore(x,y){assert(this.children.includes(y));this.children.splice(this.children.indexOf(y),0,x)}
  click(){this.onclick?.()} dispatchEvent(){}
}
const el=id=>{if(!ids.has(id)){const e=new Elem();e.id=id;}return ids.get(id)};
const composer=el('composer'), send=el('chatsend'), msg=el('chatmessage'), voice=el('voiceBtn');
composer.append(msg,voice,send);
const document={head:new Elem('head'),createElement:tag=>new Elem(tag),getElementById:id=>ids.get(id)||null,querySelector:()=>({click(){handlers.diaryOpened=true;}})};
const window={addEventListener:(k,v)=>handlers[k]=v,ZerkaloPhotoAnalysis:{prepareImage:async blob=>{assert(blob.type.startsWith('image/'));return 'data:image/jpeg;base64,/9j/4A==';}},ZerkaloI18n:{t:x=>x,lang:()=> 'ru'},ZerkaloDiaryAnalysis:{parse:()=>null},ZerkaloAccount:{request:async (url,opts)=>{requests.push(JSON.parse(opts.body));return {ok:replyStatus===200,status:replyStatus,json:async()=>replyStatus===200?{reply:'Mock reply'}:{error:'quota'}};}},ZerkaloChatScroll:{reply(){}},ZerkaloStorage:{setItem:(k,v)=>stored.push(v)},ZerkaloConversationArchive:{save:async a=>archives.push(a)}};
const ctx={window,document,console,confirm:()=>confirmed,alert:m=>{throw Error(m)},MutationObserver:class{observe(){}},Event:class{},URL:{createObjectURL:()=> 'blob:fake-'+(++nextUrl),revokeObjectURL:u=>revoked.push(u)},crypto:require('node:crypto').webcrypto,Date,Math,JSON,Boolean};
ctx.$=el;ctx.pendingMemory=null;ctx.memoryStatus=()=>{};ctx.myExperience=[];ctx.entries=[];ctx.chatHistory=[];ctx.CHAT_KEY='stored_chat';ctx.individualityProfile=[];ctx.chatBubble=(who,text)=>{bubbles.push({who,text});return {};};ctx.applyMemoryOperation=()=>{};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('chat-photo.js','utf8'),ctx);
const html=fs.readFileSync('index.html','utf8'), match=html.match(/\$\('chatsend'\)\.onclick=async\(\)=>\{[\s\S]*?\n\};\n\nfunction load\(\)/);
assert(match,'chat send handler must exist');
vm.runInContext(match[0].slice(0,match[0].lastIndexOf('\n\nfunction load()')),ctx);
const attach=el('chatPhotoAttach'), preview=el('chatPhotoPreview'), remove=el('chatPhotoRemove');
const picker=composer.children.find(e=>e.tag==='input'), photo={type:'image/png',size:42};
(async()=>{
 assert(attach&&!attach.disabled&&preview.hidden);
 picker.files=[photo];picker.onchange();assert(!preview.hidden);assert(composer.classes.has('has-chat-photo'));assert(window.ZerkaloChatPhoto.current().blob===photo);
 confirmed=false;await send.onclick();assert.equal(requests.length,0);assert(!preview.hidden);
 confirmed=true;replyStatus=429;await send.onclick();assert.equal(requests.length,1);assert(!preview.hidden);assert.equal(archives.length,0);
 replyStatus=200;msg.value='Что на фото?';await send.onclick();assert.equal(requests.length,2);assert.equal(requests.at(-1).imageConsent,true);assert(requests.at(-1).image.startsWith('data:image/jpeg'));assert.equal(archives.length,1);assert(preview.hidden);assert.equal(msg.value,'');
 assert(archives[0].user.includes('[Фото приложено к этому сообщению]'));assert(!JSON.stringify(archives).includes('data:image'));assert(!JSON.stringify(stored).includes('data:image'));assert(revoked.length>=1);
 msg.value='Текст';await send.onclick();assert.equal(requests.length,3);assert(!('image' in requests[2]));assert.equal(requests[2].message,'Текст');
 window.ZerkaloChatPhoto.attachDiary(photo);assert(handlers.diaryOpened);assert(!preview.hidden);remove.click();assert(preview.hidden);
 window.ZerkaloChatPhoto.attachDiary(photo);handlers.pagehide();assert(preview.hidden);assert.equal(window.ZerkaloChatPhoto.current(),null);
 console.log('PASS: attach/remove, confirm/cancel, retry after quota, photo payload, local text-only history, ordinary chat, diary transfer, pagehide clears draft.');
})().catch(e=>{console.error(e);process.exitCode=1});
