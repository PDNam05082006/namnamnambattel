(function(VB){
  let connection;
  function database(){
    if(!connection)connection=new Promise((resolve,reject)=>{
      const request=indexedDB.open('NamBattleWords',1);
      request.onupgradeneeded=()=>{
        const store=request.result.createObjectStore('words',{keyPath:'id',autoIncrement:true});
        store.createIndex('pair','pair',{unique:true});
      };
      request.onsuccess=()=>{
        const db=request.result;
        db.onversionchange=()=>{db.close();connection=null;};
        resolve(db);
      };
      request.onerror=request.onblocked=()=>reject(new Error('Không thể mở kho từ.'));
    }).catch(err=>{connection=null;throw err;});
    return connection;
  }
  async function transaction(mode,action){
    const db=await database();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('words',mode);
      tx.oncomplete=()=>resolve(result?.result);
      tx.onabort=()=>reject(tx.error);
      const result=action(tx.objectStore('words'));
    });
  }
  VB.bankList=()=>transaction('readonly',store=>store.getAll());
  VB.bankCount=()=>transaction('readonly',store=>store.count());
  VB.bankRemove=ids=>transaction('readwrite',store=>{for(const id of ids)store.delete(id);});

  const clean=v=>typeof v==='string'?v.trim().normalize('NFC'):'';
  const pair=w=>JSON.stringify([VB.normalizeViStrict(w.en),VB.normalizeViStrict(w.vi)]);
  function sourceName(meta,w){
    if(meta?.bank||w.fromBank)return '';
    if(meta?.fileName)return [meta.fileName,meta.sheetName].filter(Boolean).join(' · ');
    try{
      const source=JSON.parse(w.deck);
      if(Array.isArray(source))return source.filter(Boolean).join(' · ');
    }catch{}
    return 'Trong phòng';
  }

  VB.saveBank=async function(words,meta,learned=true){
    const rows=new Map();
    for(const w of words){
      if(!clean(w?.en)||!clean(w.vi))continue;
      const key=pair(w);
      const row=rows.get(key)||{pair:key,en:clean(w.en),vi:clean(w.vi),sources:[],
        origin:VB.personalKey(w),accepted:[]};
      const name=sourceName(meta,w);
      if(name&&!row.sources.includes(name))row.sources.push(name);
      for(const prop of ['note','example','phonetic','partOfSpeech']){
        if(clean(w[prop]))row[prop]=clean(w[prop]);
      }
      // Never promote private translations from a solo match to shared answers.
      const extra=w.bankAccepted??w.edited??w.acceptedMeanings??w.viAccepted??[];
      row.accepted=VB.meanings(row.accepted,extra);
      rows.set(key,row);
    }
    if(!rows.size)return 0;
    const now=Date.now();
    let added=0;
    await transaction('readwrite',store=>{
      for(const row of rows.values()){
        const request=store.index('pair').get(row.pair);
        request.onsuccess=()=>{
          const old=request.result;
          if(!old)added++;
          store.put({...old,...row,origin:old?.origin||row.origin,
            sources:[...new Set([...(old?.sources||[]),...row.sources])],
            accepted:VB.meanings(old?.accepted||[],row.accepted),
            saved:old?.saved||now,studied:learned?now:old?.studied||0});
        };
      }
    });
    return added;
  };

  let restoring;
  VB.restoreLearned=()=>{
    if(!restoring)restoring=(async()=>{
      if(VB.readData('bankBackfill',false))return;
      // Older games retained only the review subset and progress IDs, not every Excel row.
      const reviews=VB.readData('reviews',[]);
      for(const e of reviews.slice().reverse()){
        if(e.words?.length&&!e.fileMeta?.bank){
          const rows=e.words.map(w=>({...w,bankAccepted:w.bankAccepted??w.edited??[]}));
          await VB.saveBank(rows,e.fileMeta);
        }
      }
      const previous=await VB.previousLibraryWords();
      for(const entry of previous)await VB.saveBank(entry.words,{fileName:entry.name});
      VB.writeData('bankBackfill',true);
    })();
    return restoring;
  };

  VB.bankWord=row=>({
    id:'bank_'+row.id,en:row.en,vi:row.vi,example:row.example,note:row.note,
    phonetic:row.phonetic,partOfSpeech:row.partOfSpeech,acceptedMeanings:row.accepted,
    viAccepted:VB.meanings(VB.buildViAccepted(row.vi),row.accepted),
    origin:row.origin,fromBank:true
  });

  VB.useWordBank=function(room,role){
    const cursor=React.useRef(0);
    const [failed,setFailed]=React.useState(false);
    const player=room?.players?.[role==='guest'?'guest':'host'];
    const count=player?.currentIndex||0;
    React.useEffect(()=>{
      if(!room||!['playing','finished'].includes(room.status)||!count){
        cursor.current=0;
        setFailed(false);
        return;
      }
      if(count<=cursor.current)return;
      // Castle targets can be answered in any order. Solo results are already reordered.
      const order=(room.status==='playing'||!room.isSolo)&&player.castle?.order;
      const batch=order?order.slice(cursor.current,count).map(i=>room.words[i]):room.words.slice(cursor.current,count);
      cursor.current=count;
      VB.saveBank(batch,room.fileMeta).catch(()=>setFailed(true));
    },[room?.status,room?.matchSeq,count,role]);
    return failed;
  };
})(window.VB);
