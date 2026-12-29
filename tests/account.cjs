'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const auth=require('../lib/account-auth'), endpoint=require('../api/account');
const A='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', B='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
const users={'a-token':{id:A,email:'a@example.test',email_confirmed_at:'2026-12-29'},'b-token':{id:B,email:'b@example.test',email_confirmed_at:'2026-12-29'},'unconfirmed':{id:A,email:'a@example.test'}};
const env0={...process.env};process.env.ZERKALO_AUTH_URL='https://testing.supabase.co';process.env.ZERKALO_AUTH_KEY='public-test-key';process.env.ZERKALO_AUTH_TEST_EMAILS='a@example.test,b@example.test';
let called=[], planScenario='trial';
const trialStart=Date.parse('2026-12-29T00:00:00Z'), trialEnd=trialStart+120*3600*1000;
const iso=n=>new Date(n).toISOString();
global.fetch=async(url,opts)=>{
 const path=new URL(url).pathname, body=opts.body?JSON.parse(opts.body):{}, token=opts.headers.Authorization?.slice(7);
 called.push({path,body,token});
 if(path.endsWith('/rpc/zerkalo_access_status')){
   if(planScenario==='unavailable')return Response.json({}, {status:503});
   const now=planScenario==='trial'?trialEnd-1000:trialEnd;
   return Response.json([{trial_started_at:iso(trialStart),trial_ends_at:iso(trialEnd),server_now:iso(now),subscription_until:planScenario==='subscription'?iso(trialEnd+86400000):null}]);
 }
 if(path.endsWith('/user'))return Response.json(users[token]||{}, {status:users[token]?200:401});
 if(path.endsWith('/otp'))return Response.json({});
 if(path.endsWith('/verify'))return body.token==='123456'?Response.json({access_token:'a-token',refresh_token:'a-refresh',expires_in:3600}):Response.json({}, {status:400});
 if(path.endsWith('/token'))return body.refresh_token==='a-refresh'?Response.json({access_token:'a-token',refresh_token:'a-refreshed',expires_in:3600}):Response.json({}, {status:400});
 if(path.endsWith('/logout'))return new Response(null,{status:204});
 throw Error('unexpected fetch '+url);
};
const req=(body={},headers={},method='POST',query={})=>({method,body,query,headers:{host:'example.vercel.app',origin:'https://example.vercel.app','sec-fetch-site':'same-origin',...headers}});
const res=()=>({headers:{},statusCode:200,status(n){this.statusCode=n;return this;},json(v){this.value=v;return this;},send(v){this.value=v;return this;},setHeader(k,v){this.headers[k]=v;}});
(async()=>{
 let r=res();await endpoint(req({action:'send',email:'stranger@outside.test'}),r);assert.equal(r.statusCode,403);assert.equal(called.length,0);
 r=res();await endpoint(req({action:'send',email:'a@example.test'}),r);assert.equal(r.statusCode,200);assert.equal(called.at(-1).path,'/auth/v1/otp');
 r=res();await endpoint(req({action:'verify',email:'a@example.test',token:'000000'}),r);assert.equal(r.statusCode,401);assert.equal(r.headers['Set-Cookie'],undefined);
 r=res();await endpoint(req({action:'verify',email:'a@example.test',token:'123456'}),r);assert.equal(r.statusCode,200);assert.equal(r.value.user.id,A);assert.equal(r.value.plan.status,'trial');
 assert(r.headers['Set-Cookie'].every(s=>s.includes('HttpOnly; Secure; SameSite=Strict')));
 r=res();await endpoint(req({action:'verify',email:'a@example.test',token:'123456'},{origin:'https://wrong.test'}),r);assert.equal(r.statusCode,403);
 const ca=auth.ACCESS+'=a-token', cb=auth.ACCESS+'=b-token';
 r=res();let q=req({}, {cookie:ca,'x-zerkalo-local-account':A});assert(await auth.requireAccount(q,r));assert.equal(q.zerkaloAccountUser,A);
 r=res();q=req({}, {cookie:cb,'x-zerkalo-local-account':A});assert.equal(await auth.requireAccount(q,r),false);assert.equal(r.statusCode,409);
 r=res();q=req({}, {'x-zerkalo-access-code':'old-shared-code','x-zerkalo-local-account':A});assert.equal(await auth.requireAccount(q,r),false);assert.equal(r.statusCode,401);
 r=res();q=req({}, {cookie:auth.ACCESS+'=unconfirmed','x-zerkalo-local-account':A});assert.equal(await auth.requireAccount(q,r),false);assert.equal(r.statusCode,403);
 // Same verified account, after exactly 120 hours: all AI guards deny before upstream use.
 planScenario='expired';
 r=res();assert.equal(await auth.requireAccount(req({}, {cookie:ca,'x-zerkalo-local-account':A}),r),false);assert.equal(r.statusCode,402);assert.equal(r.value.code,'trial_expired');
 r=res();await endpoint(req({}, {cookie:ca},'GET'),r);assert.equal(r.statusCode,200);assert.equal(r.value.plan.status,'expired');
 r=res();await endpoint(req({}, {cookie:ca},'GET',{op:'context'}),r);assert(r.value.includes('"status":"expired"'));assert(r.value.includes(A));
 planScenario='subscription';
 r=res();assert(await auth.requireAccount(req({}, {cookie:ca,'x-zerkalo-local-account':A}),r));
 planScenario='unavailable';
 r=res();assert.equal(await auth.requireAccount(req({}, {cookie:ca,'x-zerkalo-local-account':A}),r),false);assert.equal(r.statusCode,503);assert.equal(r.value.code,'plan_unavailable');
 r=res();await endpoint(req({}, {cookie:ca},'GET'),r);assert.equal(r.statusCode,200);assert.equal(r.value.plan.status,'unavailable');
 planScenario='trial';
 r=res();await endpoint(req({}, {cookie:ca},'GET',{op:'context'}),r);assert(r.value.includes(A));assert(!r.value.includes('a-token'));assert.equal(r.headers['Cross-Origin-Resource-Policy'],'same-origin');
 r=res();await endpoint(req({action:'refresh'},{cookie:auth.REFRESH+'=a-refresh'}),r);assert.equal(r.statusCode,200);assert(r.headers['Set-Cookie'][1].includes('a-refreshed'));
 r=res();await endpoint(req({action:'logout'},{cookie:ca}),r);assert.equal(r.statusCode,200);assert(r.headers['Set-Cookie'].every(x=>x.includes('Max-Age=0')));
 const store=new Map();
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k),key:i=>[...store.keys()][i]??null,get length(){return store.size;}};
 function mockContext(id){
   const handlers={};
   const w={ZerkaloAccountContext:id?{id,email:'tester@example.test'}:null,addEventListener:(n,fn)=>handlers[n]=fn};
   const c={window:w,localStorage,document:{documentElement:{dataset:{}},addEventListener(){}},location:{href:'https://example.vercel.app/',origin:'https://example.vercel.app',replace:p=>{c.redirect=p;}},console,navigator:{},crypto:require('node:crypto').webcrypto,URL,Headers};
   vm.createContext(c);vm.runInContext(fs.readFileSync('./account-client.js','utf8'),c);return {c,w,handlers};
 }
 localStorage.setItem('zerkalo1_entries','legacy must stay untouched');
 const first=mockContext(A), second=mockContext(B);const s1=first.w.ZerkaloStorage,s2=second.w.ZerkaloStorage;
 s1.setItem('zerkalo1_entries','A diary');s2.setItem('zerkalo1_entries','B diary');s1.setItem('zerkalo1_chat','A conversation');
 assert.equal(s1.getItem('zerkalo1_entries'),'A diary');assert.equal(s2.getItem('zerkalo1_entries'),'B diary');assert.equal(s2.getItem('zerkalo1_chat'),null);
 assert.notEqual(s1.dbName('zerkalo_diary_media'),s2.dbName('zerkalo_diary_media'));assert.equal(s2.length,1);assert.equal(s2.key(0),'zerkalo1_entries');
 assert.equal(localStorage.getItem('zerkalo1_entries'),'legacy must stay untouched');
 first.handlers.storage({key:'zk_account_generation'});assert.equal(first.c.redirect,'/signin.html');assert.throws(()=>s1.getItem('zerkalo1_entries'));
 const guest=mockContext(null);assert.equal(guest.c.redirect,'/signin.html');assert.throws(()=>guest.w.ZerkaloStorage.getItem('zerkalo1_entries'));
 delete process.env.ZERKALO_AUTH_TEST_EMAILS;r=res();await endpoint(req({action:'send',email:'a@example.test'}),r);assert.equal(r.statusCode,503);
 console.log('PASS: allowlist, send/verify, bad code, CSRF, signed cookies, validated account, old-code rejection, stale tab rejection, refresh/logout, per-account local/IDB names, legacy preservation, no config fails closed, trial expiry, subscription, unavailable entitlement');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{Object.assign(process.env,env0);});
