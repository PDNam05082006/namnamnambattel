(function(VB){
  const h=VB.h;
  const tech='Công nghệ thông tin';
  const decks=[
    ['start','TOEIC 350+','TOEIC','Cơ bản','Văn phòng, đi lại và sinh hoạt'],
    ['business','TOEIC 650+','TOEIC','Trung cấp','Nhân sự, tài chính và thương mại'],
    ['phrases','TOEIC Collocations','TOEIC','Trung cấp','Cụm từ trong tình huống công việc'],
    ['code','Programming',tech,'Cơ bản','Từ nền tảng về lập trình'],
    ['cloud','Cloud Computing',tech,'Nâng cao','Hạ tầng và dịch vụ đám mây']
  ].map(([id,name,topic,level,desc])=>({id,name,topic,level,desc,count:50}));
  const upcoming={
    TOEIC:['TOEIC 450+','TOEIC 750+','TOEIC 900+'],
    IELTS:['Basic','Intermediate','Advanced','Academic Vocabulary'],
    'Giao tiếp':['Gia đình','Trường học','Du lịch','Mua sắm','Công việc','Sức khỏe','Đồ ăn','Hoạt động hằng ngày'],
    [tech]:['Python','Java','Database','Networking','Artificial Intelligence','Cybersecurity'],
    CEFR:['A1','A2','B1','B2','C1','C2']
  };
  const cached=new Map();
  async function load(deck){
    if(!cached.has(deck.id)){
      const response=await fetch('./src/decks/'+deck.id+'.json');
      if(!response.ok)throw Error();
      const items=await response.json();
      if(items.length && items.length!==deck.count)throw Error('count');
      if(!items.length)throw Error('empty');
      cached.set(deck.id,items);
    }
    return cached.get(deck.id);
  }
  VB.previousLibraryWords=async()=>{
    const progress=VB.readData('progress',{});
    return Promise.all(decks.filter(d=>progress[d.id]?.seen?.length).map(async deck=>{
      const seen=new Set(progress[deck.id].seen);
      const words=await load(deck);
      return {name:deck.name,words:words.filter(w=>seen.has(w.id)).map(w=>({...w,deck:JSON.stringify([deck.name,null])}))};
    }));
  };
  VB.storeProgress=(words,count)=>{
    const id=words[0]?.library;
    if(!id||!count)return;
    const data=VB.readData('progress',{});
    data[id]={time:Date.now(),seen:[...new Set([...(data[id]?.seen||[]),...words.slice(0,count).map(w=>w.id)])]};
    VB.writeData('progress',data);
  };
  VB.Library=function Library({choose}){
    const dialog=React.useRef(null);
    const [search,query]=React.useState(''),[topic,filter]=React.useState(''),[level,difficulty]=React.useState('');
    const [sort,order]=React.useState('Theo tên'),[view,change]=React.useState('Tất cả');
    const [favorites,save]=React.useState(()=>VB.readData('favorites',[]));
    const [progress]=React.useState(()=>VB.readData('progress',{}));
    const [preview,show]=React.useState(null), [busy,setBusy]=React.useState(false), [error,warn]=React.useState('');
    const button=(title,fn,primary=false)=>h('button',{type:'button',disabled:busy,onClick:fn,className:primary?'vb-btn-primary':'vb-btn-secondary'},title);
    const select=(name,value,set,options)=>h('select',{className:'vb-input','aria-label':name,value,onChange:e=>set(e.target.value)},
      options.map(v=>h('option',{key:v,value:v},v||name)));
    const matches=text=>VB.stripViDiacritics(text.toLowerCase()).includes(VB.stripViDiacritics(search.trim().toLowerCase()));
    const visible=decks.filter(d=>(!topic||topic===d.topic)&&(!level||level===d.level)&&matches(d.name+' '+d.desc)
      &&(view==='Tất cả'||(view==='Yêu thích'?favorites.includes(d.id):progress[d.id])))
      .sort((a,b)=>view==='Gần đây'?progress[b.id].time-progress[a.id].time:sort==='Theo tên'?a.name.localeCompare(b.name):b.count-a.count);
    async function open(d,action){
      setBusy(true);warn('');
      try{
        let rows=await load(d);
        if(action==='preview'){show({d,rows});return;}
        if(action==='continue')rows=rows.filter(w=>!progress[d.id].seen.includes(w.id));
        choose(rows.map(w=>({...w,library:d.id})),{fileName:d.name,library:d.id});
        dialog.current.close();
      }catch(err){warn(err.message==='empty'?'Bộ từ đang trống.':'Không tải được dữ liệu. Bấm lại vào bộ từ để thử lại.');}
      finally{setBusy(false);}
    }
    function favorite(id){
      const next=favorites.includes(id)?favorites.filter(v=>v!==id):[...favorites,id];
      save(next);if(!VB.writeData('favorites',next))warn('Không lưu được yêu thích trên máy này.');
    }
    return h(React.Fragment,null,
      h('button',{type:'button',className:'vb-btn-secondary library-open',disabled:busy,
        onClick:()=>{show(null);dialog.current.showModal();}},'Thư viện từ vựng'),
      h('dialog',{ref:dialog,className:'vb-tile learn-dialog library','aria-label':'Thư viện từ vựng'},
        h('div',{className:'learn-actions'},h('h2',null,preview?.d.name||'Thư viện từ vựng'),
          button(preview?'Quay lại':'Đóng',()=>preview?show(null):dialog.current.close())),
        busy&&h('p',{role:'status'},'Đang tải bộ từ…'),error&&h('p',{role:'alert'},error),
        preview?h('div',null,button('Bắt đầu học',()=>open(preview.d),true),
          preview.rows.map(w=>h('p',{className:'study-row',key:w.id},h('strong',null,w.en),' · ',[w.vi,...w.acceptedMeanings].join('; '))))
        :h(React.Fragment,null,
          h('input',{type:'search',className:'vb-input',placeholder:'Tìm bộ từ',value:search,'aria-label':'Tìm bộ từ',onChange:e=>query(e.target.value),onKeyDown:e=>{if(e.key==='Enter')e.preventDefault();}}),
          h('div',{className:'learn-actions'},
            select('Chủ đề',topic,filter,['',...Object.keys(upcoming)]),
            select('Độ khó',level,difficulty,['','Cơ bản','Trung cấp','Nâng cao']),
            select('Sắp xếp',sort,order,['Theo tên','Theo số từ']),
            select('Danh sách',view,change,['Tất cả','Yêu thích','Gần đây'])),
          !visible.length&&h('p',null,'Không có bộ từ khả dụng phù hợp.'),
          h('div',{className:'deck-grid'},visible.map(d=>{
            const seen=progress[d.id]?.seen.length||0;
            return h('section',{key:d.id,className:'vb-tile'},
              h('h3',null,h(VB.Icon,{name:d.topic===tech?'monitor':'bookOpen'}),d.name),
              h('p',null,d.desc),h('p',null,d.level+' · Đã học '+seen+'/'+d.count+' từ'),
              h('progress',{max:d.count,value:seen,'aria-label':'Đã học '+d.name}),
              h('div',{className:'learn-actions'},
                button(favorites.includes(d.id)?'★ Đã thích':'☆ Yêu thích',()=>favorite(d.id)),
                button('Xem trước',()=>open(d,'preview')),
                button('Bắt đầu học',()=>open(d),true),
                seen>0&&seen<d.count&&button('Tiếp tục học',()=>open(d,'continue'),true)));
          })),
          !level&&view==='Tất cả'&&Object.entries(upcoming).map(([group,names])=>{
            const found=names.filter(matches);
            return (!topic||topic===group)&&found.length>0&&h('p',{key:group,className:'study-row'},group+' · Sắp ra mắt · '+found.join(', '));
          }))));
  };
})(window.VB);
