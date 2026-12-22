(function(VB){
  const {useState,useEffect,useRef}=React, h=VB.h;
  const library=[
    ['call-of-silence','Call of Silence','Violin cover'],
    ['morning-dew','Morning Dew','Piano nhẹ nhàng'],
    ['mint-cafe','Mint Café','Lo-fi']
  ].map(([id,title,style])=>({id,title,style,url:'./src/audio/'+id+'.mp3'}));
  const time=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  const icon=(name,size=20)=>h(VB.Icon,{name,size});
  const localTrack=file=>({
    id:JSON.stringify([file.name,file.size,file.lastModified]),
    title:file.name.replace(/\.[^.]+$/,'')||file.name,style:'Trên thiết bị',file
  });

  // Keep audio files separate from the small settings in localStorage.
  function musicStore(action){
    return new Promise((resolve,reject)=>{
      const request=indexedDB.open('NamBattleMusic',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('tracks',{keyPath:'id'});
      request.onerror=request.onblocked=()=>reject();
      request.onsuccess=()=>{
        const db=request.result;
        const tx=db.transaction('tracks','readwrite');
        const result=action(tx.objectStore('tracks'));
        tx.oncomplete=()=>resolve(result?.result);
        tx.onabort=()=>reject(tx.error);
        db.close();
      };
    });
  }

  let quiet=false,applyVolume;
  VB.duckMusic=value=>{quiet=value;applyVolume?.();};

  VB.MusicButton=React.memo(function MusicButton(){
    const [prefs]=useState(VB.loadSavedPrefs);
    const [tracks,setTracks]=useState(library);
    // Keep display names separate so renaming never reloads the audio source.
    const [titles,setTitles]=useState(()=>VB.readData('musicTitles',{}));
    const [editing,setEditing]=useState(null);
    const titleOf=song=>titles[song.id]||song.title;
    const [id,setId]=useState(prefs.musicTrack||library[0].id);
    const [ready,setReady]=useState(false);
    const [playing,setPlaying]=useState(false);
    const [volume,setVolume]=useState(prefs.musicVolume??16);
    const [shuffle,setShuffle]=useState(!!prefs.musicShuffle);
    const [repeat,setRepeat]=useState(!!prefs.musicRepeat);
    const [duration,setDuration]=useState(0),[position,setPosition]=useState(0);
    const [notice,setNotice]=useState(''),[failed,setFailed]=useState(false);
    const audio=useRef(null),dialog=useRef(null),picker=useRef(null);
    const source=useRef(null),dragging=useRef(false);
    const [buffering,setBuffering]=useState(false);
    const gain=useRef(null),lockedVolume=useRef(false);
    const wanted=useRef(!!prefs.music),history=useRef([]);
    const index=Math.max(0,tracks.findIndex(t=>t.id===id));
    const current=tracks[index];

    useEffect(()=>{
      let alive=true;
      musicStore(store=>store.getAll()).then(rows=>{
        if(!alive)return;
        const all=library.concat(rows.sort((a,b)=>a.added-b.added));
        setTracks(all);
        if(!all.some(t=>t.id===id))setId(library[0].id);
      }).catch(()=>{
        if(alive)setNotice('Không mở được kho nhạc cá nhân. Bạn vẫn có thể thêm nhạc cho lần mở này.');
      }).finally(()=>{if(alive)setReady(true);});
      return ()=>{alive=false;};
    },[]);

    useEffect(()=>{
      applyVolume=()=>{
        const p=audio.current;
        if(!p)return;
        const level=volume/100*(quiet ? .22 : 1);
        p.muted=level===0;
        if(gain.current)gain.current.gain.value=level;
        else {
          try{
            p.volume=level;
            if(Math.abs(p.volume-level)>.001)lockedVolume.current=true;
          }catch(_){lockedVolume.current=true;}
        }
      };
      applyVolume();
      return ()=>{applyVolume=null;};
    },[volume]);

    function intend(value){
      wanted.current=value;
      VB.savePrefs({music:value});
    }
    function fail(){
      intend(false);setFailed(true);setPlaying(false);
    }
    function play(){
      const p=audio.current;
      if(!p?.src||document.hidden||source.current?.pending!=null)return;
      // Some mobile browsers lock the media element volume to the system level.
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!gain.current&&Context&&lockedVolume.current){
        try{
          const context=new Context();
          const node=context.createGain();
          node.connect(context.destination);
          context.createMediaElementSource(p).connect(node);
          gain.current=node;
          applyVolume?.();
        }catch(_){ /* Keep native playback available. */ }
      }
      gain.current?.context.resume().catch(()=>{});
      const src=p.src;
      p.play().catch(error=>{
        if(p.src!==src||error.name==='AbortError'||error.name==='NotAllowedError')return;
        fail();
      });
    }
    useEffect(()=>{
      if(!ready)return;
      const p=audio.current;
      const media={blob:current.file?URL.createObjectURL(current.file):null,pending:null};
      source.current=media;
      dragging.current=false;
      setPosition(0);setDuration(0);setFailed(false);setBuffering(false);
      p.src=media.blob||current.url;
      if(wanted.current)play();
      return ()=>{
        media.controller?.abort();
        source.current=null;
        p.pause();p.removeAttribute('src');p.load();
        if(media.blob)URL.revokeObjectURL(media.blob);
      };
    },[current,ready]);

    async function seek(seconds){
      const p=audio.current,media=source.current;
      if(!media||!duration)return;
      setPosition(seconds);
      if(media.pending!=null){media.pending=seconds;return;}
      for(let i=0;i<p.seekable.length;i++){
        if(seconds>=p.seekable.start(i)&&seconds<=p.seekable.end(i)){
          p.currentTime=seconds;
          return;
        }
      }
      if(media.blob||!seconds){p.currentTime=seconds;return;}
      // Static servers without byte ranges can silently reset currentTime to zero.
      // Fetch only the selected track, and only when native seeking isn't available.
      media.pending=seconds;
      media.controller=new AbortController();
      setBuffering(true);
      try{
        const response=await fetch(current.url,{signal:media.controller.signal});
        if(!response.ok)throw new Error('Audio unavailable');
        const data=await response.blob();
        if(source.current!==media)return;
        media.blob=URL.createObjectURL(data);
        p.src=media.blob;
        p.load();
      }catch{
        if(source.current!==media)return;
        media.pending=null;
        setBuffering(false);setPosition(p.currentTime);
        setNotice('Chưa tải được phần nhạc này. Hãy kiểm tra kết nối rồi thử tua lại.');
      }
    }
    function loaded(e){
      const p=e.currentTarget,media=source.current;
      if(!media?.blob||media.pending==null||p.currentSrc!==media.blob)return;
      p.currentTime=Math.min(media.pending,p.duration);
      media.pending=null;
      setBuffering(false);
      if(wanted.current)play();
    }
    function finishDrag(e){
      if(!dragging.current)return;
      dragging.current=false;
      seek(+e.currentTarget.value);
    }
    useEffect(()=>{
      const p=audio.current;
      function resume(){
        if(wanted.current&&gain.current?.context.state==='suspended')gain.current.context.resume().catch(()=>{});
        if(wanted.current&&p.paused&&!p.ended)play();
      }
      function visibility(){if(document.hidden)p.pause();else resume();}
      document.addEventListener('visibilitychange',visibility);
      document.addEventListener('click',resume);
      document.addEventListener('keydown',resume);
      return ()=>{
        document.removeEventListener('visibilitychange',visibility);
        document.removeEventListener('click',resume);
        document.removeEventListener('keydown',resume);
        gain.current?.context.close().catch(()=>{});
      };
    },[]);

    function choose(song,remember=true){
      if(!song)return;
      if(remember&&song!==current)history.current=[...history.current.slice(-49),current.id];
      intend(true);setFailed(false);setId(song.id);
      VB.savePrefs({musicTrack:song.id});
      if(song===current){
        const p=audio.current;
        if(p.error)p.load();
        else if(source.current?.pending!=null)source.current.pending=0;
        else p.currentTime=0;
        play();
      }
    }
    function move(step){
      if(shuffle){
        if(step<0){
          const previous=history.current.pop();
          const last=tracks.find(t=>t.id===previous);
          if(last)return choose(last,false);
        }
        const others=tracks.filter(t=>t!==current);
        return choose(others[Math.floor(Math.random()*others.length)]);
      }
      choose(tracks[(index+step+tracks.length)%tracks.length]);
    }
    function toggle(){
      const p=audio.current;
      if(p.paused){
        intend(true);setFailed(false);
        if(p.error)p.load();
        play();
      }else{intend(false);p.pause();}
    }
    async function add(event){
      const files=Array.from(event.target.files);
      event.target.value='';
      if(!files.length)return;
      const seen=new Set(tracks.map(t=>t.id)),items=[];
      for(const file of files){
        const song=localTrack(file);
        if(!file.size||seen.has(song.id)||!(/^(audio\/)/.test(file.type)||/\.(mp3|wav|m4a|ogg|aac|flac)$/i.test(file.name)))continue;
        seen.add(song.id);items.push({...song,added:Date.now()+items.length});
      }
      if(!items.length){setNotice('Không có bài mới. Hãy chọn tệp âm thanh chưa có trong danh sách.');return;}
      setNotice(items.length<files.length?'Đã bỏ qua tệp trùng hoặc không phải âm thanh.':'');
      setTracks(old=>old.concat(items));choose(items[0]);
      try{await musicStore(store=>{items.forEach(song=>store.put(song));});}
      catch{setNotice('Không đủ quyền hoặc dung lượng lưu. Nhạc vừa thêm chỉ dùng được trong lần mở này.');}
    }
    function saveTitle(song,name){
      const next={...VB.readData('musicTitles',titles)};
      if(name && name!==song.title)next[song.id]=name;
      else delete next[song.id];
      const saved=VB.writeData('musicTitles',next);
      setTitles(next);
      if(!saved)setNotice('Không lưu được tên bài hát. Thay đổi chỉ có hiệu lực đến khi tải lại trang.');
    }
    function trackRow(song,i){
      if(editing?.id===song.id){
        const name=editing.value.trim();
        return h('form',{className:'music-rename',onSubmit:e=>{
          e.preventDefault();
          if(!name)return;
          saveTitle(song,name);
          setEditing(null);
        }},
          h('input',{type:'text','aria-label':'Tên bản nhạc',placeholder:'Tên bản nhạc',autoFocus:true,
            onFocus:e=>e.target.select(),value:editing.value,
            onChange:e=>setEditing({id:song.id,value:e.target.value})}),
          h('button',{type:'submit',disabled:!name,title:'Lưu tên','aria-label':'Lưu tên'},icon('check')),
          control('close','Hủy đổi tên',()=>setEditing(null)));
      }
      const title=titleOf(song);
      return h(React.Fragment,null,
        h('button',{type:'button',className:'music-song',title,onClick:()=>choose(song),'aria-current':song===current?'true':undefined},
          h('span',null,song===current?icon('music',17):String(i+1).padStart(2,'0')),
          h('span',null,title),song===current&&icon('check',17)),
        control('pencil','Đổi tên '+title,()=>setEditing({id:song.id,value:title})),
        song.file&&control('trash','Bỏ '+title+' khỏi danh sách',()=>remove(song)));
    }
    async function remove(song){
      if(song===current){
        const next=tracks[index+1]||library[0];
        setId(next.id);VB.savePrefs({musicTrack:next.id});
      }
      setTracks(old=>old.filter(t=>t!==song));
      history.current=history.current.filter(key=>key!==song.id);
      setNotice('Đã bỏ bài khỏi danh sách. Tệp gốc trên thiết bị vẫn còn.');
      if(titles[song.id])saveTitle(song,null);
      try{await musicStore(store=>store.delete(song.id));}
      catch{setNotice('Không thể cập nhật danh sách đã lưu trên thiết bị.');}
    }

    function control(name,label,action,pressed,cls=''){
      return h('button',{type:'button',title:label,'aria-label':label,className:cls,
        'aria-pressed':pressed,onClick:action},icon(name,cls==='music-main'?25:20));
    }
    function open(){
      setPosition(source.current?.pending??audio.current.currentTime);
      if(!dialog.current.open)dialog.current.showModal();
    }
    useEffect(()=>{
      VB.openMusic=open;
      return ()=>{delete VB.openMusic;};
    },[]);
    const panel=h('dialog',{ref:dialog,className:'music-panel','aria-label':'Nhạc nền',
      onClose:()=>{dragging.current=false;setEditing(null);},
      onCancel:e=>{if(editing){e.preventDefault();setEditing(null);}},
      onClick:e=>{if(e.target===dialog.current)dialog.current.close();}},
      h('div',{className:'music-inside'},
        h('div',{className:'music-heading'},h('h2',null,icon('music'),'Nhạc nền'),
          control('close','Đóng bảng nhạc',()=>dialog.current.close())),
        h('div',{className:'music-player'},
          h('div',{className:'music-now'},
            h('div',{className:'music-disc'+(playing?' spinning':''),'aria-hidden':true}),
            h('div',null,h('strong',null,titleOf(current)),h('span',null,current.style))),
          h('input',{type:'range','aria-label':'Tua nhạc',min:0,max:duration,step:.1,disabled:!duration,
            value:Math.min(position,duration),'aria-valuetext':time(position)+' / '+time(duration),
            onPointerDown:e=>{
              if(!e.isPrimary||e.button!==0)return;
              dragging.current=true;
              if(e.isTrusted)e.currentTarget.setPointerCapture(e.pointerId);
            },
            onPointerUp:finishDrag,onLostPointerCapture:finishDrag,onBlur:finishDrag,
            onChange:e=>dragging.current?setPosition(+e.target.value):seek(+e.target.value)}),
          h('div',{className:'music-time'},h('span',null,time(position)),buffering&&h('span',{role:'status'},'Đang tải nhạc…'),h('span',null,time(duration))),
          h('div',{className:'music-controls'},
            control('shuffle','Phát ngẫu nhiên',()=>{setShuffle(!shuffle);VB.savePrefs({musicShuffle:!shuffle});},shuffle),
            control('skipBack','Bài trước',()=>move(-1)),
            control(playing?'pause':'play',playing?'Tạm dừng':'Phát nhạc',toggle,undefined,'music-main'),
            control('skipForward','Bài tiếp theo',()=>move(1)),
            control('repeat','Lặp lại một bài',()=>{setRepeat(!repeat);VB.savePrefs({musicRepeat:!repeat});},repeat))),
        h('label',{className:'music-volume'},icon(volume?'volume2':'volumeX'),
          h('input',{type:'range','aria-label':'Âm lượng nhạc',min:0,max:100,value:volume,
            onChange:e=>{setVolume(+e.target.value);VB.savePrefs({musicVolume:+e.target.value});}}),volume+'%'),
        failed&&h('p',{role:'alert'},'Không phát được bài này. Hãy thử bài khác hoặc chọn tệp MP3.'),
        h('h3',null,'Danh sách phát · '+tracks.length),
        h('ol',null,tracks.map((song,i)=>h('li',{key:song.id,className:song===current?'selected':''},trackRow(song,i)))),
        h('input',{ref:picker,type:'file',accept:'audio/*,.mp3,.m4a,.wav',hidden:true,multiple:true,onChange:add}),
        h('button',{className:'music-add',type:'button',disabled:!ready,onClick:()=>picker.current.click()},icon('upload',18),'Thêm nhạc từ thiết bị'),
        h('p',{role:'status'},notice||'Nhạc bạn thêm chỉ lưu trong trình duyệt này.')));
    return h(React.Fragment,null,
      h('audio',{ref:audio,preload:'metadata',loop:repeat,
        onPlaying:()=>setPlaying(true),onPause:()=>setPlaying(false),
        onError:e=>{if(e.currentTarget.error){
          if(source.current)source.current.pending=null;
          setBuffering(false);fail();
        }},
        onLoadedMetadata:loaded,
        onTimeUpdate:e=>{
          if(dialog.current?.open&&!dragging.current&&source.current?.pending==null)setPosition(e.currentTarget.currentTime);
        },
        onDurationChange:e=>{if(Number.isFinite(e.currentTarget.duration))setDuration(e.currentTarget.duration);},
        onEnded:()=>move(1)}),
      h('button',{type:'button',className:'vb-btn-secondary vb-music','aria-haspopup':'dialog',
        title:'Nhạc nền · '+titleOf(current),'aria-label':'Nhạc nền','data-playing':playing,onClick:open},
        icon(playing?'music':'musicOff')),
      ReactDOM.createPortal(panel,document.getElementById('root')));
  });
})(window.VB);
