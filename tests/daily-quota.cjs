'use strict';
const assert=require('node:assert/strict');
const {Readable}=require('node:stream');
const chat=require('../api/chat.js').default;
const patterns=require('../api/chat/patterns');
const photo=require('../api/chat/photo');
const tts=require('../api/tts');
const stt=require('../api/stt');
const auth=require('../lib/account-auth');
const quota=require('../lib/daily-quota');
const A='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
Object.assign(process.env,{
 ZERKALO_AUTH_URL:'https://testing.supabase.co',ZERKALO_AUTH_KEY:'test-key',
 ZERKALO_AUTH_TEST_EMAILS:'a@example.test',OPENAI_API_KEY:'fake-no-external-request',
 VOICE_LIMITS_MEMORY:'1',VOICE_PAID_ENABLED:'true',VOICE_LIMIT_DEVICE_SEC_DAY:'600'
});
for(const k of ['UPSTASH_REDIS_REST_URL','UPSTASH_REDIS_REST_TOKEN','KV_REST_API_URL','KV_REST_API_TOKEN'])delete process.env[k];
const calls=[];let mode='limited';
const start='2026-12-29T00:00:00Z', end='2027-01-03T00:00:00Z', now='2026-12-30T00:00:00Z';
global.fetch=async(url,opts)=>{
 const p=new URL(url).pathname;calls.push({url,p,body:opts.body?JSON.parse(opts.body):null});
 if(p.endsWith('/user'))return Response.json({id:A,email:'a@example.test',email_confirmed_at:start});
 if(p.endsWith('/zerkalo_access_status'))return Response.json([{trial_started_at:start,trial_ends_at:end,server_now:now,subscription_until:null}]);
 if(p.endsWith('/zerkalo_reserve_daily')){
   if(mode==='unavailable')return Response.json({}, {status:503});
   const b=JSON.parse(opts.body),max=quota.caps[b.p_kind];
   return Response.json([{allowed:mode==='allowed',remaining:mode==='allowed'?max-b.p_units:0,max_units:max,reset_at:'2026-12-31T00:00:00Z'}]);
 }
 throw Error('Unexpected upstream request: '+url);
};
function req(body,stream){
 const r=stream?Readable.from([stream]):{};
 Object.assign(r,{method:'POST',body,headers:{host:'example.vercel.app',origin:'https://example.vercel.app','sec-fetch-site':'same-origin',cookie:auth.ACCESS+'=token','x-zerkalo-local-account':A,'x-voice-duration':'2','content-type':'audio/webm'}});
 return r;
}
const res=()=>({headers:{},statusCode:200,status(n){this.statusCode=n;return this;},json(v){this.value=v;return this;},setHeader(k,v){this.headers[k]=v;},end(v){this.value=JSON.parse(v);}});
(async()=>{
 const fixtures=[
  [chat,req({message:'test'}),'chat'],
  [patterns,req({consent:true,entries:[1,2,3].map(t=>({t:Date.parse(start)+t,text:'test'}))}),'patterns'],
  [photo,req({consent:true,image:'data:image/jpeg;base64,'+Buffer.from([255,216,255,0]).toString('base64')}),'photo'],
  [tts,req({text:'Test'}),'voice'],
  [stt,req(undefined,Buffer.alloc(2000)),'voice']
 ];
 for(const [fn,q,kind] of fixtures){
  const r=res();const prev=calls.length;await fn(q,r);assert.equal(r.statusCode,429,kind);assert.equal(r.value.code,'daily_limit');
  assert.equal(calls.slice(prev).filter(x=>x.p.endsWith('/zerkalo_reserve_daily')).length,1);
  assert.equal(calls.at(-1).body.p_kind,kind);
 }
 let r=res(),prev=calls.length;await chat(req({message:''}),r);assert.equal(r.statusCode,400);assert(!calls.slice(prev).some(c=>c.p.endsWith('/zerkalo_reserve_daily')));
 mode='unavailable';r=res();await chat(req({message:'test'}),r);assert.equal(r.statusCode,503);assert.equal(r.value.code,'quota_unavailable');
 mode='allowed';const q=req({});q.zerkaloAccountUser=A;const granted=await quota.reserve(q,'chat');assert.equal(granted.ok,true);assert.equal(granted.remaining,29);
 assert.equal(calls.filter(x=>x.url.includes('api.openai.com')).length,0);
 console.log('PASS: all five AI routes deny over-limit before OpenAI; invalid request costs no reservation; quota outage fails closed; valid reservation returned');
})().catch(e=>{console.error(e);process.exitCode=1;});
