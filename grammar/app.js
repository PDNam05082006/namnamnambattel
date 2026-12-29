(() => {
  const app = document.getElementById('app');
  const lessons = window.lessons;
  const modes = {
    order:['Ghép câu','Sắp xếp các từ thành câu','keys'],
    gap:['Điền từ','Chọn dạng từ phù hợp','mode-brain'],
    error:['Săn lỗi sai','Tìm lỗi và gõ lại cả câu','plum'],
    rewrite:['Viết lại câu','Đổi cấu trúc, giữ nguyên nghĩa','mode-languages'],
    audio:['Nghe chép chính tả','Nghe câu và gõ lại bằng tiếng Anh','mode-volume2'],
    bank:['Kho từ vựng','Luyện với từ đã lưu từ NamBattle','sprout']
  };
  const tasks = Object.keys(modes).filter(k=>k!=='bank');
  const historyKey='namgrammar.progress.v1';
  function progress(){
    try {return JSON.parse(localStorage.getItem(historyKey)) || {}} catch {return {}}
  }
  const score = (l,saved)=>l.questions.filter(q=>saved[q.key]).length;
  const levels=['A1','A2','B1','B2'];
  const withLesson=l=>l.questions.map(q=>({...q,l}));
  function el(tag,cls,...children){
    const node=document.createElement(tag);
    node.className=cls;
    node.append(...children);
    return node;
  }
  function link(url,cls,...children){
    const a=el('a',cls,...children);
    a.href='#'+url;
    return a;
  }
  function button(text,action,cls='btn'){
    const b=el('button',cls,text);
    b.type='button';
    b.onclick=action;
    return b;
  }
  function art(name){
    const img=el('img','art');
    img.alt='';
    img.src='../src/art/'+name+'.svg';
    return img;
  }
  function home(){
    const saved=progress();
    const done=lessons.reduce((sum,l)=>sum+score(l,saved),0);
    const meter=el('progress','');
    meter.max=lessons.reduce((sum,l)=>sum+l.questions.length,0);
    meter.value=done;
    meter.setAttribute('aria-label','Câu đã làm đúng');
    app.append(el('offline-tools',''),link('library','hero',
      el('div','',el('small','','✦  '+lessons.length+' BÀI HỌC    ·    A1 – B2'),
        el('h1','','Thư viện ngữ pháp'),
        el('p','',done+' / '+meter.max+' câu đã làm đúng'),meter,
        el('span','btn','Khám phá thư viện  →'))),
      el('h2','','Luyện tập'),
      el('div','grid',...Object.entries(modes).map(([k,[title,subtitle,img]])=>
        link(k,'card '+k,art(img),el('div','',el('h3','',title),el('p','',subtitle)),el('span','go','›')))));
  }
  function heading(title,parent='home'){
    app.append(link(parent,'back',parent==='home'?'‹  Trang chủ':'‹  Thư viện ngữ pháp'),el('h1','',title));
  }
  function library(){
    heading('Thư viện ngữ pháp');
    const list=el('div','list');
    const saved=progress();
    for(const level of levels){
      list.append(el('h2','',level));
      lessons.filter(l=>l.level===level).forEach(l=>list.append(link('lesson/'+l.id,'row',el('b','level',l.level),el('strong','',l.title),el('span','count',score(l,saved)+'/'+l.questions.length+'  ›'))));
    }
    app.append(list);
  }
  function lesson(l){
    heading(l.title,'library');
    const box=el('section','panel',el('b','level',l.level),el('h2','',l.formula),el('p','',l.rule),
      el('blockquote','',l.example),button('▶  Nghe ví dụ',()=>speak(l.example),'soft'),
      link('practice/'+l.id,'btn','Luyện '+l.questions.length+' câu  →'));
    app.append(box);
  }
  function speak(text,rate=.94){
    const error=()=>{notice.textContent='Không phát được âm thanh. Hãy kiểm tra giọng đọc tiếng Anh trên thiết bị hoặc thử trình duyệt khác.'};
    notice.textContent='';
    if(!VB.speakEnglish(text,{rate,onError:error})) error();
  }
  const notice=el('p','notice');
  notice.role='status';
  function mix(items){
    const a=items.slice();
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  const norm=s=>s.normalize('NFC').toLowerCase().replace(/[’‘]/g,"'").replace(/[.,!?;:“”"]/g,'').trim().replace(/\s+/g,' ');
  function run(title,items,parent){
    let index=0;
    const missed=[];
    function frame(){
      VB.stopSpeech();
      notice.textContent='';
      app.replaceChildren();
      heading(title,parent);
      window.scrollTo(0,0);
    }
    function next(){
      frame();
      if(index===items.length){
        app.append(el('section','panel',el('h2','', 'Đúng '+(items.length-missed.length)+' / '+items.length+' câu'),
          missed.length?button('Ôn lại câu sai',()=>run(title,missed,parent)):link('home','btn','Về trang chủ'),
          button('Luyện lại',()=>run(title,mix(items),parent),'soft')));
        return;
      }
      const {l,k,question,answers,vi,word}=items[index];
      const answer=answers[0];
      const form=el('form','panel');
      const data=el('div','meta',el('b','level',(index+1)+' / '+items.length),l?l.title+' · '+modes[k][0]:'Kho NamBattle');
      const prompt=el('h2','',question||(word?'Nghe và gõ lại từ tiếng Anh':modes[k][1]));
      form.append(data);
      if(question)form.append(el('p','',k==='error'?'Sửa lỗi và gõ lại cả câu.':k==='gap'?'Chỉ nhập phần còn thiếu.':'Viết lại cả câu theo gợi ý.'));
      form.append(prompt);
      const input=el('input','answer');
      input.autocomplete='off';
      input.spellcheck=false;
      input.autocapitalize='off';
      input.placeholder=k==='gap'?'Nhập phần còn thiếu':'Gõ đáp án tiếng Anh';
      input.setAttribute('aria-label',input.placeholder);
      const picked=[];
      if(k==='audio'){
        form.append(button('▶  Nghe',()=>speak(answer)),button('Nghe chậm',()=>speak(answer,.63),'soft'),notice);
      }
      if(k==='order'){
        const line=el('div','tokens line'),pool=el('div','tokens');
        const original=answer.split(/\s+/);
        const tokens=mix(original);
        if(tokens.join(' ')===answer)tokens.push(tokens.shift());
        tokens.forEach(word=>{
          const b=button(word,()=>{
            if(b.parentNode===pool){picked.push(b);line.append(b)}
            else {picked.splice(picked.indexOf(b),1);pool.append(b)}
          },'token');
          pool.append(b);
        });
        form.append(line,pool,el('p','','Chạm lại vào từ đã chọn để gỡ.'));
      }else form.append(input);
      const submit=el('button','btn','Kiểm tra');
      const skip=button('Bỏ qua',()=>grade(true),'soft');
      const warning=el('p','notice');
      warning.role='alert';
      form.append(submit,skip,warning);
      app.append(form);
      if(k!=='audio'&&k!=='order')input.focus({preventScroll:true});
      let locked=false;
      function grade(skipIt){
        const guess=k==='order'?picked.map(b=>b.textContent).join(' '):input.value;
        if(locked)return;
        if(!skipIt&&!norm(guess)){
          warning.textContent=k==='order'?'Chọn từ để ghép câu trước nhé.':'Hãy nhập đáp án trước khi kiểm tra.';
          return;
        }
        warning.remove();
        locked=true;
        const correct=!skipIt&&(answers.some(a=>norm(a)===norm(guess))||
          Boolean(word&&VB.matchesEnglish(word,guess)));
        if(!correct)missed.push(items[index]);
        else if(l){
          try {localStorage.setItem(historyKey,JSON.stringify({...progress(),[items[index].key]:true}))}
          catch {form.append(el('p','','Trình duyệt chưa cho phép lưu tiến độ.'))}
        }
        submit.remove();skip.remove();
        form.querySelectorAll('input,.token').forEach(n=>n.disabled=true);
        const feedback=el('div',correct?'feedback ok':'feedback',
          el('strong','',correct?'Chính xác!':skipIt?'Đã bỏ qua':'Chưa đúng'),
          el('h3','',k==='gap'?question.replace('____',answer).replace(/\s*\([^()]*\)$/,''):answer),
          el('p','',l?l.rule:vi));
        feedback.role='status';
        const advance=button(index+1===items.length?'Xem kết quả':'Câu tiếp theo  →',()=>{index++;next()});
        form.append(feedback,advance);
        advance.focus();
      }
      form.onsubmit=e=>{e.preventDefault();grade(false)};
    }
    next();
  }
  async function bank(){
    heading('Kho từ vựng');
    const box=el('section','panel','Đang mở kho từ…');
    app.append(box);
    let rows;
    try {rows=await VB.bankList()} catch {
      box.textContent='Không mở được kho từ. Hãy cho phép trình duyệt lưu dữ liệu trên thiết bị này.';return;
    }
    if(!box.isConnected)return;
    box.replaceChildren();
    if(!rows.length){
      const a=el('a','btn','Mở NamBattle');
      a.href='../';
      box.append(el('p','','Kho còn trống. Hãy học từ trên NamBattle bằng cùng trình duyệt này.'),a);
      return;
    }
    const filter=el('input','answer');
    filter.type='search';
    filter.placeholder='Tìm từ hoặc nghĩa tiếng Việt';
    filter.setAttribute('aria-label',filter.placeholder);
    const results=el('div','');
    box.append(filter,results);
    function update(){
      const list=rows.filter(r=>norm(r.en+' '+r.vi).includes(norm(filter.value)));
      const examples=list.filter(r=>r.example?.trim().split(/\s+/).length>1);
      results.replaceChildren(el('p','',list.length+' từ · '+examples.length+' câu ví dụ'));
      function launch(k,sample){
        const pool=sample?examples:list;
        const title=sample?modes[k][0]:'Nghe chép từ';
        return button(title,()=>run(title,mix(pool).slice(0,10).map(r=>({
          k,word:sample?null:r.en,answers:[sample?r.example.trim():VB.englishHint(r.en)],vi:r.en+' · '+r.vi
        })),'bank'),sample?'soft':'btn');
      }
      if(list.length)results.append(launch('audio',false));
      if(examples.length)results.append(launch('order',true),launch('audio',true));
      if(list.length)results.append(el('p','','Mỗi lượt tối đa 10 mục trong kết quả tìm kiếm. Ghép câu và nghe chép câu dùng cột ví dụ từ kho.'));
      if(!list.length){results.append(el('p','','Không tìm thấy từ phù hợp.'));return}
      const viewport=el('div','bank-scroll');
      viewport.tabIndex=0;
      viewport.setAttribute('role','region');
      viewport.setAttribute('aria-label','Danh sách từ vựng');
      list.forEach(r=>viewport.append(el('div','entry',
        el('strong','',r.en),' · '+r.vi,r.example?el('p','',r.example):'')));
      const jumps=el('div','jumps',
        button('↑ Đầu danh sách',()=>viewport.scrollTop=0,'soft'),
        button('↓ Cuối danh sách',()=>viewport.scrollTop=viewport.scrollHeight,'soft'));
      if(list.length>5)results.append(jumps);
      results.append(viewport);
    }
    filter.oninput=update;
    update();
  }
  function route(){
    VB.stopSpeech();
    app.replaceChildren();
    notice.textContent='';
    const [mode,id]=location.hash.slice(1).split('/');
    const l=lessons[Number(id)];
    if(mode==='library')library();
    else if(mode==='lesson'&&l){lesson(l);app.append(notice)}
    else if(mode==='practice'&&l)run('Luyện theo bài',withLesson(l),'lesson/'+id);
    else if(mode==='bank')bank();
    else if(tasks.includes(mode)){
      const saved=progress();
      const pool=mix(lessons.flatMap(withLesson).filter(q=>q.k===mode));
      pool.sort((a,b)=>Number(!!saved[a.key])-Number(!!saved[b.key]));
      run(modes[mode][0],pool.slice(0,20),'home');
    }
    else home();
    window.scrollTo(0,0);
  }
  VB.duckMusic=()=>{};
  window.addEventListener('hashchange',route);
  window.addEventListener('pagehide',VB.stopSpeech);
  window.addEventListener('pageshow',e=>{if(e.persisted)route()});
  route();
})();
