(() => {
  'use strict';
  const $=id=>document.getElementById(id), status=$('status');
  let currentEmail='', busy=false, cooldown=0;
  function setStatus(message){status.textContent=message;}
  function enter({changed=false}={}){
    if(changed){try{localStorage.setItem('zk_account_generation',Date.now()+':'+crypto.randomUUID());}catch(_){}}
    location.replace('/');
  }
  async function act(action,body={}){
    const response=await fetch('/api/account',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...body})});
    const data=await response.json().catch(()=>({}));
    return {response,data};
  }
  function lock(on){busy=on;$('sendCode').disabled=on;$('verifyCode').disabled=on;$('changeEmail').disabled=on;$('resend').disabled=on||Date.now()<cooldown;}
  function resetCooldown(){
    cooldown=Date.now()+60000;$('resend').disabled=true;
    setTimeout(()=>{if(!busy&&Date.now()>=cooldown)$('resend').disabled=false;},60000);
  }
  async function send(email){
    lock(true);setStatus('Отправляю код…');
    try{
      const {response,data}=await act('send',{email});
      if(!response.ok){setStatus(data.error||'Не удалось отправить код. Попробуй позже.');return;}
      currentEmail=email;$('sendForm').hidden=true;$('verifyForm').hidden=false;$('otp').value='';resetCooldown();
      setStatus('Код отправлен. Проверь почту и папку «Спам».');$('otp').focus();
    }catch(_){setStatus('Нет связи с сервером. Попробуй позже.');}
    finally{lock(false);}
  }
  $('sendForm').addEventListener('submit',e=>{e.preventDefault();if(!busy)send($('email').value.trim());});
  $('resend').addEventListener('click',()=>{if(!busy&&Date.now()>=cooldown)send(currentEmail);});
  $('changeEmail').addEventListener('click',()=>{$('verifyForm').hidden=true;$('sendForm').hidden=false;setStatus('');$('email').focus();});
  $('verifyForm').addEventListener('submit',async e=>{
    e.preventDefault();if(busy)return;
    lock(true);setStatus('Проверяю код…');
    try{
      const {response,data}=await act('verify',{email:currentEmail,token:$('otp').value.trim()});
      if(response.ok&&data.user){$('otp').value='';enter({changed:true});return;}
      setStatus(data.error||'Не удалось выполнить вход. Проверь код или попробуй позже.');
    }catch(_){setStatus('Нет связи с сервером. Попробуй позже.');}
    finally{lock(false);}
  });
  async function bootstrap(){
    try{
      let response=await fetch('/api/account',{credentials:'same-origin',cache:'no-store'});
      let data=await response.json().catch(()=>({}));
      if(response.status===401){
        const work=async()=>{const r=await act('refresh');response=r.response;data=r.data;};
        if(navigator.locks)await navigator.locks.request('zk-auth-refresh',work);else await work();
      }
      if(response.ok&&data.user){enter();return;}
      if(response.status===503){setStatus(data.error||'Сервис входа временно недоступен');return;}
      setStatus('');$('sendCode').disabled=false;
    }catch(_){setStatus('Нет связи с сервером. Попробуй позже.');}
  }
  bootstrap();
})();
