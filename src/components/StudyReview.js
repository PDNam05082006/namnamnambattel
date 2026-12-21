(function(VB){
  const h=VB.h;
  VB.ReviewLaunch=function ReviewLaunch({entry}){
    const start=React.useContext(VB.PracticeContext);
    const [mode,setMode]=React.useState(entry.settings.mode);
    const [shuffle,setShuffle]=React.useState(false);
    return h('div',{className:'learn-actions'},
      h('button',{className:'vb-btn-primary',onClick:()=>start({
        playerName:entry.name,sourceWords:entry.words,fileMeta:entry.fileMeta,pool:entry.pool,
        settings:{...entry.settings,mode,shuffle,review:true,wordLimit:'all',timeLimitSec:0}
      })},h(VB.Icon,{name:'bookOpen'}),'Ôn lại từ sai ('+entry.words.length+')'),
      h('select',{className:'vb-input','aria-label':'Chế độ ôn',value:mode,onChange:e=>setMode(e.target.value)},
        Object.entries(VB.modeTitles).map(([id,name])=>h('option',{key:id,value:id},name))),
      h('label',{className:'vb-toggle'},h('input',{type:'checkbox',checked:shuffle,onChange:e=>setShuffle(e.target.checked)}),' Trộn từ'));
  };
  VB.ReviewHistory=function ReviewHistory(){
    const [entries,set]=React.useState(()=>VB.readData('reviews',[]));
    const [error,show]=React.useState('');
    if(!entries.length)return null;
    return h('details',{className:'vb-tile study-history'},
      h('summary',null,'Lịch sử ôn tập · '+entries.length+' lượt gần nhất'),
      entries.map((entry,i)=>h('section',{key:i},
        h('strong',null,new Date(entry.date).toLocaleString('vi-VN')+' · '+(entry.fileMeta?.fileName||VB.modeTitles[entry.settings.mode])),
        h('p',null,entry.words.map(w=>w.en).join(', ')),
        entry.words.length?h(VB.ReviewLaunch,{entry}):'Đã ôn đúng tất cả')),
      h('button',{className:'vb-btn-secondary',onClick:()=>{
        if(confirm('Xóa lịch sử ôn trên máy này?'))VB.writeData('reviews',[])?set([]):show('Không thể xóa lịch sử.');
      }},'Xóa lịch sử ôn'),error);
  };
  VB.Correction=function Correction({error}){
    const grade=VB.align(error.answer,error.text);
    return h('div',{className:'correction'},
      h('span',null,'Bạn nhập · ',h(VB.Difference,{grade,input:true})),
      h('span',null,'Đáp án · ',h(VB.Difference,{grade})));
  };
})(window.VB);