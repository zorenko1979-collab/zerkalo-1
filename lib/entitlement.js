'use strict';
// All timestamps come from the database. No device time or client-controlled metadata.
const unavailable=()=>({status:'unavailable',canUseAI:false,remainingSeconds:0});
function interpret(row){
  if(!row||typeof row!=='object')return unavailable();
  const start=Date.parse(row.trial_started_at), trialEnd=Date.parse(row.trial_ends_at), now=Date.parse(row.server_now);
  const paidEnd=row.subscription_until===null?null:Date.parse(row.subscription_until);
  if(![start,trialEnd,now].every(Number.isFinite)||trialEnd-start!==120*3600*1000||start>now||(paidEnd!==null&&!Number.isFinite(paidEnd)))return unavailable();
  // Free launch: retain the original entitlement row and timestamps for future plans.
  // All verified accounts may use AI subject to the server-side daily quota.
  return {status:'free',canUseAI:true,accessEndsAt:null,remainingSeconds:null};
}
async function get(cfg,access){
  try{
    const response=await fetch(cfg.url+'/rest/v1/rpc/zerkalo_access_status',{
      method:'POST',headers:{apikey:cfg.key,Authorization:'Bearer '+access,'Content-Type':'application/json'},
      body:'{}',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)
    });
    if(!response.ok)return unavailable();
    const rows=await response.json();
    return Array.isArray(rows)&&rows.length===1?interpret(rows[0]):unavailable();
  }catch(_){return unavailable();}
}
module.exports={get,interpret,unavailable};
