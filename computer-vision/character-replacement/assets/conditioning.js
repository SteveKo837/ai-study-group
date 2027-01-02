(()=>{
  const id=name=>document.getElementById(name);
  const bind=(field,init,update)=>{
    const buttons=[...document.querySelectorAll('[data-'+field+']')];
    function select(v){
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[field]===v)));
      update(v);
    }
    buttons.forEach(b=>b.onclick=()=>select(b.dataset[field]));
    select(init);
  };
  bind('tau','1',value=>{
    const tau=Number(value)*1000;
    id('tau-value').textContent=tau.toLocaleString('en-US');
    id('tau-signal').textContent='第一組頻率用弧度計算，cos('+tau+') ≈ '+Math.cos(tau).toFixed(4)+'，sin('+tau+') ≈ '+Math.sin(tau).toFixed(4)+'。切換 t，時間嵌入收到的數值也會改變。';
    // Illustrative coefficients only. No trained weights are loaded by this page.
    const [s,a]=value==='1'?[.5,.5]:[-.5,.25];
    const out=(1+s)*2+a;
    id('feature-calc').textContent='s = '+s+'　a = '+a+'　　(1 '+(s<0?'−':'+')+' 0.5) × 2 + '+a+' = '+out;
    id('feature-bar').style.width=out*25+'%';
    id('feature-result').textContent=out;
  });
  let proj='Q';
  const slider=id('proj-index');
  const strip=id('proj-strip');
  for(let i=0;i<40;i++)strip.append(document.createElement('i'));
  function draw(){
    const n=Number(slider.value);
    id('proj-demo').style.setProperty('--proj',({Q:'#106c60',K:'#2e5d90',V:'#745391'})[proj]);
    id('proj-number').textContent=n+' / 40';
    id('proj-fan').innerHTML=[1,n===1||n===40?2:n,40].map(i=>
      '<div class="'+(i===n?'selected':'')+'"><b>'+proj+' 第 '+i+' 頭</b><span>5,120 → 128</span><small>獨立權重</small></div>').join('');
    [...strip.children].forEach((e,i)=>e.classList.toggle('selected',i+1===n));
    const fmt=x=>x.toLocaleString('en-US');
    id('proj-explain').textContent=proj+' 的第 '+n+' 頭讀取輸入的全部 5,120 維，算出投影結果的第 '+fmt((n-1)*128+1)+'–'+fmt(n*128)+' 項。上圖選列 3 頭，下方每一格代表一頭的 128 個輸出。'+(proj==='V'?'V 可直接分頭。':'接著整條 '+proj+' 向量一起做 RMSNorm。');
  }
  slider.oninput=draw;
  bind('projection','Q',v=>{proj=v;draw()});
})();
