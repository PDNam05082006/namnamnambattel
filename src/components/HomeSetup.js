(function (global) {
  const VB = (global.VB = global.VB || {});
  const { useState } = React;
  const h = VB.h;

  function modeArt(icon){
    return h('img',{className:'vb-mode-art',src:'./src/art/mode-'+icon+'.svg',alt:'',draggable:false});
  }

  const companions = {
    listening:'music-pup', flashcards:'card-owl', memory_spelling:'sprout',
    en_to_vi_meaning:'plum', arena:'ember', castle:'king',
    combined:'spell-bunny', fishing:'ocean', restaurant:'chef-panda'
  };

  function lights(index) {
    return h('span',{className:'mode-lights'},Array.from({length:8},(_,n)=>
      h('i',{key:n,style:{left:(6+n*41%90)+'%',bottom:(8+n*29%72)+'%',
        animationDelay:-(n*.83+index*.57)+'s'}})));
  }

  function scenery(name, className) {
    return h('img',{className,src:'./src/art/'+name+'.svg',alt:'',draggable:false});
  }

  function Landing({ look, openPets, openWardrobe, best, onChoose, onDemo, onBank }) {
    const [petCount]=useState(VB.petCount);
    const [offline,setOffline]=useState(!navigator.onLine);
    React.useEffect(()=>{
      const sync=()=>setOffline(!navigator.onLine);
      window.addEventListener('online',sync);
      window.addEventListener('offline',sync);
      return ()=>{
        window.removeEventListener('online',sync);
        window.removeEventListener('offline',sync);
      };
    },[]);
    const rooms = [
      ['host','keep','Tạo phòng'],
      ['guest','portal','Vào phòng'],
    ];
    const stats = [
      ['Độ chính xác', best?.bestAccuracy == null ? null : best.bestAccuracy + '%'],
      ['Combo dài nhất', best?.bestCombo || null],
    ];

    return h('section', { className: 'vb-home', 'aria-labelledby': 'home-title' },
      h('nav',{className:'subject-tabs','aria-label':'Chọn môn học'},
        h('a',{href:'./','aria-current':'page'},'Từ vựng'),
        h('a',{href:'./grammar/'},'Ngữ pháp')),
      h('h1',{id:'home-title',className:'sr-only'},'Sảnh NamBattle'),
      h('div',{className:'hall'},
        h('div',{className:'hall-view','aria-hidden':true},h('weather-layer')),
        h('div',{className:'hall-top'},
          h(VB.PlayerProfile,{look,best,count:petCount}),h(VB.ThemePicker)),
        h('div',{className:'hall-stage'},
          h('button',{type:'button',className:'home-scene hero-stand',onClick:openWardrobe,
            'aria-label':'Thay đồ cho nhân vật','aria-haspopup':'dialog'},
            h('span',{className:'plinth'}),h(VB.Chibi,{look}),
            h(VB.Pet,{id:look.pet,count:petCount,companion:true}),lights(0)),
          rooms.map(([mode,building,title])=>h('button',{
            key:mode,type:'button',className:'hall-room gate-'+mode,disabled:offline,
            onClick:()=>onChoose(mode)},scenery(building,'gate-art'),
            h('strong',null,title),offline&&h('small',null,'Cần kết nối mạng')))),
        h('div',{className:'hall-play'},
          h('button',{type:'button',onClick:()=>onChoose('solo','listening')},h(VB.Icon,{name:'volume2'}),'Nghe và gõ'),
          h('button',{type:'button',className:'hall-start',onClick:()=>onChoose('solo')},h(VB.Icon,{name:'play'}),'Tự luyện'),
          h('button',{type:'button',onClick:onDemo},h(VB.Icon,{name:'swords'}),'Thử đấu trường'))),
      h('div',{className:'home-tools'},
        h(VB.WordBank,{home:true,choose:onBank}),
        h(VB.PetProgress,{id:look.pet,count:petCount,onOpen:openPets})),
      h(VB.Aquarium,{home:true}),
      h('div', { className: 'vb-modes' },
        h('section', { className: 'vb-tile vb-tile-enter vb-records' },
          h('div', null,
            h('h2', null, 'Kỷ lục của bạn'),
            !best && h('p', null, 'Chơi ván đầu tiên để có kỷ lục')
          ),
          h('dl', null, stats.map(([label, value]) =>
            h('div', { key: label },
              h('dt', null, label),
              h('dd', null, value ?? '—')
            )
          ))
        )
      ),
      h(VB.ReviewHistory)
    );
  }

  VB.HomeSetup = function HomeSetup({
    look, openPets, openWardrobe,
    initialRoomCode,
    onStartSolo,
    onCreateRoom,
    onJoinRoom,
    joiningState,
    joinError,
  }) {
    const savedPrefs = React.useMemo(
      () => (VB.loadSavedPrefs ? VB.loadSavedPrefs() : {}),
      []
    );

    const [view, setView] = useState(initialRoomCode ? 'guest' : 'landing');
    const activeTab = view === 'landing' ? 'solo' : view;
    const setActiveTab = (next) => setView(next);
    const overallBest = React.useMemo(
      () => (VB.getOverallSoloBest ? VB.getOverallSoloBest() : null),
      [view]
    );

    // Solo & Host shared setup states (initialized from localStorage)
    const [hostName, setHostName] = useState(savedPrefs.playerName || '');
    const [cards,setCards]=useState(null);
    const [words, setWords] = useState([]);
    const [fileMeta, setFileMeta] = useState(null);
    const [preferredMode, setMode] = useState(VB.practiceMode(savedPrefs.mode));
    const [directions,setDirections]=useState(savedPrefs.directions||{'host-arena':savedPrefs.duelLanguage==='vi'?'vi':'en'});
    const [wordLimit, setWordLimit] = useState(
      savedPrefs.wordLimit !== undefined ? savedPrefs.wordLimit : 15
    );
    const [shuffle, setShuffle] = useState(
      savedPrefs.shuffle !== undefined ? Boolean(savedPrefs.shuffle) : true
    );
    const [strictVietnameseAccents, setStrictVietnameseAccents] = useState(
      savedPrefs.strictVietnameseAccents !== undefined
        ? Boolean(savedPrefs.strictVietnameseAccents)
        : true
    );
    const [timeLimitSec, setTimeLimitSec] = useState(
      savedPrefs.timeLimitSec !== undefined ? Number(savedPrefs.timeLimitSec) : 0
    );
    const [hostError, setHostError] = useState('');


    // Guest states
    const [guestName, setGuestName] = useState(savedPrefs.guestName || savedPrefs.playerName || '');
    const [roomCode, setRoomCode] = useState(initialRoomCode || '');
    const [localJoinErr, setLocalJoinErr] = useState('');

    // Optional Firebase RTDB cloud relay configuration

    const [firebaseUrl, setFirebaseUrl] = useState(() => VB.getSavedFirebaseUrl());
    const [cloudMsg, setCloudMsg] = useState('');
    const [cloudErr, setCloudErr] = useState('');
    const connection = React.useRef(null);

    function persistPrefs(patch) {
      if (VB.savePrefs) VB.savePrefs(patch);
    }

    const [custom,setCustom]=useState(()=>wordLimit!=='all'&&![5,10,15,20,30,50,100].includes(wordLimit));
    function handleWordsLoaded(newWords, meta) {
      setCustom(wordLimit!=='all'&&wordLimit<=newWords.length&&![5,10,15,20,30,50,100].includes(wordLimit));
      const deck=JSON.stringify([meta?.fileName,meta?.sheetName]);
      setWords(newWords.map(w=>({...w,deck})));
      setFileMeta(meta);
      setHostError('');
      if(meta?.bank){
        setWordLimit('all');
        setCustom(false);
        return;
      }
      if (newWords.length && (!wordLimit || wordLimit > newWords.length)) {
        setWordLimit('all');
      }
    }

    function handleRemoveWord(idx) {
      setWords((prev) => prev.filter((_, i) => i !== idx));
      if(wordLimit!=='all' && wordLimit>=words.length){setWordLimit('all');setCustom(false);}
    }

    function handleSaveFirebase(e) {
      e.preventDefault();
      setCloudErr('');
      setCloudMsg('');
      try {
        const saved = VB.saveFirebaseUrl(firebaseUrl);
        setFirebaseUrl(saved);
        setLocalJoinErr('');
        setCloudMsg(
          saved
            ? 'Đã lưu kết nối Firebase cho liên kết mời và mã QR.'
            : 'Đã khôi phục kết nối mặc định.'
        );
      } catch (err) {
        setCloudErr(err && err.message ? err.message : 'URL không hợp lệ.');
      }
    }

    function submitHost(e) {
      e.preventDefault();
      const isSoloTab = activeTab === 'solo';
      const cleanName = hostName.trim() || 'Bạn';
      if (!words.length) {
        setHostError('Chọn tệp hoặc dùng bộ từ mẫu để bắt đầu.');
        return;
      }
      if(wordLimit!=='all' && (!Number.isInteger(wordLimit)||wordLimit<1||wordLimit>words.length)){
        setHostError('Chọn số nguyên từ 1 đến '+words.length+'.');return;
      }
      setHostError('');
      const personal=VB.readData('meanings',{});
      const playWords=words.map(w=>VB.withMeanings(w,isSoloTab,personal));
      const currentSettings = {
        mode,
        duelLanguage,
        wordLimit,
        shuffle,
        strictVietnameseAccents,
        timeLimitSec:mode==='restaurant'?0:timeLimitSec,
      };
      persistPrefs({
        playerName: hostName.trim(),
        ...currentSettings,directions,timeLimitSec,
      });

      if(mode==='flashcards'){
        setCards(VB.cardSession(VB.prepareMatchWords(playWords,currentSettings),fileMeta));
        return;
      }
      if (isSoloTab) {
        onStartSolo({
          playerName: cleanName,
          sourceWords: playWords,
          fileMeta,
          settings: currentSettings,
        });
      } else {
        onCreateRoom({
          hostName: cleanName,
          sourceWords: playWords,
          settings: currentSettings,
        });
      }
    }

    function submitGuest(e) {
      e.preventDefault();
      const cleanName = guestName.trim() || (initialRoomCode ? 'Player 2' : '');
      const cleanCode = roomCode.trim().toUpperCase();
      if (!cleanName) {
        setLocalJoinErr('Nhập tên để người chơi khác nhận ra bạn.');
        return;
      }
      if (!/^[A-Z0-9]{4,6}$/.test(cleanCode)) {
        setLocalJoinErr('Nhập mã phòng như X9K2AB.');
        return;
      }
      setLocalJoinErr('');
      persistPrefs({ guestName: cleanName });
      onJoinRoom({
        guestName: cleanName,
        roomId: cleanCode,
      });
    }

    const limitOptions = [
      { value: 5, label: '5 từ' },
      { value: 10, label: '10 từ' },
      { value: 15, label: '15 từ' },
      { value: 20, label: '20 từ' },
      ...[30,50,100].map(value=>({value,label:value+' từ'})),
      {value:'custom',label:'Tùy chỉnh'},
      { value: 'all', label: words.length > 0 ? `Tất cả (${words.length})` : 'Tất cả' },
    ].filter(o=>!words.length||typeof o.value==='string'||o.value<=words.length);

    const isSoloTab = activeTab === 'solo';
    const isHostOrSolo = activeTab === 'host' || activeTab === 'solo';
    const modes = [
      ['memory_spelling', 'brain', 'Trí nhớ và chính tả', 'Xem nghĩa tiếng Việt rồi gõ từ tiếng Anh'],
      ['en_to_vi_meaning', 'languages', 'Dịch nghĩa Anh–Việt', 'Gõ nghĩa tiếng Việt của từ đã cho'],
    ];

    modes.unshift(['listening', 'volume2', 'Nghe và gõ', 'Nghe rồi gõ từ tiếng Anh và nghĩa tiếng Việt']);
    modes.push(['arena', 'swords', 'Đấu trường từ vựng',
      isSoloTab ? 'Trả lời đúng để đánh quái' : 'Trả lời đúng trước để đánh đối thủ']);

    modes.push(['castle','castle',VB.modeTitles.castle,'Trả lời đúng để đánh quái và hạ Boss']);
    if(isSoloTab)modes.splice(1,0,['flashcards','cards','Flashcard','Lật thẻ để nhớ từ, nghe phát âm và ôn lại từ khó']);
    if(isSoloTab)modes.push(['combined','languages',VB.modeTitles.combined,'Nghe, dịch, điền từ và ghép câu để hạ quái']);
    modes.push(['fishing','fish',VB.modeTitles.fishing,'Trả lời đúng để kéo cá lên và sưu tầm cá hiếm']);
    modes.push(['restaurant','meal',VB.modeTitles.restaurant,'Trả lời đúng để đầu bếp và pet phục vụ khách']);
    const [mode,modeIcon,modeTitle] = modes.find(([id])=>id===preferredMode) || modes.find(([id])=>id==='arena');

    const directional=VB.directionModes.includes(mode);
    const directionKey=activeTab+'-'+mode;
    const defaultDirection=mode==='arena'&&isSoloTab?'quiz':'en';
    const duelLanguage=directions[directionKey]??defaultDirection;
    const picker=React.useRef(null);
    function openModes(){
      const dialog=picker.current;
      dialog.showModal();
      const list=dialog.querySelector('.vb-choices');
      const active=list.querySelector('[aria-pressed=true]');
      list.scrollTop=active.offsetTop-(list.clientHeight-active.offsetHeight)/2;
      active.focus({preventScroll:true});
    }

    function toggle(label, checked, change) {
      return h('label', { className: 'vb-toggle' },
        h('input', { type: 'checkbox', checked, onChange: e => change(e.target.checked) }), label);
    }

    if(cards)return h(VB.Flashcards,{session:cards,pet:look.pet,exit:()=>setCards(null)});
    if (view === 'landing') {
      return h(Landing, {
        look, openPets, openWardrobe,
        best: overallBest,
        onBank:(items,meta)=>{
          if(items)handleWordsLoaded(items,meta);
          setView('solo');
        },
        onDemo: () => onStartSolo({
          playerName: hostName.trim() || 'Bạn', sourceWords: VB.SAMPLE_WORDS,
          fileMeta: { fileName: 'Bộ từ mẫu', isSample: true },
          settings: { mode: 'arena', wordLimit: 10, shuffle: true },
        }),
        onChoose(next, selectedMode) {
          if (selectedMode) setMode(selectedMode);
          setHostError('');
          setView(next);
        },
      });
    }

    return h('div', { className: activeTab === 'guest' ? 'vb-setup vb-guest' : 'vb-setup' },
      h('div', { className: 'vb-setup-head' },
        h('button', {
          type: 'button', className: 'vb-btn-secondary', onClick: () => setView('landing'),
          'aria-label': 'Quay lại trang chủ',
        }, h(VB.Icon, { name: 'arrowRight', className: 'rotate-180', size: 22 })),
        h('h1', null, isSoloTab ? 'Thiết lập tự luyện' : isHostOrSolo ? 'Tạo phòng' : 'Vào phòng'),
        h('select', {
          className: 'vb-input', value: activeTab, 'aria-label': 'Chuyển hình thức chơi',
          onChange: e => { setActiveTab(e.target.value); setHostError(''); },
        }, h('option', { value: 'solo' }, 'Tự luyện'),
          h('option', { value: 'host' }, 'Tạo phòng'),
          h('option', { value: 'guest' }, 'Vào phòng'))
      ),
      isHostOrSolo && h('form', { id: 'vb-config', onSubmit: submitHost },
        h('div', { className: 'vb-pair' },
          h('section', { className: 'vb-tile vb-tile-enter vb-player' },
            h('label', { htmlFor: 'host-name-input' }, h(VB.Icon, { name: 'user', size: 22 }), 'Tên của bạn'),
            h('input', {
              id: 'host-name-input', className: 'vb-input', maxLength: 24,
              value: hostName, placeholder: 'Minh Anh', onChange: e => setHostName(e.target.value),
              'aria-describedby': 'vb-name-hint',
            }),
            h('p', { id: 'vb-name-hint' }, 'Để trống nếu bạn muốn dùng tên “Bạn”.'),
            h('div',{className:'home-scene player-preview','aria-hidden':true},
              h(VB.Chibi,{look}), h(VB.Pet,{id:look.pet}), lights(0))
          ),
          h('section', { className: 'vb-tile vb-tile-enter vb-deck' },
            h('h2', null, h(VB.Icon, { name: 'bookOpen', size: 22 }), 'Bộ từ vựng'),
            h(VB.WordBank,{choose:handleWordsLoaded,words,meta:fileMeta}),
            h(VB.Library,{choose:handleWordsLoaded}),
            h(VB.ExcelUploader, { key:fileMeta?.bank?'bank':fileMeta?.library||'upload', words, fileMeta, onWordsLoaded: handleWordsLoaded, onRemoveWord: handleRemoveWord })
          )
        ),
        words.length>0 && h(VB.MeaningEditor,{words,setWords,isSolo:isSoloTab}),
        h('section', { className: 'vb-tile vb-tile-enter vb-games' },
          h('button',{className:'vb-mode-trigger',type:'button','aria-haspopup':'dialog',onClick:openModes},
              modeArt(modeIcon),
              h('span',null,h('small',null,'Chọn chế độ chơi'),h('strong',null,modeTitle)),
              h(VB.Icon,{name:'chevronDown',size:22})),
          h('dialog',{ref:picker,className:'vb-mode-picker','aria-labelledby':'mode-picker-title',
            onClick:e=>{if(e.target===e.currentTarget)picker.current.close();}},
            h('div',{className:'mode-heading'},
              h('h2',{id:'mode-picker-title'},'Chọn chế độ chơi'),
              h('button',{type:'button','aria-label':'Đóng',onClick:()=>picker.current.close()},
                h(VB.Icon,{name:'close',size:22}))),
            h('div', { className: 'vb-choices duel-modes' }, modes.map(([id, icon, title, description],index) =>
              h('button', {
                key: id, type: 'button', title:description, 'data-mode':id, 'aria-pressed': mode === id,
                onClick:()=>{setMode(id);picker.current.close();},
              },
                h('span',{className:'mode-stage','aria-hidden':true},
                  h('img',{className:'mode-buddy',src:'./src/art/'+companions[id]+'.svg',alt:'',draggable:false}),
                  modeArt(icon),
                  lights(index)),
                h('strong', null, title),
                h('span', {className:'mode-description'}, description),
                h('span', {className:'mode-cta'},
                  h(VB.Icon,{name:mode===id?'check':'play',size:15}),
                  mode===id?'Đã chọn':'Chọn')
              )
            ))),
          directional && h(VB.DuelDirection,{value:duelLanguage,onChange:value=>setDirections({...directions,[directionKey]:value})}),
          mode === 'flashcards' && h(VB.CardOptions,{start:setCards}),
          mode === 'combined' && h('p',{className:'castle-rules'},'Hoàn thành 4 bước để hạ quái. Câu luyện tập lấy từ cột Ví dụ trong Excel hoặc thư viện có sẵn. Từ chưa có ví dụ sẽ dùng câu luyện chính tả.'),
          mode==='restaurant'&&h('p',{className:'castle-rules'},'Trả lời đúng để tự nấu và giao món cho khách. Từ sai được thử lại một lần cuối ca. Không giới hạn thời gian.'),
          mode === 'fishing' && h(VB.Aquarium),
          mode === 'castle' && h('p', {className:'castle-rules'},
            duelLanguage==='quiz'?'Chạm vào quái hoặc từ trên Boss để chọn mục tiêu, rồi chọn nghĩa đúng. ':'Gõ đúng để tự động tấn công. Chạm vào quái để mở gợi ý. ',
            'Quái xuất hiện ngẫu nhiên, tối đa 2 con cùng lúc. Quái chạm thành làm mất 1 máu. Boss có thể hỏi lại từ đã gặp hoặc đưa ra từ mới. Mỗi từ đúng được 20 điểm, chỉ tính một lần trong ván.', !isSoloTab && ' '+VB.castleRules),
          h('details', null,
            h('summary', null, h(VB.Icon, { name: 'settings' }), 'Tùy chỉnh ván chơi', h(VB.Icon, { name: 'chevronDown' })),
            h('div', { className: 'vb-pair' },
              h('label', null, 'Số từ mỗi ván',
                h('select', { className: 'vb-input', value: custom?'custom':wordLimit,
                  onChange: e => {const v=e.target.value;setCustom(v==='custom');setWordLimit(v==='custom'?1:v==='all'?'all':Number(v));} },
                  limitOptions.map(opt => h('option', { key: opt.value, value: opt.value }, opt.label))),
                custom&&h('input',{type:'number',className:'vb-input',min:1,max:words.length||100,step:1,required:true,
                  'aria-label':'Số từ tùy chỉnh',value:wordLimit,onChange:e=>setWordLimit(e.target.value===''?'':Number(e.target.value))})),
              !['flashcards','restaurant'].includes(mode) && h('label', null, 'Thời gian',
                h('select', { className: 'vb-input', value: timeLimitSec, onChange: e => setTimeLimitSec(Number(e.target.value)) },
                  [0, 120, 180, 300].map(sec => h('option', { key: sec, value: sec }, sec ? sec / 60 + ' phút' : 'Không giới hạn'))))
            ),
            toggle('Trộn thứ tự từ', shuffle, setShuffle),
            ['listening','combined','en_to_vi_meaning'].includes(mode) && toggle('Cho phép gõ không dấu', !strictVietnameseAccents, value => setStrictVietnameseAccents(!value))
          ),
          !['flashcards','restaurant'].includes(mode) && h('details', null,
            h('summary', null, h(VB.Icon, { name: 'info' }), 'Xem luật chơi và cách tính điểm', h(VB.Icon, { name: 'chevronDown' })),
            !isSoloTab && h('p', null, 'Trong đấu trường, cả hai cùng dịch theo chiều chủ phòng chọn. Người trả lời đúng trước ra đòn. Nếu hai đáp án đến cách nhau tối đa 120 mili giây, cả hai cùng đánh. Cứ 3 lượt ra đòn liên tiếp, bạn được thưởng 10 điểm. Combo không tăng sát thương. Hết từ hoặc hết giờ, bên còn nhiều máu hơn thắng.'),
            isSoloTab && h('p', null, 'Đấu trường cộng 10 điểm cho mỗi đáp án đúng. Cứ 3 câu đúng liên tiếp, bạn được thưởng 10 điểm. Combo không tăng sát thương. Trả lời sai sẽ bị phản công. Hết từ hoặc hết giờ, bên còn nhiều máu hơn thắng.'),
            h('p', null, 'Ở chế độ Nghe và gõ, bạn có thể nghe lại hoặc nghe chậm mà không mất điểm.'),
            h('p', null, 'Các chế độ gõ đáp án được 20 điểm nếu trả lời đúng ngay. Dùng 1, 2 hoặc từ 3 gợi ý trở lên sẽ còn lần lượt 10, 5 hoặc 2 điểm. Mỗi từ gõ sai được thử lại một lần ở cuối ván nếu còn thời gian. Điểm và độ chính xác tính theo lượt đầu. Từ bỏ qua được lưu để ôn và không tính điểm.'),
            h('p',null,'Độ chính xác tính theo số từ đúng trên tổng số từ đã chơi, gồm cả từ bỏ qua. Từ bỏ qua không tính lỗi chính tả. Ván dừng sớm, hết giờ hoặc ôn tập không xét kỷ lục.'),
            mode !== 'castle' && h('p', null, 'Hết giờ, ván chơi kết thúc. Khi bằng điểm, người nhanh hơn thắng. Nếu thời gian ngang nhau, độ chính xác quyết định kết quả.')
          )
        )
      ),

      activeTab === 'guest' && h('form', { onSubmit: submitGuest, className: 'vb-tile vb-tile-enter join-card' },
        h('label', { htmlFor: 'guest-name-input' }, 'Tên hiển thị',
          h('input', { id: 'guest-name-input', maxLength: 24, autoFocus: Boolean(initialRoomCode),
            value: guestName, className: 'vb-input', autoComplete: 'nickname',
            placeholder: initialRoomCode ? 'Để trống để dùng tên Player 2' : 'Ví dụ Hoàng Nam',
            onChange: e => { setGuestName(e.target.value); setLocalJoinErr(''); } })),
        h(VB.RoomCode, { value: roomCode, onChange: code => { setRoomCode(code); setLocalJoinErr(''); },
          onRelay: url => {
            if(VB.firebaseConfig)return;
            if (/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(firebaseio\.com|firebasedatabase\.app)\/?$/i.test(url)) {
              if (url.replace(/\/$/, '') === VB.getSavedFirebaseUrl()) return;
              connection.current.open = true;
              setFirebaseUrl(url);
              setLocalJoinErr('Liên kết có địa chỉ Firebase. Kiểm tra và lưu trong phần kết nối bên dưới trước khi vào phòng.');
            }
          } }),
        (localJoinErr || joinError) && h('p', { role: 'alert' }, localJoinErr || joinError),
        h('button', { type: 'submit', className: 'vb-btn-primary', disabled: joiningState === 'connecting' },
          joiningState === 'connecting' ? 'Đang kết nối…' : 'Vào phòng', h(VB.Icon, { name: 'arrowRight' }))),

      !isSoloTab && !VB.firebaseConfig && h('details', { ref: connection, className: 'vb-tile vb-connection' },
        h('summary', null, h(VB.Icon, { name: firebaseUrl ? 'cloud' : 'wifi' }),
          firebaseUrl ? 'Kết nối qua Firebase' : 'Kết nối trực tiếp', h(VB.Icon, { name: 'chevronDown' })),
        h('form', { onSubmit: handleSaveFirebase },
          h('p', null, 'Nếu không thể kết nối trực tiếp, nhập địa chỉ Firebase Realtime Database để đồng bộ phòng qua liên kết mời và mã QR. Xóa địa chỉ rồi lưu để dùng lại kết nối mặc định.'),
          h('input', { type: 'url', className: 'vb-input', value: firebaseUrl,
            'aria-label': 'Địa chỉ Firebase', placeholder: 'https://ten-du-an-default-rtdb.firebaseio.com',
            onChange: e => setFirebaseUrl(e.target.value) }),
          h('button', { type: 'submit', className: 'vb-btn-secondary' }, 'Lưu kết nối'),
          cloudErr && h('p', { role: 'alert' }, cloudErr),
          cloudMsg && h('p', { role: 'status' }, cloudMsg)
        )
      ),
      isHostOrSolo && h('div', { className: 'vb-start' },
        h('p', { role: hostError ? 'alert' : 'status' }, hostError || (words.length
          ? (wordLimit === 'all' ? words.length : Math.min(words.length, wordLimit)) + ' từ · ' +
            (!['flashcards','restaurant'].includes(mode) && timeLimitSec ? timeLimitSec / 60 + ' phút' : 'Không giới hạn thời gian')
          : 'Chọn bộ từ vựng để bắt đầu')),
        h('button', { type: 'submit', form: 'vb-config', className: 'vb-btn-primary' },
          isSoloTab ? 'Bắt đầu chơi' : 'Tạo phòng', h(VB.Icon, { name: 'arrowRight', size: 20 }))
      )
    );
  };
})(window);
