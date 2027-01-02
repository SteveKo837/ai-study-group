(()=>{
 const el=id=>document.getElementById(id), fmt=n=>n.toLocaleString('en-US');
 let T=12,q='video',f=3,gen=true;
 const S=(a,b)=>fmt(a)+' × '+fmt(b);
 const cell=(lab,val,cl='')=>`<div class="att-cell ${cl}"><small>${lab}</small><b>${val}</b></div>`;
 const calc=(a,op,b,d)=>`<div class="att-calc">${a}<i>${op}</i>${b}<i>=</i>${d}</div>`;
 const step=(title,body)=>`<div class="att-step"><strong>${title}</strong>${body}</div>`;
 const pair=(a,b)=>'<div class="att-pair">'+a+b+'</div>';
 const G=()=> (T+1)*2304;
 function mask(){
  const k=q==='image'?0:f, L=T+1;
  el('att-slot').disabled=q==='image';
  el('att-name').textContent=q==='image'?'立繪':(q==='ref'?'M':'G')+k;
  const label=q==='ref'?'原舞 Q':'生成 Q';
  let html=`<div class="att-mask" style="--n:${L}"><b>${label}</b><b class="att-g">生成支 K</b><b class="att-m">原舞 K</b><span></span>`;
  for(let i=0;i<2*L;i++)html+='<small>'+(i===0?'圖':i===L?'':i%L)+'</small>';
  for(let j=q==='ref'?1:0;j<L;j++){
   const sel=j===k;
   html+='<span class="'+(sel?'focus':'')+'">'+(j===0?'圖':(q==='ref'?'M':'G')+j)+'</span>';
   for(let i=0;i<2*L;i++){
    const color=i===L?'blank':q==='ref'?(i>L?'att-m':'off'):i<L?'att-g':j===i-L?'att-m':'off';
    html+='<i class="'+color+(sel?' focus':'')+'"></i>';
   }
  }
  el('visibility').innerHTML=html+'</div>';
  const [count,why]=q==='video'?[T+2,`G${f} 能讀立繪、G1 到 G${T}，再加 M${f}`]:q==='ref'?[T,`M${f} 能讀 M1 到 M${T}`]:[L,`立繪能讀自己與 G1 到 G${T}`];
  el('att-caption').textContent=why+'。每個查詢共有 '+count+' × 2,304 = '+fmt(count*2304)+' 個候選。單頭分數矩陣為 '+S(2304,count*2304)+'。';
 }
 function time(){
  const n=G(),m=n+2304,a=S(2304,m),h=S(2304,128),z=S(n,5120);
  el('att-gen-f').textContent='G'+f;
  el('ta-trace').innerHTML=
  step('①　沿候選軸串接，K 和 V 各做一次',calc(cell('整窗生成支',S(n,128),'att-g'),'接',cell('原舞 M'+f,h,'att-m'),cell('K、V 各自',S(m,128))))+
  step('②　每個頭算 QKᵀ，除以 √128 後尺寸不變',calc(cell('查詢 G'+f,h,'att-g'),'×',cell('轉置 Kᵀ',S(128,m)),cell('分數 S',a)))+
  step('③　把整列分數轉成權重 A = softmax(S)',`<div class="att-single"><div><b class="att-g">生成 ${fmt(n)}</b><b class="att-m">原舞 2,304</b></div>同一列共 ${fmt(m)} 個權重，總和為 1</div>`)+
  step('④　以權重加總 V，每個查詢得到 128 維',calc(cell('權重 A',a),'×',cell('V',S(m,128)),cell('單頭輸出',h,'att-g')))+
  step('⑤　依時格放回原位，合併 40 頭',`<p>立繪的分數矩陣是 ${S(2304,n)}，也輸出 ${h}。把立繪與 ${T} 個影片時格的結果依序排回，單頭得到 ${S(n,128)}。</p><div class="att-total">${fmt(n)} × 40 × 128　→　${z}</div><p>經輸出投影、乘閘門再加回原輸入，H₁ 仍為 ${z}。原舞自己對整段做注意力，每頭的分數矩陣為 ${S(T*2304,T*2304)}。</p>`);
 }
 function cross(){
  const n=gen?G():T*2304,z=S(n,5120),h=S(n,128);
  const both=fn=>pair(...[512,257].map((k,i)=>fn(k,i?'att-m':'att-t',i?'影像':'文字')));
  el('cross-trace').innerHTML=
  step('①　每個條件各自投影到 5,120 維',both((k,c,l)=>cell(k===512?'UMT5 文字':gen?'CLIP 立繪':'CLIP 原舞首幀',S(k,k===512?4096:1280)+' → '+S(k,5120),c)))+
  step('②　影片產生新 Q，兩路各投影自己的 K、V',`<div class="att-total">H₁　${z}　→　每頭 Q　${h}</div>`+both((k,c,l)=>cell(l+' K、V 各自的單頭尺寸',S(k,128),c)))+
  step('③　每頭用同一份 Q 乘上各自的 Kᵀ，再除以 √128',both((k,c,l)=>cell(l+'分數　QKᵀ / √128',`(${h}) (${S(128,k)})<br>↓<br>${S(n,k)}`,c)))+
  step('④　文字和影像各做一次 softmax',both((k,c,l)=>cell(l+'權重 A　每列 '+k+' 項合計 1',S(n,k),c)))+
  step('⑤　各乘自己的 V，候選數被加總掉',both((k,c,l)=>cell(l+'輸出　softmax(QKᵀ / √128) × V',`(${S(n,k)}) (${S(k,128)})<br>↓<br>${h}`,c)))+
  step('⑥　各合併 40 頭，再逐項相加',calc(cell('文字輸出',z,'att-t'),'+',cell('影像輸出',z,'att-m'),cell('相加結果',z,'att-g'))+`<p>經 5,120 → 5,120 的輸出投影，再加回 H₁。送進 FFN 的 H₂ 仍是 ${z}。</p>`);
 }
 function setFrame(i){
  f=Math.min(T,i);
  for(const name of ['att-slot','att-gen-slot']){el(name).max=T;el(name).value=f}
  mask();time();
 }
 for(const name of ['att-slot','att-gen-slot'])el(name).oninput=e=>setFrame(+e.target.value);
 function bind(name,init,cb){
  const buttons=document.querySelectorAll('[data-'+name+']');
  function choose(val){buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[name]===val)));cb(val)}
  buttons.forEach(b=>b.onclick=()=>choose(b.dataset[name]));choose(init);
 }
 bind('q','video',v=>{q=v;mask()});
 bind('xbranch','gen',v=>{gen=v==='gen';cross()});
 document.addEventListener('shapechange',e=>{T=e.detail?13:12;setFrame(f);cross()});
 setFrame(f);
})();
