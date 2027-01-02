// Auth boundary for the free launch. No diary or message data goes to Supabase.
'use strict';
const entitlement=require('./entitlement');
const ACCESS='__Host-zk_at', REFRESH='__Host-zk_rt';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const validEmail=e=>typeof e==='string'&&e.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const normalize=e=>typeof e==='string'?e.trim().toLowerCase():'';
function config(){
  const url=String(process.env.ZERKALO_AUTH_URL||'').replace(/\/$/,'');
  const key=String(process.env.ZERKALO_AUTH_KEY||'');
  const testers=new Set(String(process.env.ZERKALO_AUTH_TEST_EMAILS||'').split(',').map(normalize).filter(validEmail));
  // Public signup remains explicitly disabled until production email delivery is ready.
  const publicRegistration=process.env.ZERKALO_PUBLIC_REGISTRATION==='true';
  let u;try{u=new URL(url);}catch(_){return null;}
  if(u.protocol!=='https:'||!u.hostname.endsWith('.supabase.co')||u.port||u.pathname!=='/'||u.search||u.hash||u.username||u.password||!key||(!publicRegistration&&!testers.size))return null;
  return {url,key,testers,publicRegistration};
}
function cookie(req,name){
  const str=String(req.headers.cookie||'');
  const found=str.split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='));
  if(!found)return '';
  try{return decodeURIComponent(found.slice(name.length+1));}catch(_){return '';}
}
function cookieLine(name,value,seconds){
  return name+'='+encodeURIComponent(value)+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+Math.max(0,Math.floor(seconds));
}
function clear(res){res.setHeader('Set-Cookie',[cookieLine(ACCESS,'',0),cookieLine(REFRESH,'',0)]);}
function setSession(res,data){
  if(typeof data.access_token!=='string'||typeof data.refresh_token!=='string'||data.access_token.length>3500||data.refresh_token.length>512||!data.access_token||!data.refresh_token)throw new Error('invalid session');
  const expires=Math.max(30,Math.min(3600,Number(data.expires_in)||3600));
  res.setHeader('Set-Cookie',[cookieLine(ACCESS,data.access_token,expires),cookieLine(REFRESH,data.refresh_token,30*86400)]);
}
async function authRequest(cfg,path,{method='GET',body,access}={}){
  const headers={apikey:cfg.key,'Content-Type':'application/json'};
  if(access)headers.Authorization='Bearer '+access;
  const response=await fetch(cfg.url+'/auth/v1'+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(10000),redirect:'error'});
  let data={};try{data=await response.json();}catch(_){}
  return {ok:response.ok,status:response.status,data};
}
function eligibleEmail(cfg,email){return validEmail(email)&&(cfg.publicRegistration===true||cfg.testers.has(normalize(email)));}
function eligible(cfg,user){
  return !!user&&UUID.test(user.id)&&!!user.email_confirmed_at&&eligibleEmail(cfg,user.email);
}
async function lookup(cfg,access){
  if(!access||access.length>3500)return {status:401};
  try{
    const result=await authRequest(cfg,'/user',{access});
    if(!result.ok)return {status:result.status===401||result.status===403?401:503};
    if(!eligible(cfg,result.data))return {status:403};
    return {status:200,user:{id:result.data.id.toLowerCase(),email:normalize(result.data.email)},plan:await entitlement.get(cfg,access)};
  }catch(_){return {status:503};}
}
async function verify(req){
  const cfg=config();
  if(!cfg)return {status:503};
  return lookup(cfg,cookie(req,ACCESS));
}
function json(res,status,data){res.setHeader('Cache-Control','no-store');return res.status(status).json(data);}
function sameOrigin(req,{strict=false}={}){
  const site=req.headers['sec-fetch-site'];
  if(site&&site!=='same-origin'&&site!=='none')return false;
  const origin=req.headers.origin;
  if(!origin)return !strict||site==='same-origin';
  try{const u=new URL(origin);return u.protocol==='https:'&&u.host===req.headers.host;}catch(_){return false;}
}
async function requireAccount(req,res){
  if(!sameOrigin(req,{strict:true})){json(res,403,{code:'origin',error:'Запрос разрешён только из ЗЕРКАЛА'});return false;}
  const found=await verify(req);
  if(found.status!==200){
    const error=found.status===503?'Регистрация пока не настроена или сервис недоступен':found.status===403?'Тестовый доступ не разрешён':'Войди в свой аккаунт';
    json(res,found.status,{code:'auth',error});return false;
  }
  // A previously open tab must never send another account's local journal with a new session cookie.
  if(req.headers['x-zerkalo-local-account']!==found.user.id){
    json(res,409,{code:'account_changed',error:'Аккаунт изменился. Войди снова.'});return false;
  }
  // Only AI routes use this guard. Account, journal, export, and logout remain available.
  if(!found.plan?.canUseAI){
    const expired=found.plan?.status==='expired';
    json(res,expired?402:503,{code:expired?'trial_expired':'plan_unavailable',error:expired?'Пробный период закончился. Дневник и резервные копии по-прежнему доступны.':'Не удалось проверить доступ к ИИ. Попробуй позже.',plan:found.plan});return false;
  }
  req.zerkaloAccountUser=found.user.id;return true;
}
module.exports={ACCESS,REFRESH,config,normalize,validEmail,eligibleEmail,cookie,clear,setSession,authRequest,eligible,lookup,verify,json,sameOrigin,requireAccount};
