'use strict';
const assert = require('node:assert/strict');
const chat = require('../api/chat.js').default;
const diaryPhoto = require('../api/chat/photo.js');
const auth = require('../lib/account-auth.js');
const quota = require('../lib/daily-quota.js');
const A = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
Object.assign(process.env,{
  ZERKALO_AUTH_URL:'https://testing.supabase.co', ZERKALO_AUTH_KEY:'fake-test-key',
  ZERKALO_AUTH_TEST_EMAILS:'a@example.test', OPENAI_API_KEY:'fake-never-sent'
});
const start='2026-12-29T00:00:00Z',end='2027-01-03T00:00:00Z';
let expired=false, used={chat:0,photo:0}, calls=[];
global.fetch=async(url,opts)=>{
  const p=new URL(url).pathname;
  const body=opts.body?JSON.parse(opts.body):null;
  calls.push({p,body});
  if(p.endsWith('/user'))return Response.json({id:A,email:'a@example.test',email_confirmed_at:start});
  if(p.endsWith('/zerkalo_access_status'))return Response.json([{
    trial_started_at:start,trial_ends_at:end,server_now:expired?end:'2026-12-30T00:00:00Z',subscription_until:null
  }]);
  if(p.endsWith('/zerkalo_reserve_daily')){
    const kind=body.p_kind, max=quota.caps[kind], allowed=(used[kind]||0)+body.p_units<=max;
    if(allowed)used[kind]=(used[kind]||0)+body.p_units;
    return Response.json([{allowed,remaining:max-(used[kind]||0),max_units:max,reset_at:'2026-12-31T00:00:00Z'}]);
  }
  if(p==='/v1/responses')return Response.json({output:[{content:[{type:'output_text',text:'Test response'}]}]});
  throw Error('Unexpected upstream URL '+url);
};
const req=(body,account=A)=>({method:'POST',body,headers:{
  host:'example.vercel.app',origin:'https://example.vercel.app','sec-fetch-site':'same-origin',
  cookie:auth.ACCESS+'=token','x-zerkalo-local-account':account
}});
const res=()=>({headers:{},statusCode:200,status(n){this.statusCode=n;return this;},json(v){this.value=v;return this;},setHeader(k,v){this.headers[k]=v;}});
const run=async(fn,body,account)=>{const response=res();await fn(req(body,account),response);return response};
const image='data:image/jpeg;base64,'+Buffer.from([255,216,255,224,0,0,255,217]).toString('base64');
const picture={message:'What is in the photo?',image,imageConsent:true};
const upstream=()=>calls.filter(c=>c.p==='/v1/responses');
(async()=>{
  let r=await run(chat,{...picture,imageConsent:false});
  assert.equal(r.statusCode,400);assert.equal(used.photo,0);assert.equal(upstream().length,0);
  r=await run(chat,{...picture,image:'data:image/jpeg;base64,AAAAAA=='});
  assert.equal(r.statusCode,400);assert.equal(used.photo,0);assert.equal(upstream().length,0);
  r=await run(chat,picture,'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
  assert.equal(r.statusCode,409);assert.equal(used.photo,0);
  expired=true;r=await run(chat,picture);assert.equal(r.statusCode,402);assert.equal(used.photo,0);expired=false;
  r=await run(chat,picture);assert.equal(r.statusCode,200);assert.equal(used.photo,1);assert.equal(used.chat,0);
  let body=upstream().at(-1).body;
  assert.equal(body.store,false);
  assert.deepEqual(body.input.at(-1).content,[{type:'input_text',text:picture.message},{type:'input_image',image_url:image,detail:'auto'}]);
  // Both photo entry points use the same quota.
  r=await run(diaryPhoto,{image,consent:true});assert.equal(r.statusCode,200);assert.equal(used.photo,2);
  r=await run(chat,picture);assert.equal(r.statusCode,200);assert.equal(used.photo,3);
  const before=upstream().length;
  r=await run(chat,picture);assert.equal(r.statusCode,429);assert.equal(r.value.scope,'photo');assert.equal(upstream().length,before);
  r=await run(diaryPhoto,{image,consent:true});assert.equal(r.statusCode,429);assert.equal(upstream().length,before);
  r=await run(chat,{message:'Just text',history:[{role:'user',content:'[Photo attached to this message]'}]});
  assert.equal(r.statusCode,200);assert.equal(used.chat,1);assert.equal(used.photo,3);
  body=upstream().at(-1).body;assert.equal(body.input.at(-1).content,'Just text');assert(!JSON.stringify(body.input).includes('data:image'));
  console.log('PASS: image consent/validation, account and trial guards, multimodal input, shared photo quota, blocked fourth image before OpenAI, independent text chat.');
})().catch(e=>{console.error(e);process.exitCode=1;});
