(function(VB){
  const h=VB.h;
  function extras(w){
    const original=VB.meanings(VB.buildViAccepted(w.vi)).map(VB.normalizeViStrict);
    return w.edited ?? VB.meanings(w.acceptedMeanings,w.viAccepted).filter(s=>!original.includes(VB.normalizeViStrict(s))).join('; ');
  }
  VB.withMeanings=(w,solo,personal)=>{
    const bankAccepted=VB.meanings(extras(w));
    const acceptedMeanings=VB.meanings(bankAccepted,(solo||w.share)?(personal ? personal[VB.personalKey(w)] || [] : VB.personal(w)):[]);
    const {origin,...publicWord}=w;
    return {...(solo?{...w,bankAccepted}:publicWord),acceptedMeanings,viAccepted:VB.meanings(VB.buildViAccepted(w.vi),acceptedMeanings)};
  };
  function Personal({word,changed}){
    const [text,set]=React.useState(()=>VB.personal(word).join('; '));
    const [message,notify]=React.useState('');
    function save(){
      const items=VB.meanings(text);
      if(!VB.savePersonal(word,items))return notify('Không thể lưu. Kiểm tra quyền lưu trữ của trình duyệt.');
      set(items.join('; '));notify('Đã lưu trên trình duyệt này.');changed();
    }
    return h('div',null,
      h('label',null,'Nghĩa cá nhân · Chỉ lưu trên trình duyệt này',
        h('input',{className:'vb-input',value:text,placeholder:'Cách nhau bằng dấu chấm phẩy',onChange:e=>{set(e.target.value);notify('');}})),
      h('button',{type:'button',className:'vb-btn-secondary',onClick:save},'Lưu nghĩa cá nhân'),
      h('p',{role:'status'},message||'Xóa nghĩa không cần rồi bấm lưu.'));
  }
  VB.MeaningEditor=function MeaningEditor({words,setWords,isSolo}){
    const [active,set]=React.useState(0);
    const [open,toggle]=React.useState(false);
    const i=Math.min(active,words.length-1), w=words[i];
    function update(fields){setWords(old=>old.map((word,j)=>j===i?{...word,...fields}:word));}
    return h('details',{className:'vb-tile meanings',onToggle:e=>toggle(e.currentTarget.open)},
      h('summary',null,h(VB.Icon,{name:'bookOpen'}),'Quản lý nghĩa Anh–Việt',h(VB.Icon,{name:'chevronDown'})),
      open&&h('div',{onKeyDown:e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')e.preventDefault();}},
        h('select',{className:'vb-input','aria-label':'Chọn từ cần sửa',value:i,onChange:e=>set(Number(e.target.value))},
          words.map((v,j)=>h('option',{key:v.id,value:j},(j+1)+'. '+v.en+' · '+v.vi))),
        h('strong',null,'Nghĩa gốc · '+w.vi),h('p',null,[w.example,w.partOfSpeech,w.note].filter(Boolean).join(' · ')),
        h('label',null,'Nghĩa bổ sung cho ván này',h('input',{className:'vb-input',value:extras(w),
          placeholder:'Cách nhau bằng dấu chấm phẩy',onChange:e=>update({edited:e.target.value})})),
        h(Personal,{key:VB.personalKey(w),word:w,changed:()=>update({})}),
        !isSolo&&h('label',{className:'vb-toggle'},h('input',{type:'checkbox',checked:!!w.share,onChange:e=>update({share:e.target.checked})}),'Dùng nghĩa cá nhân của từ này cho cả phòng'),
        h('p',null,'Chấp nhận · '+VB.translationAnswers(VB.withMeanings(w,isSolo)).join(' / '))));
  };
})(window.VB);
