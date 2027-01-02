(function(VB){
  const h=VB.h;
  const steps=['Nghe','Dịch nghĩa','Điền từ','Ghép câu'];
  const rates=[1,.75,.5,.25];
  VB.modeTitles.combined='Học kết hợp';

  function Stage({look,world,hit=false}){
    return h(VB.BattleStage,{world,
      left:{name:'Bạn',local:true,look:VB.cleanLook(look),hp:100,attack:hit?100:0},
      right:{name:'Quỷ Lửa',hp:hit?0:100}});
  }
  VB.CombinedVictory=function({feedback:f,dismiss}){
    return h('div',{className:'answer-overlay'},
      h('section',{className:'combo-win',role:'status'},
        h(Stage,{...f.battle,hit:true}),
        h('strong',null,f.retry?'Đã sửa đúng! Hạ Quỷ Lửa':'Chính xác! Hạ Quỷ Lửa · +'+f.points+' điểm'),
        h('p',{lang:'en'},f.sentence),
        h('p',null,f.word.en+' · '+f.word.vi),
        h('button',{type:'button',className:'vb-btn-primary',autoFocus:true,onClick:dismiss},'Tiếp tục')));
  };

  function Combined({words,localPlayer:p,settings,world,retry,onFeedback,onFinishAll,onProgress,soundEnabled}){
    const index=retry?(p.retryIndex||0):p.currentIndex;
    const word=words[retry?p.retryQueue[index]:index];
    const [card]=React.useState(()=>VB.combinedSentence(word));
    const [notify,notice]=VB.useBattleNotice();
    const [step,setStep]=React.useState(0);
    const [text,setText]=React.useState('');
    const [picked,setPicked]=React.useState([]);
    const [hints,setHints]=React.useState(0);
    const [message,setMessage]=React.useState('');
    const [failed,setFailed]=React.useState(false);
    const [rate,setRate]=React.useState(()=>{
      const saved=VB.readData('listenRate',1);
      return rates.includes(saved)?saved:1;
    });
    const locked=React.useRef(false), composing=React.useRef(false);
    const points=[20,10,5][hints]??2;
    const english=VB.englishHint(word.en);
    function play(speed=rate){
      setFailed(false);
      if(!VB.speakEnglish(english,{rate:speed,onError:()=>setFailed(true)}))setFailed(true);
    }
    React.useEffect(()=>{
      if(step===0&&soundEnabled)play();
      return VB.stopSpeech;
    },[step,soundEnabled]);
    const order=step===3;
    const guess=order?picked.map(i=>card.tokens[i]).join(' '):text;
    const target=[english,VB.translationAnswers(word)[0]||word.vi,card.answer,card.sentence][step];
    function finish(grade,skip=false){
      if(locked.current)return;
      locked.current=true;
      const correct=!skip&&!grade.d;
      const error=!skip&&!correct?{text:guess,answer:grade.answer}:null;
      const stats=retry?VB.commitRetry(p,word,correct):VB.commitAnswer(p,word,grade,{points,hints,skip,error});
      if(!skip){
        if(correct&&soundEnabled)VB.playCorrect();
        onFeedback({word,correct,points,retry,pet:p.look?.pet,sentence:card.sentence,
          battle:{look:p.look,world},reason:'Chưa đúng · '+steps[step]});
      }
      if(stats.currentIndex===words.length&&!VB.hasRetry(stats))onFinishAll(stats);
      else onProgress(stats);
    }
    function submit(e){
      e.preventDefault();
      if(locked.current||composing.current)return;
      if(order&&picked.length!==card.tokens.length){setMessage('Chọn hết các từ để ghép thành câu.');return}
      if(!guess.trim()){setMessage('Nhập đáp án trước khi kiểm tra.');return}
      const grade=step<2?VB.grade(word,guess,step===1,settings.strictVietnameseAccents,words):VB.align(target,guess);
      if(grade.ambiguous){setMessage('Hãy gõ có dấu để phân biệt các nghĩa.');return}
      if(grade.d||order){finish(grade);return}
      notify(true,'Chính xác! · '+steps[step]);
      setText('');setMessage('');setStep(step+1);
    }
    const button=(label,action,cls='vb-btn-secondary',props={})=>
      h('button',{type:'button',className:cls,onClick:action,...props},label);
    function hint(){
      if(order){
        const fixed=card.tokens.slice(0,picked.length).findIndex((v,i)=>v!==card.tokens[picked[i]]);
        const n=fixed<0?picked.length:fixed;
        setPicked(card.tokens.slice(0,n+1).map((_,i)=>i));
        setMessage('Đã ghép đúng đến từ thứ '+(n+1)+'.');
      }else setMessage('Gợi ý · '+Array.from(target).map((v,i)=>i<=hints||v===' '?v:'_').join(' '));
      setHints(hints+1);
    }
    const chip=i=>button(card.tokens[i],()=>{
      setMessage('');
      setPicked(picked.includes(i)?picked.filter(j=>j!==i):[...picked,i]);
    },'mixed-chip',{key:i});
    return h('section',{className:'mixed vb-tile'},notice,
      h('div',{className:'mixed-info'},
        h('span',null,(retry?'Cơ hội cuối · ':'Từ ')+(index+1)+'/'+(retry?p.retryQueue.length:words.length)),
        h('span',null,retry?'Ôn lại':points+' điểm')),
      h(Stage,{look:p.look,world}),
      h('ol',{className:'mixed-steps'},steps.map((label,i)=>h('li',{key:i,'aria-current':step===i?'step':undefined,
        className:i<step?'done':''},i<step?'✓ ':i+1+'. ',label))),
      h('form',{onSubmit:submit},
        step===0&&h(React.Fragment,null,
          h('div',{className:'listen-controls'},
            button('Nghe lại',()=>play(),'vb-btn-primary',{disabled:!soundEnabled}),
            h('div',{className:'listen-rates',role:'group','aria-label':'Tốc độ nghe'},
              rates.map(v=>button(String(v).replace('.',',')+'×',()=>{
                VB.writeData('listenRate',v);setRate(v);play(v);
              },'',{key:v,'aria-pressed':rate===v,disabled:!soundEnabled})))),
          (failed||!soundEnabled)&&h('p',null,'Không có giọng đọc. Gõ từ tiếng Anh theo nghĩa sau · ',word.vi)),
        step===1&&h('h2',{lang:'en'},word.en),
        step===2&&h(React.Fragment,null,
          h('p',null,card.fallback?'Câu luyện chính tả':card.prep?'Điền giới từ còn thiếu':'Điền từ vừa học'),
          h('h2',{lang:'en'},card.prompt),
          card.prep&&h('small',null,'Bắt đầu bằng “'+card.answer[0]+'” · '+card.answer.length+' chữ cái')),
        order?h(React.Fragment,null,
          h('p',null,'Ghép lại câu vừa học. Chạm vào từ đã chọn để gỡ.'),
          h('div',{className:'mixed-line',lang:'en'},picked.map(chip)),
          h('div',{className:'mixed-pool',lang:'en'},card.order.filter(i=>!picked.includes(i)).map(chip)))
          :h('input',{...VB.answerProps,key:step,maxLength:1024,value:text,
            'aria-label':steps[step],placeholder:['Gõ từ tiếng Anh','Gõ nghĩa tiếng Việt','Nhập phần còn thiếu'][step],
            onChange:e=>{setText(e.target.value);setMessage('')},
            onCompositionStart:()=>composing.current=true,onCompositionEnd:()=>composing.current=false,
            onKeyDown:e=>{if(e.key==='Enter'&&(composing.current||e.nativeEvent.isComposing||e.keyCode===229||e.repeat))e.preventDefault()}}),
        step===1&&h('small',null,settings.strictVietnameseAccents?'Nhập đúng dấu tiếng Việt':'Có thể gõ không dấu'),
        message&&h('p',{role:'status'},message),
        h('div',{className:'vb-commands'},
          button('Gợi ý',hint,'vb-btn-secondary',{disabled:order?picked.length===card.tokens.length:hints>=target.length-1}),
          button('Bỏ qua',()=>finish({d:0},true)),
          h('button',{className:'vb-btn-primary',type:'submit'},order?'Tung chiêu':'Kiểm tra'))));
  }
  VB.Combined=React.memo(Combined);
})(window.VB);
