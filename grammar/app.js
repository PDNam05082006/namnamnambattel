(() => {
  const app = document.getElementById('app');
  const lessons = window.lessons;
  const modes = {
    order:['Ghép câu','Sắp xếp các từ thành câu'],
    gap:['Điền từ','Chọn dạng từ phù hợp'],
    error:['Săn lỗi sai','Tìm lỗi và gõ lại cả câu'],
    rewrite:['Viết lại câu','Đổi cấu trúc, giữ nguyên nghĩa'],
    audio:['Nghe chép chính tả','Nghe câu và gõ lại bằng tiếng Anh'],
    translate:['Dịch câu Việt → Anh','Dịch sang tiếng Anh theo cấu trúc đã học'],
    bank:['Kho từ vựng','Luyện với từ đã lưu từ NamBattle']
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
  const regions={A1:'Đồng cỏ',A2:'Hồ trăng',B1:'Rừng anh đào',B2:'Đỉnh mây'};
  function portrait(k){
    return el('div','portrait',VB.grammarArt(k));
  }
  function home(){
    const saved=progress();
    const done=lessons.reduce((sum,l)=>sum+score(l,saved),0);
    const translations=VB.translationItems(lessons);
    const translated=translations.filter(q=>saved[q.key]).length;
    const meter=el('progress','');
    meter.max=lessons.reduce((sum,l)=>sum+l.questions.length,0);
    meter.value=done;
    meter.setAttribute('aria-label','Câu đã làm đúng');
    app.append(el('offline-tools',''),link('library','hero',
      el('div','',el('small','','✦  '+lessons.length+' BÀI HỌC    ·    A1 – B2'),
        el('h1','','Thư viện ngữ pháp'),
        el('p','',done+' / '+meter.max+' câu đã làm đúng'),meter,
        el('span','btn','Mở bản đồ  →')),VB.grammarArt('library')),
      el('div','practice-title',el('h2','','Luyện tập'),el('div','sky-options',el('sky-picker',''),el('weather-picker',''))),
      el('div','grid',...Object.entries(modes).map(([k,[title,subtitle]])=>
        link(k,'card '+k,portrait(k),el('div','',el('h3','',title),el('p','',k==='translate'?subtitle+' · '+translated+'/'+translations.length:subtitle)),el('span','go','›')))));
  }
  function heading(title,parent='home'){
    app.append(link(parent,'back',parent==='home'?'‹  Trang chủ':'‹  Thư viện ngữ pháp'),el('h1','',title));
  }
  function library(id){
    const saved=progress();
    const next=lessons.find(l=>score(l,saved)<l.questions.length);
    const level=levels.includes(id)?id:next?.level||'A1';
    const chapter=lessons.filter(l=>l.level===level);
    heading('Bản đồ ngữ pháp');
    const nav=el('nav','chapters');
    nav.setAttribute('aria-label','Chọn chương');
    for(const code of levels){
      const tab=link('library/'+code,'chapter',el('strong','',code),el('span','',regions[code]));
      if(code===level)tab.setAttribute('aria-current','page');
      nav.append(tab);
    }
    const map=el('div','trail');
    map.dataset.zone=level;
    const current=chapter.find(l=>score(l,saved)<l.questions.length);
    const points=[35,61,65,39];
    const trail=document.createElementNS('http://www.w3.org/2000/svg','svg');
    trail.setAttribute('viewBox','0 0 100 '+chapter.length*100);
    trail.setAttribute('preserveAspectRatio','none');
    trail.setAttribute('aria-hidden','true');
    let path='M'+points[0]+' 50';
    for(let i=1;i<chapter.length;i++){
      path+=' C'+points[(i-1)%4]+' '+i*100+' '+points[i%4]+' '+i*100+' '+points[i%4]+' '+(i*100+50);
    }
    trail.innerHTML='<path d="'+path+'" fill="none" stroke="#ffe6b4" stroke-opacity=".72" stroke-width="3" stroke-dasharray="4 8" stroke-linecap="round" vector-effect="non-scaling-stroke"/>';
    map.append(trail);
    chapter.forEach((l,i)=>{
      const n=score(l,saved);
      const state=n===l.questions.length?'complete':l===current?'current':'';
      const stop=link('lesson/'+l.id,'stop '+state,el('span','pin',state==='complete'?'✓':String(i+1)),
        el('span','stop-label',el('strong','',l.title),el('small','',state==='complete'?'Đã hoàn thành':n?'Đã học '+n+' / '+l.questions.length+' câu':state==='current'?'Bắt đầu':'Bài '+(i+1))));
      stop.style.setProperty('--x',points[i%4]+'%');
      map.append(stop);
    });
    const following=levels[levels.indexOf(level)+1];
    const footer=current?link('lesson/'+current.id,'btn','Học tiếp  →'):following?
      link('library/'+following,'btn','Đến '+regions[following]+'  →'):link('home','btn','Về trang chủ');
    const caption=el('div','trail-intro',el('strong','',regions[level]),el('span','',chapter.length+' bài học'));
    app.append(nav,caption,map,footer);
  }
  function lesson(l){
    heading(l.title,'library/'+l.level);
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
  function english(s){
    return norm(s).replace(/\b(he|she|it)'s (lost|looked|finished)\b/g,'$1 has $2').replace(/\b(he|she|it|that|there)'s\b/g,'$1 is')
      .replace(/\bi'm\b/g,'i am').replace(/'re\b/g,' are').replace(/'ve\b/g,' have')
      .replace(/'ll\b/g,' will').replace(/\bwon't\b/g,'will not').replace(/\bcan't\b/g,'cannot')
      .replace(/n't\b/g,' not').replace(/'d (have|call|walk|travel|agree|stay|go|help)\b/g,' would $1')
      .replace(/'d (known|called|invited|listened)\b/g,' had $1');
  }
  function correction(guess,answers){
    const normalize=answers.some(a=>english(a)===english(guess))?norm:english;
    const words=normalize(guess).split(' ');
    const options=answers.map(answer=>{
      const target=normalize(answer).split(' ');
      let start=0,end=0;
      while(start<words.length&&words[start]===target[start])start++;
      while(end<Math.min(words.length,target.length)-start&&words.at(-1-end)===target.at(-1-end))end++;
      const from=words.slice(start,words.length-end).join(' ');
      const to=target.slice(start,target.length-end).join(' ');
      const where=start?' sau “'+target[start-1]+'”':' ở đầu câu';
      const text=!from?'Còn thiếu “'+to+'”'+where+'.':!to?'Bỏ “'+from+'”'+where+'.':
        'Thử đổi “'+from+'” thành “'+to+'”'+where+'.';
      return {text,answer,delta:words.length+target.length-2*(start+end)};
    });
    return options.sort((a,b)=>a.delta-b.delta)[0];
  }
  function companions(state){
    const messages={study:'Cùng làm nhé!',cheer:'Giỏi quá!',support:'Cùng xem lại nhé!'};
    return el('div','buddies '+state,VB.grammarArt(state),el('strong','',messages[state]));
  }
  function run(title,items,parent){
    const chapter=parent.startsWith('lesson/')?items[0].l.level:null;
    const complete=()=>{
      const saved=progress();
      return lessons.filter(l=>l.level===chapter).every(l=>score(l,saved)===l.questions.length);
    };
    const celebrate=chapter&&!complete();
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
        if(chapter){
          const following=levels[levels.indexOf(chapter)+1];
          const unlocked=celebrate&&complete();
          const panel=el('section','milestone'+(unlocked?' unlocked':''));
          if(unlocked)panel.append(el('h2','','Hoàn thành '+regions[chapter]+'!'));
          panel.append(unlocked&&following?link('library/'+following,'btn','Khám phá '+regions[following]+'  →'):link('library/'+chapter,'soft','Về bản đồ'));
          app.append(panel);
        }
        return;
      }
      const {l,k,question,answers,vi,word}=items[index];
      const answer=answers[0];
      const form=el('form','panel');
      const data=el('div','meta',el('b','level',(index+1)+' / '+items.length),l?l.title+' · '+modes[k][0]:'Kho NamBattle');
      const prompt=el('h2','',question||(word?'Nghe và gõ lại từ tiếng Anh':modes[k][1]));
      const friends=companions('study');
      form.append(el('div','question-top',data,friends));
      if(question)form.append(el('p','',k==='translate'?'Dịch sang tiếng Anh · '+l.formula:k==='error'?'Sửa lỗi và gõ lại cả câu.':k==='gap'?'Chỉ nhập phần còn thiếu.':'Viết lại cả câu theo gợi ý.'));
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
        const correct=!skipIt&&(answers.some(a=>norm(a)===norm(guess)||(k==='translate'&&english(a)===english(guess)))||
          Boolean(word&&VB.matchesEnglish(word,guess)));
        if(!correct)missed.push(items[index]);
        else if(l){
          try {localStorage.setItem(historyKey,JSON.stringify({...progress(),[items[index].key]:true}))}
          catch {form.append(el('p','','Trình duyệt chưa cho phép lưu tiến độ.'))}
        }
        submit.remove();skip.remove();
        form.querySelectorAll('input,.token').forEach(n=>n.disabled=true);
        friends.remove();
        const fix=!correct&&!skipIt?correction(guess,answers):null;
        const feedback=el('div',correct?'feedback ok':'feedback',
          el('div','question-top',el('strong','',correct?'Chính xác!':skipIt?'Đã bỏ qua':k==='translate'?'Chưa khớp bản dịch mẫu':'Chưa đúng'),
            companions(correct?'cheer':'support')),
          ...(fix?[el('p','change',fix.text)]:[]),
          el('h3','',k==='gap'?question.replace('____',answer).replace(/\s*\([^()]*\)$/,''):fix?.answer||answer),
          ...(!correct&&l?[el('strong','formula',l.formula)]:[]),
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
    if(mode==='library')library(id);
    else if(mode==='lesson'&&l){lesson(l);app.append(notice)}
    else if(mode==='practice'&&l)run('Luyện theo bài',withLesson(l),'lesson/'+id);
    else if(mode==='bank')bank();
    else if(tasks.includes(mode)){
      const saved=progress();
      const pool=mix(mode==='translate'?VB.translationItems(lessons):lessons.flatMap(withLesson).filter(q=>q.k===mode));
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
