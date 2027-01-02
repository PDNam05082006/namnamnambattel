(function(VB){
  const h=VB.h;
  const rates=[1,.75,.5,.25];
  VB.Difference = function Difference({grade,input=false}){
    return h('span',{className:'vb-diff'},grade.parts.map(([a,b,state],i)=>
      h('span',{key:i,className:state},input?b:a)));
  };

  VB.AnswerFeedback=function AnswerFeedback({feedback,dismiss:close}){
    // Ignore a trailing Enter/space after submission, especially on auto-graded orders.
    const opened=React.useRef(performance.now());
    function dismiss(event){
      if((feedback.cafe||event.detail===0)&&performance.now()-opened.current<800)return;
      close();
    }
    const {correct,word,retry,listening,catchInfo}=feedback;
    if(feedback.cafe)return h(VB.CafeDelivery,{feedback,dismiss});
    if(correct&&feedback.battle)return h(VB.CombinedVictory,{feedback,dismiss});
    return h('div',{className:'answer-overlay'},
      h('button',{type:'button',className:'answer-notice '+(correct?'right':'wrong'),autoFocus:true,
        onKeyDown:e=>{if(e.repeat)e.preventDefault();},onClick:dismiss},
        h(VB.Pet,{id:feedback.pet,mood:correct?(feedback.combo?'excited':'happy'):'sad'}),
        h('span',{role:'status'},
          h('strong',null,h(VB.Icon,{name:correct?'checkCircle':'close',size:28}),
            correct?(retry?'Đã sửa đúng!':'Chính xác!'):feedback.reason||'Chưa đúng'),
          feedback.battle&&h('span',null,feedback.sentence),
          catchInfo&&h(VB.Catch,{info:catchInfo}),
          (!correct||listening||catchInfo)&&h('span',null,word.en+' · '+word.vi)),
        !correct&&h('small',null,retry?'Đã hết lượt gõ lại':'Bạn sẽ được thử lại từ này ở cuối lượt.'),
        (!correct||listening||catchInfo)&&h('small',null,'Chạm để tiếp tục')));
  };

  function PracticeRound({words,match,localPlayer:p,settings:s,retry,onFeedback,soundEnabled,onProgress,onFinishAll}){
    const index=retry?(p.retryIndex||0):p.currentIndex;
    const w=words[retry?p.retryQueue[index]:index];
    const restaurant=s.mode==='restaurant',turn=retry?p.retryQueue[index]:index;
    const listening=s.mode==='listening',fishing=s.mode==='fishing';
    const quiz=(restaurant||fishing)&&s.duelLanguage==='quiz';
    const memory=((restaurant||fishing)&&!quiz&&s.duelLanguage!=='vi')||s.mode==='memory_spelling';
    const translation=!listening&&!memory&&!quiz;
    const [fish]=React.useState(()=>fishing?VB.hookFish():null);
    const [text,setText]=React.useState(''), [hints,setHints]=React.useState(0);
    const [message,setMessage]=React.useState(''), [speechError,setSpeechError]=React.useState(false);
    const [meaning,setMeaning]=React.useState('');
    const meaningInput=React.useRef(null);
    const [rate,setRate]=React.useState(()=>{
      const saved=VB.readData('listenRate',1);
      return rates.includes(saved)?saved:1;
    });
    const locked=React.useRef(false), composing=React.useRef(false), input=React.useRef(null);
    const points=[20,10,5][hints]??2;
    const reference=translation?(VB.translationAnswers(w)[0]||w.vi):VB.englishHint(w.en);
    function play(speed=rate){
      setSpeechError(false);
      if(!VB.speakEnglish(w.en,{rate:speed,onError:()=>setSpeechError(true)}))setSpeechError(true);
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
      const error=!skip&&!correct?{text:grade.typed??text,answer:grade.answer}:null;
      const stats=retry?VB.commitRetry(p,w,correct):VB.commitAnswer(p,w,grade,{points,skip,hints,error});
      if(soundEnabled&&correct)VB.playCorrect();
      const catchInfo=correct&&fishing?VB.landFish(fish):null;
      if(catchInfo)stats.fishCount=(p.fishCount||0)+1;
      if(!skip)onFeedback({cafe:restaurant&&correct?{look:p.look,turn}:null,word:w,reason:grade.reason,correct,retry,listening,catchInfo,pet:p.look?.pet,combo:retry||stats.correctCount%3===0});
      if(stats.currentIndex===words.length&&!VB.hasRetry(stats))onFinishAll(stats);
      else onProgress(stats);
    }
    function change(raw){
      if(locked.current)return;
      setText(raw);setMessage('');
      if(restaurant&&!composing.current&&raw.trim()&&VB.matchesDuelAnswer(raw,w,s.duelLanguage)){
        finish({d:0});
      }
    }
    function submit(e){
      e.preventDefault();
      if(locked.current||composing.current)return;
      if(!/[\p{L}\p{N}]/u.test(text)){setMessage('Nhập câu trả lời trước khi kiểm tra.');return;}
      if(listening&&!/[\p{L}\p{N}]/u.test(meaning)){
        setMessage('Nhập thêm nghĩa tiếng Việt để kiểm tra.');meaningInput.current.focus();return;
      }
      const grade=listening?VB.gradeListening(w,text,meaning,s.strictVietnameseAccents,words)
        :VB.grade(w,text,translation,s.strictVietnameseAccents,words);
      if(grade.ambiguous){meaningInput.current?.focus();setMessage('Có nhiều nghĩa trùng khi bỏ dấu. Nhập lại có dấu, bạn chưa bị trừ điểm.');return;}
      finish(grade);
    }
    const typing={
      maxLength:1024,
      onCompositionStart:()=>{composing.current=true;},
      onCompositionEnd:e=>{composing.current=false;if(restaurant)change(e.currentTarget.value);},
      onKeyDown:e=>{
        if(e.key!=='Enter')return;
        if(composing.current||e.nativeEvent.isComposing||e.keyCode===229||e.repeat)e.preventDefault();
        else if(listening&&e.target===input.current){
          e.preventDefault();meaningInput.current.focus();
        }
      }
    };
    const action=(title,fn,disabled=false)=>h('button',{type:'button',className:'vb-btn-secondary',onClick:fn,disabled},title);
    const placeholder=translation?'Gõ nghĩa tiếng Việt':'Gõ từ tiếng Anh';
    let revealed=0;
    const masked=Array.from(reference).map(ch=>ch===' '||revealed++<hints?ch:'_').join(' ');
    return h(VB.WordCard,{word:w,index,total:retry?p.retryQueue.length:words.length,retry,points,inputRef:input,pet:p.look?.pet,listening,fishing,restaurant},
      restaurant&&h(VB.CafeOrder,{look:p.look,turn,word:w,memory,count:VB.served(p)}),
      fishing&&h(VB.Pond,{look:p.look,fish,count:p.fishCount||0}),
      h('div',{className:'vb-prompt'},
        listening ? h(React.Fragment,null,
          h('div',{className:'listen-controls'},
            h('button',{type:'button',className:'vb-btn-primary',onClick:()=>{play();input.current.focus();}},
              h(VB.Icon,{name:'volume2'}),'Nghe lại'),
            h('div',{className:'listen-rates',role:'group','aria-label':'Tốc độ nghe'},
              rates.map(value=>h('button',{type:'button',key:value,'aria-pressed':value===rate,
                onClick:()=>{setRate(value);VB.writeData('listenRate',value);play(value);}},
                String(value).replace('.',',')+'×')))),
          soundEnabled===false ? h('small',{role:'status'},'Đang tắt tiếng. Bật loa rồi chọn Nghe lại.') : speechError && h('small',{role:'alert'},'Không phát được giọng đọc. Hãy thử Nghe lại hoặc dùng Gợi ý.'),
          hints>0 && h('h2',{className:'vb-target'},masked))
          : !restaurant&&h('h2',{className:'vb-target',lang:memory?'vi':'en'},memory?w.vi:w.en),
        translation&&!restaurant&&h('small',null,[w.phonetic,w.partOfSpeech,w.example,w.note].filter(Boolean).join(' · ')),
        !listening&&hints>0&&h('p',null,masked)),
      quiz?h(VB.QuizChoices,{word:w,words,match,choose:choice=>finish({d:Number(choice!==w.vi),typed:choice,answer:w.vi,reason:'Chọn chưa đúng'})}):
      h('form',{onSubmit:submit},
        h('input',{...VB.answerProps,...typing,value:text,ref:input,placeholder,'aria-label':placeholder,
          enterKeyHint:listening?'next':'done',onChange:e=>change(e.target.value)}),
        listening&&h('input',{...VB.answerProps,...typing,autoFocus:false,ref:meaningInput,value:meaning,
          lang:'vi',enterKeyHint:'done',placeholder:'Gõ nghĩa tiếng Việt','aria-label':'Gõ nghĩa tiếng Việt',
          onChange:e=>{if(!locked.current){setMeaning(e.target.value);setMessage('');}}}),
        message&&h('p',{role:'alert'},message),
        h('div',{className:'vb-commands'},
          action('Gợi ý',()=>{setHints(n=>n+1);input.current.focus();},hints>=reference.replace(/\s/g,'').length-1),
          action('Bỏ qua',()=>finish({d:0},true)),
          h('button',{type:'submit',className:'vb-btn-primary'},fishing?'Kéo cần':'Kiểm tra'))),
      (translation||listening)&&h('small',null,s.strictVietnameseAccents?'Nhập đúng dấu tiếng Việt':'Có thể gõ không dấu'));
  }
  VB.PracticeRound=React.memo(PracticeRound,(a,b)=>a.localPlayer===b.localPlayer&&a.settings===b.settings&&a.words===b.words&&a.soundEnabled===b.soundEnabled);
})(window.VB);
