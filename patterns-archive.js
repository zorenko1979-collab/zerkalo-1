// Completed pattern analyses, stored locally and separately for each verified account.
(() => {
  'use strict';
  const DB='zerkalo_pattern_analyses_v1', STORE='analyses';
  let connection=null, name=null;
  function open(){
    const current=window.ZerkaloStorage.dbName(DB);
    if(connection&&name!==current){connection.then(db=>db.close()).catch(()=>{});connection=null;}
    if(!connection){
      name=current;
      connection=new Promise((resolve,reject)=>{
        if(!window.indexedDB){reject(new Error('Local archive unavailable'));return;}
        const req=indexedDB.open(current,1);
        req.onupgradeneeded=()=>{
          if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE,{keyPath:'id'});
        };
        req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();connection=null;};resolve(db);};
        req.onerror=()=>reject(req.error||new Error('Local archive unavailable'));
        req.onblocked=()=>reject(new Error('Local archive blocked'));
      }).catch(error=>{connection=null;throw error;});
    }
    return connection;
  }
  async function operation(mode,action){
    const account=window.ZerkaloStorage.dbName(DB);
    const db=await open();
    if(window.ZerkaloStorage.dbName(DB)!==account)throw new Error('Account changed');
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(STORE,mode);
      let value;
      tx.oncomplete=()=>{
        try{if(window.ZerkaloStorage.dbName(DB)!==account)throw new Error('Account changed');resolve(value);}
        catch(error){reject(error);}
      };
      tx.onabort=tx.onerror=()=>reject(tx.error||new Error('Archive transaction failed'));
      try{action(tx.objectStore(STORE),next=>{value=next;});}
      catch(error){try{tx.abort();}catch(_){}reject(error);}
    });
  }
  const valid=r=>r&&typeof r.id==='string'&&Number.isFinite(r.analysedAt)&&Array.isArray(r.periods)&&r.periods.length>0&&Array.isArray(r.notes)&&Array.isArray(r.data?.patterns);
  async function list(){
    const rows=await operation('readonly',(store,set)=>{const req=store.getAll();req.onsuccess=()=>set(req.result);});
    if(!Array.isArray(rows)||!rows.every(valid))throw new Error('Invalid local archive');
    return rows.sort((a,b)=>b.analysedAt-a.analysedAt||b.id.localeCompare(a.id));
  }
  function save(record){
    if(!valid(record))return Promise.reject(new Error('Invalid analysis'));
    return operation('readwrite',(store,set)=>{const req=store.add(record);req.onsuccess=()=>set(record);});
  }
  function markRead(id){
    return operation('readwrite',(store,set)=>{
      const req=store.get(id);
      req.onsuccess=()=>{
        if(!req.result){set(null);return;}
        const record={...req.result,readAt:req.result.readAt||Date.now()};
        const write=store.put(record);write.onsuccess=()=>set(record);
      };
    });
  }
  function remove(id){
    return operation('readwrite',store=>store.delete(id));
  }
  function clear(){
    return operation('readwrite',store=>store.clear());
  }
  window.ZerkaloPatternsArchive=Object.freeze({list,save,markRead,remove,clear});
})();
