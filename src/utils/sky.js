(function(){
  const VB=window.VB=window.VB||{};
  VB.themes=[
    ['midnight','Midnight','Đêm xanh'],['galaxy','Galaxy','Dải ngân hà'],
    ['sakura','Sakura','Rừng anh đào'],['frost','Frost','Vương quốc băng'],
    ['inferno','Inferno','Núi lửa'],['ocean','Ocean','Đại dương']
  ];
  const themeKey='vb11_theme';
  function applyTheme(id){
    const selected=VB.themes.some(([name])=>name===id)?id:'midnight';
    if(document.documentElement.dataset.theme===selected)return;
    document.documentElement.dataset.theme=selected;
    document.querySelectorAll('sky-picker select').forEach(input=>input.value=selected);
    window.dispatchEvent(new Event('themechange'));
  }
  function restoreTheme(){
    let saved;
    try{saved=JSON.parse(localStorage.getItem(themeKey))}catch{}
    applyTheme(saved);
  }
  VB.setTheme=id=>{
    applyTheme(id);
    try{localStorage.setItem(themeKey,JSON.stringify(document.documentElement.dataset.theme))}catch{}
  };
  restoreTheme();
  window.addEventListener('storage',e=>{if(e.key===themeKey||!e.key)restoreTheme()});
  window.addEventListener('pageshow',restoreTheme);
  customElements.define('sky-picker',class extends HTMLElement{
    connectedCallback(){
      const label=document.createElement('label'),select=document.createElement('select');
      for(const [id,,title] of VB.themes)select.add(new Option(title,id));
      select.value=document.documentElement.dataset.theme;
      select.onchange=()=>VB.setTheme(select.value);
      label.append('Chủ đề',select);
      this.replaceChildren(label);
    }
  });
  function phase(){
    const hour=new Date().getHours();
    return hour<5 || hour>=18?'night':hour<12?'morning':'afternoon';
  }

  function update(){
    const sky=phase();
    if(document.documentElement.dataset.sky!==sky)document.documentElement.dataset.sky=sky;
  }
  // Both pages change at the same clock boundary, regardless of load time.
  function tick(){
    update();
    setTimeout(tick,60000-Date.now()%60000);
  }
  tick();
  document.addEventListener('visibilitychange',update);
  window.addEventListener('pageshow',update);
})();

(function(){
  const labels={auto:'Tự động',rain:'Mưa nhẹ',snow:'Tuyết rơi',leaves:'Lá bay',glow:'Đom đóm',stars:'Sao băng',off:'Tắt'};
  const key='nambattle.weather.v1';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let choice='auto',lastSlot=-1,randomEffect;
  function read(){
    try{const saved=localStorage.getItem(key);choice=Object.hasOwn(labels,saved)?saved:'auto'}catch{}
  }
  function update(){
    const slot=Math.floor(Date.now()/900000);
    if(slot!==lastSlot){
      // A shared sequence prevents two tabs picking different effects at rollover.
      const effects=['rain','snow','leaves','glow','stars'];
      const cycle=Math.floor(slot/effects.length);
      const step=1+((Math.imul(cycle,2654435761)>>>0)%4);
      randomEffect=effects[(slot*step)%effects.length];
      lastSlot=slot;
    }
    const effect=choice==='auto'?(reduced.matches?'off':randomEffect):choice;
    document.querySelectorAll('weather-layer').forEach(layer=>layer.show(effect));
    document.querySelectorAll('weather-picker select').forEach(s=>{
      s.value=choice;
      s.options[0].textContent='Tự động · '+labels[effect];
    });
  }
  class WeatherPicker extends HTMLElement{
    connectedCallback(){
      const label=document.createElement('label'),select=document.createElement('select');
      for(const [value,title] of Object.entries(labels))select.add(new Option(title,value));
      select.onchange=()=>{
        choice=select.value;
        try{localStorage.setItem(key,choice)}catch{}
        update();
      };
      label.append('Thời tiết',select);
      this.replaceChildren(label);
      update();
    }
  }
  class WeatherLayer extends HTMLElement{
    connectedCallback(){this.setAttribute('aria-hidden','true');update()}
    show(effect){
      if(this.dataset.effect===effect)return;
      this.dataset.effect=effect;
      this.replaceChildren();
      const [count,duration]={rain:[48,1.3],snow:[32,10],leaves:[14,9],glow:[25,6],stars:[5,9],off:[0,0]}[effect];
      // Same particle layout and phase across navigation and separate tabs.
      let seed=effect.charCodeAt(0)*313+count;
      const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      const now=Date.now()/1000;
      for(let i=0;i<count;i++){
        const particle=document.createElement('i');
        const speed=duration*(.8+random()*.5);
        particle.style.left=(i+random())*100/count+'%';
        particle.style.top=(effect==='glow'?random()*100:effect==='stars'?random()*40:-8)+'%';
        particle.style.animationDuration=speed+'s';
        particle.style.animationDelay=-((now+random()*speed)%speed)+'s';
        particle.style.scale=.6+random()*.6;
        this.append(particle);
      }
    }
  }
  read();
  customElements.define('weather-layer',WeatherLayer);
  customElements.define('weather-picker',WeatherPicker);
  window.addEventListener('storage',e=>{if(e.key===key||!e.key){read();update()}
});
  document.addEventListener('visibilitychange',update);
  window.addEventListener('pageshow',()=>{read();update()});
  reduced.addEventListener('change',update);
  function nextSlot(){
    update();
    setTimeout(nextSlot,900000-Date.now()%900000);
  }
  nextSlot();
})();
