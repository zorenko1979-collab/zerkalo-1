// Dated conversation archive. Independent from diary and the short chat context.
(() => {
  'use strict';
  const DB = 'zerkalo_conversations_v1', STORE = 'turns';
  const FALLBACK = 'zerkalo_conversations_fallback_v1', DB_USED = 'zerkalo_conversations_db_used_v1';
  const CURRENT = 'zerkalo1_chat', LEGACY = 'zerkalo_chat_archive_';
  let connection;
  function open() {
    if (!connection) connection = new Promise((resolve,reject) => {
      if (!window.indexedDB) return reject(new Error('IndexedDB unavailable'));
      const req = indexedDB.open(window.ZerkaloStorage.dbName(DB),1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE))
          req.result.createObjectStore(STORE,{keyPath:'id'});
      };
      req.onsuccess = () => {
        const db=req.result;
        db.onversionchange=()=>{db.close();connection=null;};
        resolve(db);
      };
      req.onerror = () => reject(req.error || new Error('Archive unavailable'));
      req.onblocked = () => reject(new Error('Archive blocked'));
    }).catch(error=>{connection=null;throw error;});
    return connection;
  }
  async function operation(mode, action) {
    const db = await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(STORE,mode);
      let result;
      const req=action(tx.objectStore(STORE));
      req.onsuccess=()=>{result=req.result;};
      tx.oncomplete=()=>resolve(result);
      tx.onabort=()=>reject(tx.error || new Error('Archive transaction aborted'));
      tx.onerror=()=>reject(tx.error || new Error('Archive transaction failed'));
    });
  }
  const valid = x => x && typeof x.id==='string' && Number.isSafeInteger(x.t) &&
    x.t>0 && x.t<=Date.now() && typeof x.user==='string' && x.user.trim();
  function fallback() {
    const value=JSON.parse(window.ZerkaloStorage.getItem(FALLBACK)||'[]');
    if(!Array.isArray(value)) throw new Error('Повреждён локальный архив общения');
    return value;
  }
  async function save(turn) {
    if(!valid(turn)) throw new Error('Некорректное сообщение');
    try {
      await operation('readwrite',store=>store.put(turn));
      try{window.ZerkaloStorage.setItem(DB_USED,'1');}catch(_){}
    } catch(_) {
      // Private/older browsers may not support IndexedDB. Never silently discard.
      const turns=fallback();
      const i=turns.findIndex(x=>x.id===turn.id);
      if(i>=0) turns[i]=turn; else turns.push(turn);
      window.ZerkaloStorage.setItem(FALLBACK,JSON.stringify(turns));
    }
  }
  function legacyKeys() {
    const keys=[];
    for(let i=0;i<window.ZerkaloStorage.length;i++){
      const key=window.ZerkaloStorage.key(i);
      if(key && key.startsWith(LEGACY)) keys.push(key);
    }
    return keys;
  }
  async function read() {
    let dated=[];
    try {dated=await operation('readonly',store=>store.getAll())||[];}
    catch(error) {
      if(window.ZerkaloStorage.getItem(DB_USED)==='1')
        throw new Error('Архив общения недоступен. Попробуй открыть ЗЕРКАЛО снова.');
    }
    const turns=new Map([...dated,...fallback()].filter(valid).map(x=>[x.id,x]));
    let undated=0;
    // Also recover recent or old archived turns if an archive write was interrupted.
    // Previous versions saved no message dates. Do not infer them from archive time.
    for(const key of [CURRENT,...legacyKeys()]){
      const raw=window.ZerkaloStorage.getItem(key);
      if(!raw)continue;
      const items=JSON.parse(raw);
      if(!Array.isArray(items))throw new Error('Не удалось прочитать историю общения');
      for(const item of items){
        if(item?.role!=='user'||typeof item.content!=='string'||!item.content.trim())continue;
        if(typeof item.id==='string'&&Number.isSafeInteger(item.t)&&item.t>0&&item.t<=Date.now()){
          if(!turns.has(item.id))
            turns.set(item.id,{id:item.id,t:item.t,user:item.content,analysis:Boolean(item.analysis)});
        }else undated++;
      }
    }
    return {turns:[...turns.values()].sort((a,b)=>a.t-b.t),undated};
  }
  async function clear() {
    try{await operation('readwrite',store=>store.clear());}
    catch(error){if(window.ZerkaloStorage.getItem(DB_USED)==='1')throw error;}
    window.ZerkaloStorage.removeItem(FALLBACK);
    window.ZerkaloStorage.removeItem(DB_USED);
    for(const key of legacyKeys())window.ZerkaloStorage.removeItem(key);
    window.ZerkaloStorage.removeItem(CURRENT);
  }
  window.ZerkaloConversationArchive=Object.freeze({save,read,clear});
})();
