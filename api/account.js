'use strict';
const a=require('../lib/account-auth');
const safeJson=s=>JSON.stringify(s).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const generic='Не удалось выполнить вход. Проверь код или попробуй позже.';
module.exports=async function(req,res){
  res.setHeader('Cache-Control','no-store, private, max-age=0');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method==='GET'&&req.query?.op==='context'){
    // This script is intentionally same-origin only and contains no tokens.
    res.setHeader('Content-Type','application/javascript; charset=utf-8');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    if(!a.sameOrigin(req))return res.status(403).send('window.ZerkaloAccountContext=null;');
    const found=await a.verify(req);
    return res.status(200).send('window.ZerkaloAccountContext='+safeJson(found.user?{...found.user,plan:found.plan}:null)+';');
  }
  if(!a.sameOrigin(req,{strict:req.method==='POST'}))return a.json(res,403,{error:'Запрос разрешён только из ЗЕРКАЛА'});
  const cfg=a.config();
  if(!cfg)return a.json(res,503,{code:'not_configured',error:'Регистрация ещё не подключена.'});
  if(req.method==='GET'){
    const found=await a.verify(req);
    return found.user?a.json(res,200,{user:found.user,plan:found.plan,mode:cfg.publicRegistration?'public':'test'}):a.json(res,found.status,{code:'auth',error:found.status===503?'Сервис входа временно недоступен':'Войди в свой аккаунт'});
  }
  if(req.method!=='POST')return a.json(res,405,{error:'Метод не поддерживается'});
  const {action,email:rawEmail,token}=req.body||{}, email=a.normalize(rawEmail);
  try{
    if(action==='send'){
      if(!a.validEmail(email))return a.json(res,400,{error:'Введи правильный адрес электронной почты.'});
      // Stay invitation-only unless public registration is deliberately enabled.
      if(!a.eligibleEmail(cfg,email))return a.json(res,403,{error:'Регистрация пока доступна только приглашённым тестировщикам.'});
      const result=await a.authRequest(cfg,'/otp',{method:'POST',body:{email,create_user:true}});
      if(!result.ok)return a.json(res,result.status===429?429:503,{error:result.status===429?'Подожди перед повторным запросом кода.':'Не удалось отправить код. Попробуй позже.'});
      return a.json(res,200,{ok:true});
    }
    if(action==='verify'){
      if(!a.validEmail(email)||!a.eligibleEmail(cfg,email)||typeof token!=='string'||!/^\d{6,8}$/.test(token))return a.json(res,400,{error:'Проверь адрес и код.'});
      const result=await a.authRequest(cfg,'/verify',{method:'POST',body:{email,token,type:'email'}});
      if(!result.ok)return a.json(res,result.status===429?429:401,{error:generic});
      // Confirm the issued token with the Auth service before using any account identity.
      const found=await a.lookup(cfg,result.data.access_token);
      if(found.status!==200||found.user.email!==email)return a.json(res,found.status===200?403:found.status,{error:generic});
      a.setSession(res,result.data);
      return a.json(res,200,{user:found.user,plan:found.plan,mode:cfg.publicRegistration?'public':'test'});
    }
    if(action==='refresh'){
      const current=await a.verify(req);
      if(current.user)return a.json(res,200,{user:current.user,plan:current.plan,mode:cfg.publicRegistration?'public':'test'});
      if(current.status!==401)return a.json(res,current.status,{error:generic});
      const refresh=a.cookie(req,a.REFRESH);
      if(!refresh||refresh.length>512)return a.json(res,401,{error:'Войди в свой аккаунт'});
      const result=await a.authRequest(cfg,'/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:refresh}});
      if(!result.ok)return a.json(res,[400,401,403].includes(result.status)?401:503,{error:generic});
      const found=await a.lookup(cfg,result.data.access_token);
      if(!found.user)return a.json(res,found.status,{error:generic});
      a.setSession(res,result.data);
      return a.json(res,200,{user:found.user,plan:found.plan,mode:cfg.publicRegistration?'public':'test'});
    }
    if(action==='logout'){
      // Revoke this session through Supabase before clearing cookies.
      let access=a.cookie(req,a.ACCESS);
      if(!access){
        const refresh=a.cookie(req,a.REFRESH);
        if(refresh){const rotated=await a.authRequest(cfg,'/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:refresh}});if(rotated.ok)access=rotated.data.access_token;else if(![400,401,403].includes(rotated.status))return a.json(res,503,{error:'Не удалось выйти. Попробуй снова.'});}
      }
      if(access){
        const revoked=await a.authRequest(cfg,'/logout?scope=local',{method:'POST',access});
        if(!revoked.ok&&revoked.status!==401)return a.json(res,503,{error:'Не удалось выйти. Попробуй снова.'});
      }
      a.clear(res);
      return a.json(res,200,{ok:true});
    }
    return a.json(res,400,{error:'Неизвестное действие'});
  }catch(_){return a.json(res,503,{error:'Сервис входа временно недоступен'});}
};
