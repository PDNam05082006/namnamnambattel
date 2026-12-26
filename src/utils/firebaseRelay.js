(function(VB){
  // Public web app identifiers. Access is enforced by database.rules.json.
  VB.firebaseConfig = {
    apiKey:'AIzaSyALdJm-CRcN6DgFGoMRJ1mWx6ugMxvmI5c',
    authDomain:'nambattle-bbe2e.firebaseapp.com',
    databaseURL:'https://nambattle-bbe2e-default-rtdb.asia-southeast1.firebasedatabase.app',
    projectId:'nambattle-bbe2e',
    messagingSenderId:'399712074753',
    appId:'1:399712074753:web:bab7551ae87d9ddf705400'
  };
  let backend;
  async function connect(config){
    const base='https://www.gstatic.com/firebasejs/12.6.0/firebase-';
    const [app,auth,db]=await Promise.all(['app','auth','database'].map(name=>import(base+name+'.js')));
    const client=app.initializeApp(config,'NamBattle');
    const session=auth.initializeAuth(client,{persistence:auth.inMemoryPersistence});
    const {user}=await auth.signInAnonymously(session);
    return {db,store:db.getDatabase(client),uid:user.uid};
  }

  VB.firebaseRelay=function(config,code,role,receive,status){
    const host=role==='host';
    let stopped=false, ready=false, cleanup, post, timer;
    const subscriptions=[];
    const report=ok=>{if(!stopped)status(ok);};
    async function start(){
      backend ||= connect(config).catch(err=>{backend=null;throw err;});
      const {db,store,uid}=await backend;
      if(stopped)return;
      const room=db.ref(store,'matches/'+code);
      const seat=host?room:db.child(room,'guest');
      const slot=db.child(seat,host?'host':'uid');
      const inbox=db.child(room,host?'guest/toHost':'guest/toGuest');
      const outbox=db.child(room,host?'guest/toGuest':'guest/toHost');
      const leave=db.onDisconnect(seat);
      async function claim(){
        if(stopped)return;
        try{
          await db.set(slot,uid);
        }catch(e){
          if(!host&&!stopped&&e.code==='PERMISSION_DENIED'){
            timer=setTimeout(claim,2000);
            return;
          }
          report(false);
          return;
        }
        cleanup=()=>db.remove(seat).then(()=>leave.cancel()).catch(()=>{});
        if(stopped){cleanup();return;}
        try{
          await leave.remove();
          if(stopped)return;
          subscriptions.push(db.onChildAdded(inbox,snapshot=>{
            if(stopped)return;
            try{
              const message=JSON.parse(snapshot.val());
              if(message.roomId===code&&message.senderRole===(host?'guest':'host'))receive(message);
            }catch(_){}
            db.remove(snapshot.ref).catch(()=>{});
          },()=>report(false)));
          post=message=>db.push(outbox,JSON.stringify(message)).catch(()=>report(false));
          ready=true;
          report(true);
        }catch(_){report(false);}
      }
      await claim();
    }
    start().catch(()=>report(false));
    return {
      send(message){
        if(ready&&!stopped&&!message.type.startsWith('HEARTBEAT_'))post(message);
      },
      destroy(){
        stopped=true;
        clearTimeout(timer);
        subscriptions.forEach(unsubscribe=>unsubscribe());
        cleanup?.();
      }
    };
  };
})(window.VB);
