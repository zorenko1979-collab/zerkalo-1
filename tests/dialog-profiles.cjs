'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const chat=require('../api/chat.js').default;
const auth=require('../lib/account-auth.js'),quota=require('../lib/daily-quota.js');
process.env.OPENAI_API_KEY='fake-no-external-request';
auth.requireAccount=async()=>true;
let reservations=0, calls=[];
quota.admit=async(_req,_res,kind)=>{assert.equal(kind,'chat');reservations++;return true};
global.fetch=async(url,opts)=>{
  assert.equal(url,'https://api.openai.com/v1/responses');
  const body=JSON.parse(opts.body); calls.push(body);
  const text=body.text?.format?.name==='memory_operation'
    ? JSON.stringify({action:'add',note:'Любит философские беседы',targets:[]})
    : 'Mock conversation reply';
  return Response.json({output:[{content:[{type:'output_text',text}]}]});
};
// Synthetic import fixture: the exact uploaded private profile is not part of the repo.
const profile={name:'Метод самопознания',type:'integrated_method_reference',
  integrated_method:[{method:'Отделить наблюдение от объяснения'}],
  dialogue_examples:[{input:'Кто наблюдает?',example_answer:'Различи опыт и объяснение'}]};
const inputProfile=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2],'utf8')):profile;
const record={name:'test-profile.json',size:Buffer.byteLength(JSON.stringify(inputProfile)),enabled:true,profile:inputProfile};
function response(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this},json(value){this.value=value;return this}}}
async function request(body){const res=response();await chat({method:'POST',body:{message:'Что значит наблюдать?',...body}},res);return res;}
const html=fs.readFileSync('index.html','utf8');
const profileCode=html.slice(html.indexOf('let individualityProfile = null;'),html.indexOf("try{\n  const saved=JSON.parse(window.ZerkaloStorage.getItem(CHAT_KEY)"));
assert(profileCode.includes('individualityFile'));
const memCode=html.slice(html.indexOf('function saveMemoryUpdate('),html.indexOf("$('memoryApprove').onclick"));
class Elem{
  constructor(){this.children=[];this.dataset={};this.checked=false;this.value='';}
  set textContent(v){this._text=v;this.children=[]}get textContent(){return this._text||''}
  append(...args){this.children.push(...args)}appendChild(x){this.children.push(x)}addEventListener(k,f){this[k]=f}
}
function profileContext(storage=new Map()){
  const elements=new Map(),el=id=>{if(!elements.has(id))elements.set(id,new Elem());return elements.get(id)};
  const document={createElement:()=>new Elem()};
  const window={ZerkaloStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}};
  const ctx=vm.createContext({$:el,document,window,console});
  vm.runInContext(profileCode,ctx);
  return {ctx,el,storage,active:()=>JSON.parse(vm.runInContext('JSON.stringify(activeIndividualityProfiles())',ctx))};
}
(async()=>{
 const ui=profileContext();
 const file={name:record.name,size:record.size,text:async()=>'\uFEFF'+JSON.stringify(inputProfile)};
 await ui.el('individualityFile').change({target:{files:[file],value:'file'}});
 assert.equal(ui.el('individualityActive').textContent,'Активных профилей: 1 из 1');
 assert.match(ui.el('individualityRequestStatus').textContent,/до перезагрузки/);
 assert.equal(ui.active()[0].profile.name,inputProfile.name);
 assert.equal(ui.storage.size,0);
 ui.el('rememberProfiles').checked=true;ui.el('rememberProfiles').change();
 const restored=profileContext(ui.storage);assert.equal(restored.active().length,1);assert.equal(restored.el('rememberProfiles').checked,true);
 const checkbox=restored.el('profileList').children[0].children[0];
 checkbox.checked=false;checkbox.onchange();assert.equal(restored.active().length,0);
 assert.equal(restored.el('individualityActive').textContent,'Активных профилей: 0 из 1');
 checkbox.checked=true;checkbox.onchange();assert.equal(restored.active().length,1);
 await restored.el('individualityFile').change({target:{files:[{name:'bad.json',size:1,text:async()=>'{'}],value:'file'}});
 assert.match(restored.el('individualityStatus').textContent,/JSON-профиль/);assert.equal(restored.active().length,1);
 let r=await request({individualityProfile:restored.active()});
 assert.equal(r.statusCode,200);assert.equal(r.value.activeProfileCount,1);
 const body=calls.at(-1);assert.equal(body.store,false);
 const sent=JSON.parse(body.input[0].content.split('\n').slice(1).join('\n'));
 assert.equal(sent[0].profile.name,inputProfile.name);assert.deepEqual(sent[0].profile,inputProfile);
 assert.match(body.instructions,/Сначала отвечай по существу/);assert.match(body.instructions,/сильный контраргумент/);
 assert.match(body.instructions,/integrated_method/);assert.match(body.instructions,/не навязывает его мировоззрение/);
 r=await request({individualityProfile:[{...record,enabled:false}]});
 assert.equal(r.statusCode,200);assert.equal(r.value.activeProfileCount,0);assert.equal(calls.at(-1).input.length,1);
 const prev=reservations;
 r=await request({individualityProfile:[{name:'big',profile:{x:'a'.repeat(120001)}}]});
 assert.equal(r.statusCode,400);assert.equal(reservations,prev);
 r=await request({individualityProfile:{name:'wrong'}});assert.equal(r.statusCode,400);assert.equal(reservations,prev);
 r=await request({collectExperience:true,personalMemory:[]});assert.equal(r.value.experience.action,'add');
 const memUI=profileContext();memUI.storage.set('my','[]');
 vm.runInContext("let myExperience=[];const MY_EXPERIENCE_KEY='my';let visible='';function memoryStatus(s){visible=s;}",memUI.ctx);
 memUI.el('experienceList').childNodes=[];
 vm.runInContext(memCode,memUI.ctx);
 assert.equal(vm.runInContext("saveMemoryUpdate([{note:'Любит философские беседы'}],false,'[]')",memUI.ctx),true);
 assert.equal(vm.runInContext('visible',memUI.ctx),'');
 assert.equal(memUI.el('experienceCount').textContent,'Накоплено наблюдений: 1');
 assert.equal(JSON.parse(memUI.storage.get('my')).length,1);
 console.log('PASS: valid/BOM profile import, opt-in persistence, toggle, malformed file preservation, exact active payload, disabled profile exclusion, size guard before quota, reply instructions, memory saved without technical chat status');
})().catch(e=>{console.error(e);process.exitCode=1});
