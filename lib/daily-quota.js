'use strict';
const auth=require('./account-auth');
const caps=Object.freeze({chat:30,patterns:3,photo:3,voice:600});
const messages=Object.freeze({
  chat:'На сегодня лимит сообщений исчерпан. Дневник остаётся доступным.',
  patterns:'На сегодня лимит анализа закономерностей исчерпан.',
  photo:'На сегодня лимит анализа фото исчерпан.',
  voice:'На сегодня лимит качественного голоса исчерпан.'
});
const unavailable=()=>({ok:false,status:503,body:{code:'quota_unavailable',error:'Не удалось проверить дневной лимит. Попробуй позже.'}});
async function reserve(req,kind,units=1){
  const cfg=auth.config(), access=auth.cookie(req,auth.ACCESS);
  if(!req.zerkaloAccountUser||!cfg||!access||!Object.hasOwn(caps,kind)||!Number.isInteger(units)||units<1)return unavailable();
  if(units>caps[kind])return {ok:false,status:429,body:{code:'daily_limit',scope:kind,error:messages[kind]}};
  try{
    const r=await fetch(cfg.url+'/rest/v1/rpc/zerkalo_reserve_daily',{
      method:'POST',headers:{apikey:cfg.key,Authorization:'Bearer '+access,'Content-Type':'application/json'},
      body:JSON.stringify({p_kind:kind,p_units:units}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)
    });
    if(!r.ok)return unavailable();
    const rows=await r.json(), q=Array.isArray(rows)&&rows.length===1?rows[0]:null;
    if(!q||typeof q.allowed!=='boolean'||q.max_units!==caps[kind]||!Number.isInteger(q.remaining)||q.remaining<0||q.remaining>q.max_units||!Number.isFinite(Date.parse(q.reset_at)))return unavailable();
    const details={remaining:q.remaining,limit:q.max_units,resetAt:q.reset_at};
    return q.allowed?{ok:true,...details}:{ok:false,status:429,body:{code:'daily_limit',scope:kind,error:messages[kind],...details}};
  }catch(_){return unavailable();}
}
async function admit(req,res,kind){
  const q=await reserve(req,kind);
  if(!q.ok){auth.json(res,q.status,q.body);return false;}
  res.setHeader('X-Zerkalo-Quota-Remaining',String(q.remaining));
  return true;
}
module.exports={reserve,admit,caps};
