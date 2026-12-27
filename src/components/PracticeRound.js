(function(VB){
  const h=VB.h;
  VB.Difference = function Difference({grade,input=false}){
    return h('span',{className:'vb-diff'},grade.parts.map(([a,b,state],i)=>
      h('span',{key:i,className:state},input?b:a)));
  };

  VB.AnswerFeedback=function AnswerFeedback({feedback,dismiss}){
    const {correct,word,retry,listening,catchInfo}=feedback;
    return h('div',{className:'answer-overlay'},
      h('button',{type:'button',className:'answer-notice '+(correct?'right':'wrong'),autoFocus:true,
        onKeyDown:e=>{if(e.repeat)e.preventDefault();},onClick:dismiss},
        h(VB.Pet,{id:feedback.pet,mood:correct?(feedback.combo?'excited':'happy'):'sad'}),
        h('span',{role:'status'},
          h('strong',null,h(VB.Icon,{name:correct?'checkCircle':'close',size:28}),
            correct?(retry?'Đã sửa đúng!':'Chính xác!'):'Chưa đúng'),
          catchInfo&&h(VB.Catch,{info:catchInfo}),
          (!correct||listening||catchInfo)&&h('span',null,word.en+' · '+word.vi)),
        !correct&&h('small',null,retry?'Đã hết lượt gõ lại':'Bạn sẽ được gõ lại từ này ở cuối lượt.'),
        (!correct||listening||catchInfo)&&h('small',null,'Chạm để tiếp tục')));
  };

  function PracticeRound({words,localPlayer:p,settings:s,retry,onFeedback,soundEnabled,onProgress,onFinishAll}){
    const index=retry?(p.retryIndex||0):p.currentIndex;
    const w=words[retry?p.retryQueue[index]:index];
    const listening=s.mode==='listening', fishing=s.mode==='fishing', memory=fishing||s.mode==='memory_spelling', translation=!listening&&!memory;
    const [fish]=React.useState(()=>fishing?VB.hookFish():null);
    const [text,setText]=React.useState(''), [hints,setHints]=React.useState(0);
    const [message,setMessage]=React.useState(''), [speechError,setSpeechError]=React.useState(false);
    const locked=React.useRef(false), composing=React.useRef(false), input=React.useRef(null);
    const points=[20,10,5][hints]??2;
    const reference=translation?(VB.translationAnswers(w)[0]||w.vi):VB.englishHint(w.en);
    function play(speed=1){
      setSpeechError(false);
      if(!VB.speakEnglish(w.en,{speed,onError:()=>setSpeechError(true)}))setSpeechError(true);
    }
    React.useEffect(()=>{
      if(!listening)return;
      play();
      return VB.stopSpeech;
    },[listening,w.en]);
    function finish(grade,skip=false){
      if(locked.current||composing.current)return;
      locked.current=true;
      const correct=!skip&&!grade.d;
      const error=!skip&&!correct?{text,answer:grade.answer}:null;
      const stats=retry?VB.commitRetry(p,w,correct):VB.commitAnswer(p,w,grade,{points,skip,hints,error});
      if(soundEnabled&&correct)VB.playCorrect();
      const catchInfo=correct&&fishing?VB.landFish(fish):null;
      if(catchInfo)stats.fishCount=(p.fishCount||0)+1;
      if(!skip)onFeedback({word:w,correct,retry,listening,catchInfo,pet:p.look?.pet,combo:retry||stats.correctCount%3===0});
      if(stats.currentIndex===words.length&&!VB.hasRetry(stats))onFinishAll(stats);
      else onProgress(stats);
    }
    function change(raw){
      if(locked.current)return;
      setText(raw);setMessage('');
    }
    function submit(e){
      e.preventDefault();
      if(locked.current||composing.current)return;
      if(!/[\p{L}\p{N}]/u.test(text)){setMessage('Nhập câu trả lời trước khi kiểm tra.');return;}
      const grade=VB.grade(w,text,translation,s.strictVietnameseAccents,words);
      if(grade.ambiguous){setMessage('Có nhiều nghĩa trùng khi bỏ dấu. Nhập lại có dấu, bạn chưa bị trừ điểm.');return;}
      finish(grade);
    }
    const action=(title,fn,disabled=false)=>h('button',{type:'button',className:'vb-btn-secondary',onClick:fn,disabled},title);
    const placeholder=translation?'Gõ nghĩa tiếng Việt':'Gõ từ tiếng Anh';
    let revealed=0;
    const masked=Array.from(reference).map(ch=>ch===' '||revealed++<hints?ch:'_').join(' ');
    return h(VB.WordCard,{word:w,index,total:retry?p.retryQueue.length:words.length,retry,points,inputRef:input,pet:p.look?.pet,listening,fishing},
      fishing&&h(VB.Pond,{look:p.look,fish,count:p.fishCount||0}),
      h('div',{className:'vb-prompt'},
        listening ? h(React.Fragment,null,
          h('div',{className:'listen-controls'},
            h('button',{type:'button',className:'vb-btn-primary',onClick:()=>{play();input.current.focus();}},
              h(VB.Icon,{name:'volume2'}),'Nghe lại'),
            h('button',{type:'button',className:'vb-btn-secondary listen-slow',
              onClick:()=>{play(0.6);input.current.focus();}},
              h(VB.Icon,{name:'volume2',size:20}),'Nghe chậm',h('span',null,'0,6×'))),
          speechError && h('small',{role:'alert'},'Không phát được giọng đọc. Hãy thử Nghe lại hoặc dùng nghĩa bên dưới.'),
          hints>0 && h('h2',{className:'vb-target'},masked))
          : h('h2',{className:'vb-target',lang:memory?'vi':'en'},memory?w.vi:w.en),
        listening&&(speechError||hints>0)&&h('p',null,w.vi),
        translation&&h('small',null,[w.phonetic,w.partOfSpeech,w.example,w.note].filter(Boolean).join(' · ')),
        !listening&&hints>0&&h('p',null,masked)),
      h('form',{onSubmit:submit},
        h('input',{...VB.answerProps,value:text,ref:input,placeholder,maxLength:1024,'aria-label':placeholder,
          onCompositionStart:()=>{composing.current=true;},
          onCompositionEnd:()=>{composing.current=false;},
          onKeyDown:e=>{
            if(e.key==='Enter'&&(composing.current||e.nativeEvent.isComposing||e.keyCode===229||e.repeat))e.preventDefault();
          },
          onChange:e=>change(e.target.value)}),
        message&&h('p',{role:'alert'},message),
        h('div',{className:'vb-commands'},
          action('Gợi ý',()=>{setHints(n=>n+1);input.current.focus();},hints>=reference.replace(/\s/g,'').length-1),
          action('Bỏ qua',()=>finish({d:0},true)),
          h('button',{type:'submit',className:'vb-btn-primary'},fishing?'Kéo cần':'Kiểm tra'))),
      translation&&h('small',null,s.strictVietnameseAccents?'Nhập đúng dấu tiếng Việt':'Có thể gõ không dấu'));
  }
  VB.PracticeRound=React.memo(PracticeRound,(a,b)=>a.localPlayer===b.localPlayer&&a.settings===b.settings&&a.words===b.words&&a.soundEnabled===b.soundEnabled);
})(window.VB);
