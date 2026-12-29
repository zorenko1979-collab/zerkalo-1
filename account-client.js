// Loaded before the journal. Identity is obtained only from the server's verified session.
(() => {
  'use strict';
  const ctx=window.ZerkaloAccountContext;
  const valid=ctx&&typeof ctx.id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(ctx.id);
  const generationKey='zk_account_generation';
  const prefix=valid?'zk_account:'+ctx.id+':':null;
  let blocked=!valid, pending=null;
  function ensure(){if(blocked||!prefix)throw new Error('Account not active');}
  function physicalKey(key){ensure();return prefix+String(key);}
  function keys(){
    ensure();const out=[];
    for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith(prefix))out.push(k.slice(prefix.length));}
    return out;
  }
  window.ZerkaloStorage=Object.freeze({
    getItem:key=>localStorage.getItem(physicalKey(key)),setItem:(key,value)=>localStorage.setItem(physicalKey(key),String(value)),
    removeItem:key=>localStorage.removeItem(physicalKey(key)),key:i=>keys()[i]??null,get length(){return keys().length;},physicalKey,
    dbName:name=>physicalKey(name)
  });
  const leave=()=>{
    blocked=true;delete document.documentElement.dataset.accountReady;
    location.replace('/signin.html');
  };
  function markChange(){try{localStorage.setItem(generationKey,Date.now()+':'+crypto.randomUUID());}catch(_){}}
  if(!valid){leave();return;}
  document.documentElement.dataset.accountReady='true';
  window.addEventListener('storage',event=>{if(event.key===generationKey||event.key===null)leave();});
  // BFCache must not display the previous person's journal following logout.
  window.addEventListener('pagehide',()=>{delete document.documentElement.dataset.accountReady;});
  window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();else if(!blocked)document.documentElement.dataset.accountReady='true';});
  function accountAction(action){
    return fetch('/api/account',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action})});
  }
  const fetchSession=()=>fetch('/api/account',{credentials:'same-origin',cache:'no-store'});
  async function refresh(){
    if(!pending)pending=(async()=>{
      const work=async()=>{
        if(blocked)return false;
        let r=await fetchSession();
        if(r.status===401)r=await accountAction('refresh');
        if(r.status===401||r.status===403){leave();return false;}
        if(!r.ok)return false;
        const result=await r.json();
        if(result.user?.id!==ctx.id){leave();return false;}
        return true;
      };
      try{return navigator.locks?await navigator.locks.request('zk-auth-refresh',work):await work();}
      finally{pending=null;}
    })();
    return pending;
  }
  async function request(url,opts={}){
    ensure();
    const target=new URL(url,location.href);
    if(target.origin!==location.origin||!target.pathname.startsWith('/api/'))throw new Error('Account request must be same-origin');
    const call=()=>{
      ensure();
      const headers=new Headers(opts.headers||{});
      headers.set('X-Zerkalo-Local-Account',ctx.id);
      headers.delete('X-Zerkalo-Access-Code');
      return fetch(target.href,{...opts,headers,credentials:'same-origin',cache:'no-store'});
    };
    let response=await call();
    if(response.status===401&&await refresh())response=await call();
    if(response.status===409){
      const body=await response.clone().json().catch(()=>({}));
      if(body.code==='account_changed')leave();
    }
    if(response.status===401)leave();
    return response;
  }
  let loggingOut=false;
  async function logout(){
    if(loggingOut)return;
    loggingOut=true;
    const button=document.getElementById('accountLogout'), note=document.getElementById('accountStatus');
    if(button)button.disabled=true;
    try{
      const r=await accountAction('logout');
      if(!r.ok)throw new Error('logout');
      markChange();leave();
    }catch(_){if(note)note.textContent='Не удалось выйти. Попробуй снова.';}
    finally{loggingOut=false;if(button)button.disabled=false;}
  }
  window.ZerkaloAccount=Object.freeze({id:ctx.id,request,refresh,logout});
  // Revalidate when brought back from the background; do not destroy records on network failure.
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refresh().catch(()=>{});});
  document.addEventListener('DOMContentLoaded',()=>{
    const email=document.getElementById('accountEmail');
    if(email)email.textContent=ctx.email;
    document.getElementById('accountLogout')?.addEventListener('click',logout);
  });
})();
