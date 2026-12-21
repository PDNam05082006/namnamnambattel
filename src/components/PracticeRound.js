(function(VB){
  const h=VB.h;
  VB.Difference = function Difference({grade,input=false}){
    return h('span',{className:'vb-diff'},grade.parts.map(([a,b,state],i)=>
      h('span',{key:i,className:state},input?b:a)));
  };

  function PracticeRound({words,localPlayer:p,settings:s,isSolo,soundEnabled,onProgress,onFinishAll}){
    const index=p.currentIndex, w=words[index];
    const speed=s.mode==='speed_typing', memory=s.mode==='memory_spelling', translation=!speed&&!memory;
    const [text,setText]=React.useState(''), [hints,setHints]=React.useState(0);
    const [preview,setPreview]=React.useState(memory), [pending,setPending]=React.useState(null);
    const [message,setMessage]=React.useState(''), [editing,setEditing]=React.useState(false);
    const locked=React.useRef(false), composing=React.useRef(false), input=React.useRef(null);
    const history=React.useRef({keys:0,keyErrors:0,last:'',error:null});
    const points=speed?10:[20,10,5][hints]??2;
    const reference=translation?w.vi:w.en;
    const [aligned,setAligned]=React.useState(()=>speed ? VB.align(w.en,'',true) : null);
    const live=editing ? null : aligned;
    React.useEffect(()=>{
      if(!memory)return;
      const timer=setTimeout(()=>setPreview(false),2000);
      return ()=>clearTimeout(timer);
    },[]);
    function finish(grade,skip=false,manual=false){
      if(locked.current||composing.current)return;
      locked.current=true;
      const stats=VB.commitAnswer(p,w,grade,{...history.current,points,skip,hints,manual});
      if(soundEnabled&&!skip&&!grade.d)VB.playCorrect();
      if(stats.currentIndex===words.length)onFinishAll(stats);
      else onProgress(stats);
    }
    function change(raw){
      if(locked.current)return;
      if(pending){
        history.current.error={text,answer:pending.answer};
      }
      setText(raw);setPreview(false);setMessage('');setPending(null);
      if(composing.current||!speed)return;
      const log=history.current, next=VB.normalizeViStrict(raw);
      if(log.last===next)return;
      const grade=VB.align(w.en,next,true);
      setAligned(grade);
      let prefix=0, suffix=0;
      while(prefix<Math.min(next.length,log.last.length)&&next[prefix]===log.last[prefix])prefix++;
      while(suffix<Math.min(next.length,log.last.length)-prefix&&next.at(-1-suffix)===log.last.at(-1-suffix))suffix++;
      const added=next.length-prefix-suffix;
      log.keys+=added;
      // Replacing a wrong key by another wrong key is still a failed keystroke.
      let position=0, insertedErrors=0;
      for(const [,ch,state] of grade.parts){
        if(!ch||ch==='_')continue;
        if(position>=prefix&&position<prefix+added&&state==='bad')insertedErrors++;
        position++;
      }
      log.keyErrors+=Math.min(added,Math.max(insertedErrors,grade.d-(log.distance||0)));
      log.distance=grade.d;
      log.last=next;
      if(grade.d)log.error={text:raw,answer:w.en};
      if(s.autoAdvance&&next===VB.normalizeViStrict(w.en))finish(VB.align(w.en,next));
    }
    function submit(e){
      e.preventDefault();
      if(locked.current||composing.current||pending)return;
      if(!/[\p{L}\p{N}]/u.test(text)){setMessage('Nhập câu trả lời trước khi kiểm tra.');return;}
      const grade=VB.grade(w,text,translation,s.strictVietnameseAccents,words);
      if(grade.ambiguous){setMessage('Có nhiều nghĩa trùng khi bỏ dấu. Nhập lại có dấu, bạn chưa bị trừ điểm.');return;}
      if(!grade.d)return finish(grade);
      setPending(grade);
      if(!translation||!isSolo)history.current.error={text,answer:grade.answer};
    }
    function keep(skip=false){
      if(pending)history.current.error={text,answer:pending.answer};
      const grade=pending||VB.grade(w,text,translation,true,words);
      if(text.trim()&&grade.d)history.current.error={text,answer:grade.answer};
      finish(grade,skip);
    }
    function accept(save){
      if(locked.current)return;
      if(save&&!VB.savePersonal(w,[...VB.personal(w),text])){
        setMessage('Không lưu được. Bạn vẫn có thể chọn Công nhận lần này.');return;
      }
      finish(VB.align(text,text),false,true);
    }
    const action=(title,fn,disabled=false)=>h('button',{type:'button',className:'vb-btn-secondary',onClick:fn,disabled},title);
    const placeholder=translation?'Gõ nghĩa tiếng Việt':'Gõ từ tiếng Anh';
    let revealed=0;
    const masked=Array.from(reference).map(ch=>ch===' '||revealed++<hints?ch:'_').join(' ');
    return h(VB.WordCard,{word:w,index,total:words.length,points,inputRef:input},
      h('div',{className:'vb-prompt'},
        h('h2',{className:'vb-target'},live?h(VB.Difference,{grade:live}):memory&&!preview&&!pending?masked:w.en),
        !translation&&h('p',null,w.vi),
        (translation||speed||pending)&&h('small',null,[w.phonetic,w.partOfSpeech,w.example,w.note].filter(Boolean).join(' · ')),
        translation&&hints>0&&h('p',null,masked)),
      h('form',{onSubmit:submit},
        h('input',{...VB.answerProps,value:text,ref:input,placeholder,maxLength:1024,'aria-label':placeholder,
          onCompositionStart:()=>{composing.current=true;setEditing(true);},
          onCompositionEnd:e=>{composing.current=false;setEditing(false);change(e.currentTarget.value);},
          onKeyDown:e=>{
            if(e.key==='Enter'&&(composing.current||e.nativeEvent.isComposing||e.keyCode===229||e.repeat))e.preventDefault();
            if(speed&&!s.autoAdvance&&!composing.current&&e.key===' '&&VB.normalizeViStrict(text)===VB.normalizeViStrict(w.en))submit(e);
          },
          onChange:e=>change(e.target.value)}),
        message&&h('p',{role:'alert'},message),
        pending&&h('div',{className:'practice-feedback',role:'status'},
          h('strong',null,translation?'Chưa khớp với đáp án đã lưu':'Chưa đúng · '+pending.d+' lỗi chính tả'),
          h('p',null,'Bạn nhập · ',h(VB.Difference,{grade:pending,input:true})),
          h('p',null,'Tham khảo · ',h(VB.Difference,{grade:pending})),
          translation&&h('p',null,pending.d+' ký tự cần sửa. Nếu cách dịch khác vẫn đúng, hãy xem lại nghĩa gốc.'),
          translation&&isSolo&&h('details',null,
            h('summary',null,'Đáp án của tôi cũng đúng'),
            h('p',null,[w.en,w.example,w.note,w.vi].filter(Boolean).join(' · ')),
            h('p',null,'Bạn nhập “'+text+'”. Ván tự công nhận không xét kỷ lục. Chỉ lưu trên trình duyệt này.'),
            action('Công nhận lần này',()=>accept(false)),action('Công nhận và lưu trên máy này',()=>accept(true)))),
        h('div',{className:'vb-commands'},
          !speed&&action('Gợi ý',()=>{setPreview(false);setHints(n=>n+1);input.current.focus();},hints>=reference.replace(/\s/g,'').length-1),
          pending?action('Giữ kết quả sai',()=>keep()):action('Bỏ qua',()=>keep(true)),
          pending?action('Thử lại',()=>{history.current.error={text,answer:pending.answer};setPending(null);input.current.select();})
            :h('button',{type:'submit',className:'vb-btn-primary'},'Kiểm tra'))),
      speed&&h('small',null,(s.autoAdvance?'Tự chuyển khi đúng':'Nhấn Enter để chốt')+' · '+(live?.d||0)+' lỗi trên phần đã gõ'),
      translation&&h('small',null,s.strictVietnameseAccents?'Nhập đúng dấu tiếng Việt':'Có thể gõ không dấu'));
  }
  VB.PracticeRound=React.memo(PracticeRound,(a,b)=>a.localPlayer===b.localPlayer&&a.settings===b.settings&&a.words===b.words&&a.soundEnabled===b.soundEnabled);
})(window.VB);
