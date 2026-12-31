(()=>{
  const sw=navigator.serviceWorker;
  let registration,installer,applying=false;
  let status=sw?'loading':'unsupported';
  const labels={loading:'Đang tải bản ngoại tuyến…',ready:'Sẵn sàng học ngoại tuyến',
    failed:'Chưa lưu đủ dữ liệu',unsupported:'Cần HTTPS hoặc localhost',update:'Có bản cập nhật'};
  const refresh=()=>document.querySelectorAll('offline-tools').forEach(panel=>panel.update());
  function show(state){status=state;refresh()}
  async function check(download=false){
    const worker=registration?.active;
    if(!worker)return;
    if(download)show('loading');
    const channel=new MessageChannel();
    channel.port1.onmessage=e=>{
      channel.port1.close();
      if(!registration.waiting&&!registration.installing)show(e.data?'ready':'failed');
    };
    worker.postMessage(download?'download':'check',[channel.port2]);
  }
  function track(worker){
    if(!worker)return;
    function changed(){
      if(worker.state==='installed'&&registration.active)show('update');
      if(worker.state==='activated')check();
      if(worker.state==='redundant'){
        if(registration.active)check();else show('failed');
      }
    }
    worker.addEventListener('statechange',changed);
    changed();
  }
  async function register(){
    if(!sw)return;
    try{
      registration=await sw.register('/sw.js',{updateViaCache:'none'});
      registration.onupdatefound=()=>track(registration.installing);
      if(registration.waiting)show('update');
      else if(registration.installing)track(registration.installing);
      else if(registration.active)track(registration.active);
    }catch{show('failed')}
  }
  sw?.addEventListener('controllerchange',()=>{
    if(applying)location.reload();
    else check();
  });
  window.addEventListener('offline',refresh);
  window.addEventListener('online',()=>{
    refresh();
    if(!registration)register();else registration.update().catch(()=>{});
  });
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e;refresh()});
  window.addEventListener('appinstalled',()=>{installer=null;refresh()});

  const grammarKey='namgrammar.progress.v1';
  async function backup(){
    const words=await VB.bankList();
    const grammar=JSON.parse(localStorage.getItem(grammarKey)||'{}');
    const blob=new Blob([JSON.stringify({format:'NamBattle-1',words,grammar})],{type:'application/json'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download='NamBattle-'+new Date().toISOString().slice(0,10)+'.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  async function restore(file){
    const data=JSON.parse(await file.text());
    if(data.format!=='NamBattle-1'||!Array.isArray(data.words)||!data.grammar)throw Error();
    const words=data.words.map(row=>{
      const clean={};
      for(const key of ['en','vi','example','phonetic','partOfSpeech','note']){
        if(typeof row[key]==='string')clean[key]=row[key];
      }
      if(!clean.en?.trim()||!clean.vi?.trim())throw Error();
      if(Array.isArray(row.accepted))clean.bankAccepted=row.accepted.filter(x=>typeof x==='string');
      return clean;
    });
    const grammar=JSON.parse(localStorage.getItem(grammarKey)||'{}');
    for(const [key,done] of Object.entries(data.grammar)){
      if(done===true&&/^(?:\d+-(?:order|gap|error|rewrite|audio)|translate-\d+-order)(-\d+)?$/.test(key))grammar[key]=true;
    }
    const known=new Set((await VB.bankList()).map(row=>row.pair));
    const fresh=words.filter(w=>!known.has(JSON.stringify([VB.normalizeViStrict(w.en),VB.normalizeViStrict(w.vi)])));
    if(!confirm('Thêm '+fresh.length+' từ mới và gộp tiến độ ngữ pháp? Trang sẽ tải lại.'))return;
    await VB.saveBank(fresh,{fileName:'Bản sao lưu'},false);
    localStorage.setItem(grammarKey,JSON.stringify(grammar));
    location.reload();
  }
  class OfflineTools extends HTMLElement{
    connectedCallback(){
      if(this.firstElementChild){this.update();return}
      this.innerHTML=`<details>
        <summary><span class="net"></span><span class="available" role="status"></span></summary>
        <div class="offline-body">
          <p class="guide"></p>
          <div class="offline-actions"><button type="button" class="save-offline"></button>
          <button type="button" class="install">Cài ứng dụng</button></div>
          <p>Giọng đọc cần có sẵn trên thiết bị. Thi đấu với người khác cần kết nối mạng.</p>
          <p>Sao lưu kho từ và tiến độ ngữ pháp trước khi xóa dữ liệu trình duyệt.</p>
          <div class="offline-actions"><button type="button" class="backup">Sao lưu</button>
          <button type="button" class="restore">Khôi phục</button></div>
          <input hidden type="file" accept=".json,application/json"><p role="alert"></p>
        </div></details>`;
      const find=s=>this.querySelector(s);
      if(this.classList.contains('header-network')){
        const details=find('details'),summary=find('summary');
        summary.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"><path d="M2 8Q12 -1 22 8M5 12Q12 6 19 12M8.5 16Q12 13 15.5 16M12 20h.01"/><path class="net-off" d="M3 3l18 18"/></svg>');
        find('.offline-body').prepend(find('.available'));
        const close=e=>{if(!this.contains(e.target))details.open=false};
        details.ontoggle=()=>{
          this.listeners?.abort();
          if(!details.open)return;
          this.listeners=new AbortController();
          for(const event of ['pointerdown','focusin'])document.addEventListener(event,close,{signal:this.listeners.signal});
        };
        details.onkeydown=e=>{
          if(e.key==='Escape'){details.open=false;summary.focus()}
        };
      }
      const input=find('input');
      find('.save-offline').onclick=async()=>{
        if(registration?.waiting){
          applying=true;
          registration.waiting.postMessage('activate');
        }else if(registration?.active)await check(true);
        else {show('loading');await register()}
      };
      find('.install').onclick=async()=>{
        if(installer){await installer.prompt();installer=null;refresh()}
        else find('.guide').textContent='Trên iPhone, mở bằng Safari, chọn Chia sẻ rồi Thêm vào MH chính. Trên Chrome, mở trình đơn và chọn Cài đặt ứng dụng nếu có.';
      };
      find('.backup').onclick=()=>backup().catch(()=>find('[role=alert]').textContent='Không thể tạo bản sao lưu.');
      find('.restore').onclick=()=>input.click();
      input.onchange=async()=>{
        try{if(input.files[0])await restore(input.files[0])}
        catch{find('[role=alert]').textContent='Khôi phục chưa hoàn tất. Kiểm tra tệp sao lưu và dung lượng trống.'}
        input.value='';
      };
      this.update();
    }
    disconnectedCallback(){this.listeners?.abort()}
    update(){
      const find=s=>this.querySelector(s);
      this.dataset.state=status;
      find('.net').textContent=navigator.onLine?'Có mạng':'Ngoại tuyến';
      find('.available').textContent=labels[status];
      this.dataset.online=String(navigator.onLine);
      const title=find('.net').textContent+' · '+labels[status];
      find('summary').title=title;
      find('summary').setAttribute('aria-label',title);
      find('.guide').textContent=status==='unsupported'?'Hãy dùng địa chỉ HTTPS hoặc localhost trong trình duyệt hỗ trợ.':
        status==='failed'?'Kết nối mạng và thử lại. Kiểm tra dung lượng trống nếu tải không thành công.':
        status==='update'?'Cập nhật sẽ tải lại trang. Hãy hoàn thành lượt học ở các tab khác trước.':
        'Bản ngoại tuyến lưu cả NamBattle và NamGrammar trên trình duyệt này. Lần đầu hãy đợi đến khi sẵn sàng.';
      const btn=find('.save-offline');
      btn.textContent=status==='update'?'Cập nhật ngay':status==='ready'?'Tải lại bản ngoại tuyến':'Tải bản ngoại tuyến';
      btn.disabled=status==='unsupported'||status==='loading'||(!navigator.onLine&&status!=='update');
      find('.install').hidden=matchMedia('(display-mode: standalone)').matches||!!navigator.standalone;
    }
  }
  customElements.define('offline-tools',OfflineTools);
  register();
})();
