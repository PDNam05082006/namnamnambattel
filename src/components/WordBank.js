(function(VB){
  const {useEffect,useState,useRef}=React,h=VB.h;
  const icon=(name,size=19)=>h(VB.Icon,{name,size});
  const fold=s=>VB.stripViDiacritics(VB.normalizeViStrict(s));
  const unavailable='Không thể truy cập kho từ. Hãy kiểm tra quyền lưu dữ liệu và dung lượng trình duyệt.';

  VB.WordBank=function WordBank({choose,words,meta,home=false}){
    const dialog=useRef(null);
    const [count,setCount]=useState(null),[rows,setRows]=useState([]);
    const [query,setQuery]=useState(''),[source,setSource]=useState(''),[filter,setFilter]=useState('');
    const [selection,select]=useState(new Set()),[page,setPage]=useState(0);
    const [message,notify]=useState(''),[busy,setBusy]=useState(false);
    const [history,setHistory]=useState([]);
    useEffect(()=>{
      VB.restoreLearned().catch(()=>notify('Chưa khôi phục được hết từ cũ.')).then(VB.bankCount).then(setCount).catch(()=>notify(unavailable));
    },[]);
    useEffect(()=>{notify('');},[meta]);
    async function refresh(){
      const items=await VB.bankList();
      items.sort((a,b)=>(b.studied||b.saved)-(a.studied||a.saved)||a.id-b.id);
      setRows(items);setCount(items.length);
    }
    async function open(){
      setQuery('');setSource('');setFilter('');setPage(0);select(new Set());notify('');
      setHistory(VB.readData('reviews',[]).filter(e=>e.pool?.length&&!e.fileMeta?.bank&&!e.pool[0].fromBank));
      dialog.current.showModal();
      setBusy(true);
      try{
        await VB.restoreLearned().catch(()=>notify('Chưa khôi phục được hết từ cũ.'));
        await refresh();
      }catch{notify(unavailable);}finally{setBusy(false);}
    }
    async function save(items,info){
      setBusy(true);
      try{
        const added=await VB.saveBank(items,info,false);
        await refresh();
        notify(added?'Đã thêm '+added+' từ mới vào kho.':'Các từ này đã có trong kho.');
      }catch{notify(unavailable);}finally{setBusy(false);}
    }
    const sources=[...new Set(rows.flatMap(w=>w.sources))].sort((a,b)=>a.localeCompare(b,'vi'));
    const search=fold(query);
    const matches=rows.filter(w=>(!source||w.sources.includes(source))&&
      (!filter||(filter==='seen'?w.studied:!w.studied))&&
      (!search||fold([w.en,w.vi,...w.accepted].join(' ')).includes(search)));
    const all=matches.length>0&&matches.every(w=>selection.has(w.id));
    function toggle(items,checked){
      const next=new Set(selection);
      for(const w of items)checked?next.add(w.id):next.delete(w.id);
      select(next);
    }
    function useWords(){
      const items=rows.filter(w=>selection.has(w.id));
      if(!items.length)return;
      dialog.current.close();
      choose(items.map(VB.bankWord),{fileName:'Kho từ của tôi',bank:true});
    }
    async function remove(){
      if(!confirm('Xóa '+selection.size+' từ đã chọn khỏi kho trên thiết bị này? Tệp gốc và lịch sử ôn vẫn được giữ.'))return;
      setBusy(true);
      try{
        await VB.bankRemove(selection);
        await refresh();select(new Set());setPage(0);setSource('');notify('Đã xóa các từ đã chọn khỏi kho.');
      }catch{notify(unavailable);}finally{setBusy(false);}
    }
    const pageSize=40,pages=Math.ceil(matches.length/pageSize);
    const button=(label,fn,cls='',disabled=false)=>h('button',{type:'button',className:cls,onClick:fn,disabled:busy||disabled},label);
    const dropdown=(label,value,set,options)=>h('select',{className:'vb-input',value,'aria-label':label,
      onChange:e=>{set(e.target.value);setPage(0);}},
      options.map(([id,name])=>h('option',{key:id,value:id},name)));
    const dialogContent=h('dialog',{ref:dialog,className:'vb-tile learn-dialog word-bank','aria-label':'Kho từ của tôi',
      onKeyDown:e=>{if(e.key==='Enter'&&e.target.type==='search')e.preventDefault();}},
      h('div',{className:'bank-heading'},h('h2',null,'Kho từ của tôi'),
        h('button',{type:'button','aria-label':'Đóng kho từ',onClick:()=>dialog.current.close()},icon('close'))),
      h('p',null,'Tự lưu từ đã chơi trên trình duyệt này, kể cả từ sai và bỏ qua.'),
      h('input',{className:'vb-input',type:'search',value:query,placeholder:'Tìm từ hoặc nghĩa tiếng Việt',
        'aria-label':'Tìm trong kho',onChange:e=>{setQuery(e.target.value);setPage(0);}}),
      h('div',{className:'bank-filters'},
        dropdown('Nguồn từ',source,setSource,[['','Mọi bộ từ'],...sources.map(v=>[v,v])]),
        dropdown('Tình trạng',filter,setFilter,[['','Tất cả'],['seen','Đã học'],['new','Chưa học']])),
      history.length>0&&h('details',{className:'bank-history'},
        h('summary',null,'Khôi phục bộ từ trong lịch sử ôn'),
        history.map((e,i)=>h('div',{key:i},h('span',null,(e.fileMeta?.fileName||'Bộ từ')+' · '+e.pool.length+' từ · '+new Date(e.date).toLocaleDateString('vi-VN')),
          button('Lưu vào kho',()=>save(e.pool.map(w=>({...w,bankAccepted:w.bankAccepted??w.edited??[]})),e.fileMeta),'vb-btn-secondary')))),
      message&&h('p',{role:'status'},message),
      busy&&h('p',{role:'status'},'Đang cập nhật kho…'),
      !busy&&!rows.length&&h('div',{className:'bank-empty'},icon('bookOpen',34),
        h('strong',null,'Kho chưa có từ nào'),
        h('p',null,'Chơi một ván hoặc chọn tệp Excel trong Tự luyện rồi bấm “Lưu cả bộ vào kho”.'),
        home&&button('Mở Tự luyện',()=>{dialog.current.close();choose();},'vb-btn-primary')),
      rows.length>0&&h(React.Fragment,null,
        h('div',{className:'bank-tools'},
          h('label',null,h('input',{type:'checkbox',disabled:!matches.length,checked:all,onChange:e=>toggle(matches,e.target.checked)}),
            'Chọn tất cả ('+matches.length+')'),
          selection.size>0&&button('Bỏ chọn',()=>select(new Set()))),
        h('div',{className:'bank-list',key:JSON.stringify([query,source,filter,page])},
          !matches.length&&h('p',null,'Không tìm thấy từ phù hợp.'),
          matches.slice(page*pageSize,(page+1)*pageSize).map(w=>h('div',{key:w.id},
            h('label',null,h('input',{type:'checkbox',checked:selection.has(w.id),onChange:e=>toggle([w],e.target.checked)}),
              h('span',null,h('strong',{lang:'en'},w.en),h('span',null,w.vi))),
            h('button',{type:'button','aria-label':'Nghe '+w.en,onClick:()=>VB.speakEnglish(w.en)},icon('volume2'))))),
        pages>1&&h('div',{className:'bank-tools'},button('Trước',()=>setPage(page-1),'',!page), (page+1)+' / '+pages,button('Sau',()=>setPage(page+1),'',page>=pages-1)),
        h('div',{className:'bank-footer'},
          h('button',{type:'button','aria-label':'Xóa từ đã chọn',disabled:busy||!selection.size,onClick:remove},icon('trash')),
          button(selection.size?'Dùng '+selection.size+' từ đã chọn':'Chọn từ để học',useWords,'vb-btn-primary',!selection.size))));
    return h(React.Fragment,null,
      h('button',{type:'button',className:'vb-btn-secondary bank-open'+(home?' bank-home':''),onClick:open},
        icon('bookOpen'),h('span',null,'Kho từ của tôi'),count!==null&&h('b',null,count),home&&icon('arrowRight')),
      words?.length>0&&!meta?.bank&&button('Lưu cả bộ vào kho',()=>save(words,meta),'vb-btn-secondary bank-save'),
      message&&!dialog.current?.open&&h('p',{role:'status'},message),
      ReactDOM.createPortal(dialogContent,document.getElementById('root')));
  };
})(window.VB);
