'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const patterns=require('../api/chat/patterns');
const auth=require('../lib/account-auth');
const quota=require('../lib/daily-quota');
process.env.OPENAI_API_KEY='fake-no-external-request';
auth.requireAccount=async()=>true;
let reservations=0;
quota.admit=async()=>{reservations++;return true};
let modelReply,lastBody;
global.fetch=async(url,opts)=>{
  assert.equal(url,'https://api.openai.com/v1/responses');
  lastBody=JSON.parse(opts.body);
  return Response.json({output:[{content:[{type:'output_text',text:JSON.stringify(modelReply)}]}]});
};
const t=Date.parse('2026-12-30T09:00:00Z'), day=86400000;
const entries=[
  {t:t,text:'Мне комфортно в тишине',source:'diary'},
  {t:t+60000,text:'Завтра вечеринка с большой компанией',source:'chat'},
  {t:t+120000,text:'Сегодня прочитал книгу',source:'diary'}
];
const finding=(kind,evidence=[1,2],uncertainty='Пока неясно, как ты относишься к вечеринке.')=>({kind,title:'Тишина и компания',observation:'Ты ценишь тишину и пишешь о предстоящей встрече. Возможно, здесь есть контраст.',evidence,uncertainty,reflection:'Чего тебе хочется от этой встречи?'});
async function run(reply,body={}){
  modelReply=reply;
  const res={statusCode:200,setHeader(){},status(n){this.statusCode=n;return this},json(v){this.value=v;return this}};
  const old=reservations;
  await patterns({method:'POST',body:{entries,consent:true,timeZone:'Europe/Kyiv',periods:[{start:null,end:t+day}],...body}},res);
  assert.equal(res.statusCode,200);assert.equal(reservations,old+1);
  return res.value;
}
const result=(p=[],c=[])=>({patterns:p,currentPatterns:c});
(async()=>{
 const a=await run(result([finding('connection')]));
 assert.equal(a.patterns[0].kind,'connection');assert.deepEqual(a.patterns[0].evidence.map(e=>e.text),entries.slice(0,2).map(e=>e.text));
 assert.match(lastBody.instructions,/не требуется повторение во времени/);
 assert.equal(lastBody.store,false);
 assert.equal(lastBody.text.format.schema.properties.patterns.items.properties.kind.enum.length,3);
 assert.equal((await run(result([finding('recurring')]))).patterns.length,0);
 assert.equal((await run(result([finding('connection',[1,2],'')]))).patterns.length,0);
 assert.equal((await run(result([finding('connection',[1,99]),finding('connection',[1,1]),finding('comparison')]))).patterns.length,0);
 assert.equal((await run(result())).patterns.length,0);
 const dated=[entries[0],{...entries[1],t:t+day}, {...entries[2],t:t+day+60000}];
 assert.equal((await run(result([finding('recurring')]),{entries:dated,periods:[{start:null,end:t+2*day}]})).patterns[0].kind,'recurring');
 const comparePeriods=[{start:t,end:t+day},{start:t-day,end:t}];
 const compareEntries=[{...entries[0],text:'Раньше мне нравились большие компании',t:t-day+60000},{...entries[1],text:'Вчера я встречался с другом',t:t-day+120000},...entries];
 const compare=await run(result([finding('comparison',[1,3])]),{entries:compareEntries,periods:comparePeriods});
 assert.equal(compare.patterns[0].kind,'comparison');
 assert.equal((await run(result([finding('comparison',[3,4])],[finding('connection',[3,4])]),{entries:compareEntries,periods:comparePeriods})).currentPatterns[0].kind,'connection');
 assert.equal((await run(result([finding('comparison',[1,3])],[finding('connection',[3,4])]),{entries,periods:comparePeriods})).patterns.length,0);
 // Exact duplicates cannot alone establish independent evidence, even across dates.
 const duplicateEntries=[entries[0],{...entries[0],t:t+day,text:'  МНЕ КОМФОРТНО В ТИШИНЕ  '},{...entries[2],t:t+day+1000}];
 const dup=await run(result([finding('recurring')]),{entries:duplicateEntries,periods:[{start:null,end:t+2*day}]});
 assert.equal(dup.patterns.length,0);
 assert.equal(lastBody.input.includes('"duplicateOf":1'),true);
 assert.match(lastBody.instructions,/реальный контрпример, исключение или альтернативное объяснение/);
 assert.match(lastBody.instructions,/тестовые записи, ролевые и вымышленные примеры/);
 assert.match(lastBody.instructions,/разные даты сообщений не доказывают/);
 const photo='[Сохранённое описание фото от ИИ, может ошибаться]: Улыбающийся человек';
 const photoEntries=[{...entries[0],text:entries[0].text+'\n'+photo}, {...entries[1],text:photo,source:'diary'},entries[2]];
 const filtered=await run(result([finding('connection')]),{entries:photoEntries});
 const sent=JSON.parse(lastBody.input);
 assert.equal(sent.notes.length,2);
 assert.equal(filtered.count,3);
 assert.deepEqual(sent.notes.map(n=>n.text),[entries[0].text,entries[2].text]);
 assert.equal(filtered.patterns[0].evidence[0].text,entries[0].text);
 // Test user-visible text through the same chat-analysis path used by the app.
 const now=Date.now(), localEntries=entries.map((e,i)=>({...e,t:now-60000+i*1000}));
 let response=result([{...a.patterns[0],evidence:a.patterns[0].evidence}]);
 const window={ZerkaloI18n:{t:s=>s,locale:()=> 'ru-RU',lang:()=> 'ru'},ZerkaloAccount:{request:async()=>Response.json(response)},ZerkaloConversationArchive:{read:async()=>({turns:[],undated:0})}};
 const document={getElementById:id=>id==='diaryAccess'?{checked:true}:null};
 vm.runInNewContext(fs.readFileSync(require.resolve('../patterns-ui'),'utf8'),{window,document,Date,Intl});
 const ui=window.ZerkaloDiaryAnalysis, periods=ui.range('all',1);
 const visible=await ui.analyseChat('',localEntries,periods);
 assert.match(visible,/Возможная связь/);assert.match(visible,/Что пока неясно/);
 response=result();
 const empty=await ui.analyseChat('',localEntries,periods);
 assert.match(empty,/Продолжай записывать наблюдения/);assert.doesNotMatch(empty,/более длинный период/);
 console.log('PASS: same-day connections and uncertainty, date and source evidence constraints, comparison and fallback, all-time empty wording, quota reservation');
})().catch(err=>{console.error(err);process.exitCode=1});
