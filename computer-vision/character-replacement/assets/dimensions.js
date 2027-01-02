'use strict';
{
// Logical shapes for the two recorded Kiara windows. Batch size is always 1.
let windowIndex=0;
const shape=(...dims)=>`<span class="tensor">${[1,...dims].join(' × ')}</span>`;
const spanShape=(...dims)=>`<span class="tensor">${dims.join(' × ')}</span>`;
const arrow=(...values)=>values.join('<span class="tensor-arrow"> → </span>');
function shapeTable(rows,columns=['生成支','動作支']){
  return `<table class="shape-table"><thead><tr><th scope="col">運算</th>${columns.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(([title,g,r=g])=>`<tr><th scope="row">${title}</th><td data-branch="${columns[0]}">${g}</td><td data-branch="${columns[1]}">${r}</td></tr>`).join('')}</tbody></table>`;
}
const shapeLabel=(index)=>index?'續窗 · 第 45–89 幀':'首窗 · 第 0–44 幀';
all('[data-selector]').forEach(el=>{
  el.className='controls shape-switch';
  el.innerHTML=[0,1].map(i=>`<button data-window="${i}">${shapeLabel(i)}</button>`).join('');
});
function traceDimensions(index){
  windowIndex=index;
  document.dispatchEvent(new CustomEvent('shapechange',{detail:index}));
  all('[data-window]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.window===index)));
  const L=index?49:45,M=1+(L-1)/2,T=1+(L-1)/4,G=T+1,P=64*36,Ng=G*P,Nr=T*P;
  const vec=(n,d=5120)=>shape(n,d),heads=n=>shape(n,40,128);
  const latent=(t,c=16)=>shape(c,t,128,72);
  const gen=latent(G),ref=latent(T),hG=vec(Ng),hR=vec(Nr),qG=heads(Ng),qR=heads(Nr);
  const rgb=l=>shape(3,l,1024,576);
  const table=(id,rows,labels)=>{$(`[data-shapes="${id}"]`).innerHTML=shapeTable(rows,labels)};
  const note=(id,s)=>{$(`[data-shapes="${id}"]`).innerHTML=s};
  const pair=(title,fn)=>[title,fn(Ng),fn(Nr)];
  const stream=(title,fn)=>[title,fn(G),fn(T)];
  const layer=+$('#layer').value;
  $('#layer-label').value=`${layer} / 40`;
  $('#layer-readout').innerHTML=`<p><b>${shapeLabel(index)}　·　第 ${layer} 層</b></p>`+
    shapeTable([
      [layer===1?'來自切片投影':`來自第 ${layer-1} 層`,hG,hR],
      ['本層影片注意力',`每個影片時格查 ${Ng+P} 組 K、V`,`送到生成支的 K、V 各為 ${qR}`],
      ['FFN 後輸出',hG,hR],
      ['下一站',layer===40?'速度預測頭':`生成支第 ${layer+1} 層`,layer===40?'動作支結束':`動作支第 ${layer+1} 層`]
    ]);
  table('summary',[
    ['RGB 條件',`立繪 ${rgb(1)}<br>條件影片 ${rgb(L)}`,`原舞 ${rgb(L)}`],
    ['VAE 後的影像條件',gen,ref],
    stream('接上遮罩與狀態',t=>latent(t,36)),
    stream('切片後的特徵圖',t=>shape(5120,t,64,36)),
    ['展平後的序列',hG,hR],
    ['第 1–40 層，逐層輸入 → 輸出',arrow(hG,hG),arrow(hR,hR)],
    ['每步的輸出',`預測速度 ${gen}`,`各層原舞 K、V 各為 ${qR}`],
    ['第六步解碼',`${rgb(L)}<br>保留 45 幀`,'動作支沒有解碼器輸出']
  ]);
  const enc=(title,c,t,h,w)=>[title,shape(c,t,h,w),shape(c,1,h,w)];
  table('encoder',[
    enc('RGB 輸入',3,L,1024,576),
    enc('起始 3D 卷積',96,L,1024,576),
    enc('第 1 組殘差塊 × 2',96,L,1024,576),
    enc('高、寬減半',96,L,512,288),
    enc('第 2 組殘差塊 × 2',192,L,512,288),
    enc('時空下採樣 ①',192,M,256,144),
    enc('第 3 組殘差塊 × 2',384,M,256,144),
    enc('時空下採樣 ②',384,T,128,72),
    enc('第 4 組殘差塊 × 2',384,T,128,72),
    enc('殘差 → 注意力 → 殘差',384,T,128,72),
    enc('VAE 編碼器末層與 1 × 1 × 1 卷積',32,T,128,72),
    enc('拆成兩半，取平均參數 μ',16,T,128,72)
  ],['生成支條件影片／動作支原舞','生成支立繪']);
  note('encode-count',`這一窗依序為 <b>${L} → ${M} → ${T}</b> 個時間位置。生成支的條件影片和動作支的原舞各得到 ${ref}。`);
  table('inputs',[
    ['狀態，16 通道',`當步狀態 ${gen}`,`原舞 ${ref}`],
    stream('遮罩，4 通道',t=>latent(t,4)),
    ['影像條件，16 通道',`立繪與條件影片 ${gen}`,`再填一次原舞 ${ref}`],
    stream('串接，36 通道',t=>latent(t,36))
  ]);
  note('known',index?'續窗第 0 格放立繪，第 1 格對應上一窗第 44 幀，這兩格遮罩為 1。第 2–13 格對應後續灰底，遮罩為 0。':'首窗只有第 0 格的立繪遮罩為 1。第 1–12 格的條件來自 45 幀灰底影片，遮罩為 0。');
  table('patches',[
    stream('卷積輸入',t=>latent(t,36)),
    stream('卷積輸出',t=>shape(5120,t,64,36)),
    stream('時格數 × 每格位置',t=>`${t} × 2304 = ${t*P}`),
    pair('展平後交換維度',n=>arrow(shape(5120,n),vec(n)))
  ]);
  table('conditions',[
    ['時間嵌入','當步刻度 1000t','固定刻度 1'],
    ['正弦、餘弦 → 兩層線性投影',arrow(shape(256),shape(5120),shape(5120))],
    ['時間投影 → 六組調節向量',arrow(shape(1,5120),shape(1,30720),shape(1,6,5120))],
    ['文字來源','main · 外觀','movement · 手勢與節奏'],
    ['UMT5-XXL → 文字投影',arrow(vec(512,4096),vec(512),vec(512))],
    ['CLIP Vision 輸入','角色立繪',index?'原舞第 44 幀':'原舞第 0 幀'],
    ['影像特徵 → 影像投影',arrow(vec(257,1280),vec(257,1280),vec(257))],
    ['影像在前、文字在後',vec(769)]
  ]);
  table('qkv',[
    ['當層輸入 H',hG,hR],
    pair('LayerNorm 與調節後 U',n=>vec(n)),
    pair('Q、K、V 各合併 40 組投影',n=>vec(n)),
    pair('Q、K 經 RMSNorm 後分頭',n=>heads(n)),
    pair('RoPE 後 Q、K 各自尺寸',n=>heads(n)),
    pair('V 直接分頭',n=>heads(n))
  ]);
  table('video',[
    ['查詢 Q','單一影片時格 '+heads(P),'整段原舞 '+qR],
    ['可讀取的 K、V，各自尺寸',heads(Ng+P),qR],
    ['每頭分數，查詢 × 候選',spanShape(P,Ng+P),spanShape(Nr,Nr)],
    ['立繪另算，每頭分數',spanShape(P,Ng),'動作支沒有立繪格'],
    ['每頭輸出',`${spanShape(P,128)}／時格`,spanShape(Nr,128)],
    pair('合併時格與 40 頭',n=>vec(n)),
    pair('輸出投影、閘門與殘差',n=>arrow(vec(n),vec(n)))
  ]);
  note('scores',`每個影片查詢都讀 ${Ng} 個生成位置和同時格的 ${P} 個原舞位置，共 <b>${Ng+P}</b> 個。生成支共做 ${T} 組影片查詢和 1 組立繪查詢，合併後仍有 ${Ng} 個位置。`);
  table('cross',[
    pair('LayerNorm → 重新投影 Q',n=>arrow(vec(n),heads(n))),
    ['文字 K、V 各自尺寸',heads(512)],
    ['影像 K、V 各自尺寸',heads(257)],
    pair('文字分數，每頭',n=>spanShape(n,512)),
    pair('影像分數，每頭',n=>spanShape(n,257)),
    pair('兩路各自乘 V，再合併多頭',n=>arrow(heads(n),vec(n))),
    pair('相加、投影、加回殘差',n=>vec(n))
  ]);
  table('ffn',[
    pair('第二組正規化與調節',n=>vec(n)),
    pair('上投影 → GELU',n=>vec(n,13824)),
    pair('下投影',n=>vec(n)),
    ['閘門與殘差後輸出',hG,hR]
  ]);
  const num=n=>n.toLocaleString('en-US');
  note('velocity',`<small>省略批次軸　·　${G} 個時格，每格 64 × 36 個 patch</small>
  <b>${num(Ng)} 個 token × 64 個速度分量</b>
  <span>↓　每個 patch 展開成 2 × 2 個位置</span>
  <b>16 × ${G} × (64 × 2) × (36 × 2)</b>
  <b>= 16 × ${G} × 128 × 72</b>
  <span>通道 × 時間 × 高 × 寬，重排前後都是 ${num(Ng*64)} 個分量</span>`);
  table('head',[
    ['第 40 層末端',hG,hR],
    ['速度預測頭 · 線性投影',arrow(hG,vec(Ng,64)),'動作支到此結束'],
    ['時格 × patch 列 × patch 欄 × 分量',shape(G,64,36,64),'本層 K、V 已供生成支使用'],
    ['將末軸拆成 1 × 2 × 2 × 16',shape(G,64,36,1,2,2,16),'—'],
    ['通道移到前面，合併時空軸',gen,'—'],
    ['當步狀態 '+math('z_{t_i}')+' 與速度 '+math('v_i'),gen,'—'],
    ['第六步從乾淨估計移除立繪格',arrow(gen,ref),'—']
  ]);
  const dec=(title,before,after)=>[title,before,after];
  const s0=latent(T,384),s1=shape(192,M,256,144),s2=shape(384,M,256,144),s3=shape(192,L,512,288),s4=shape(96,L,1024,576);
  table('decoder',[
    dec('1 × 1 × 1 卷積',ref,ref),
    dec('起始卷積與中間層',ref,s0),
    dec('殘差塊 × 3',s0,s0),
    dec('時空上採樣 ①',s0,s1),
    dec('殘差塊 × 3',s1,s2),
    dec('時空上採樣 ②',s2,s3),
    dec('殘差塊 × 3',s3,s3),
    dec('空間上採樣',s3,s4),
    dec('殘差塊 × 3',s4,s4),
    dec('正規化、SiLU 與輸出卷積',s4,rgb(L)),
    dec('轉成 ComfyUI 影像批次',rgb(L),spanShape(L,1024,576,3)),
    dec('ImageFromBatch',`從索引 ${index} 開始取 45 幀`,spanShape(45,1024,576,3))
  ],['生成支輸入','生成支輸出']);
  note('decode-count',`時間軸依序為 ${T} → ${M} → ${L}，即 1 + 4 × ${T-1} = ${L} 幀。`+(index?'略過開頭的續接幀與末尾 3 個補齊幀，留下第 45–89 幀。':'首窗全部保留，交付第 0–44 幀。'));
  table('cache',[
    ['生成支 40 層',`每層 ${hG}，完整計算`,`換入新的狀態和時間，仍重算全部 40 層`],
    ['動作支每層輸入',`快取 ${hR}`,`讀回 ${hR}`],
    ['原舞 K、V',`各 ${qR}`,`重新投影，各 ${qR}`],
    ['動作支自注意力、交叉注意力與 FFN','都執行，輸出傳給下一層','略過，下一層直接讀取自己的快取']
  ],['第 1 步','第 2–6 步命中時']);
}
all('[data-window]').forEach(b=>b.onclick=()=>{
  const top=b.getBoundingClientRect().top;
  traceDimensions(+b.dataset.window);
  window.scrollBy({top:b.getBoundingClientRect().top-top,behavior:'instant'});
});
$('#layer').oninput=()=>traceDimensions(windowIndex);
all('[data-layer]').forEach(b=>b.onclick=()=>{$('#layer').value=b.dataset.layer;traceDimensions(windowIndex)});
traceDimensions(0);
const corners=['左上','右上','左下','右下'];
const colors=['#087466','#315f9b','#76559b','#b54b24'];
function pickCorner(i){
 all('[data-corner]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.corner===i)));
 $('#velocity-note').textContent=`第 ${16*i+1} 到 ${16*i+16} 個分量，對應${corners[i]}位置的 16 個通道。點另一組看它放在哪裡。`;
}
for(const group of ['groups','patch']){
 const panel=$('#velocity-'+group);
 corners.forEach((name,i)=>{
  const btn=document.createElement('button');
  btn.style.setProperty('--vel',colors[i]);btn.dataset.corner=i;
  btn.innerHTML=(group==='groups'?`${16*i+1}–${16*i+16}`:`${name} · 16 通道`)+'<span aria-hidden="true"></span>';
  btn.onclick=()=>pickCorner(i);panel.append(btn)
 })
}
pickCorner(0);


$('#slot-map').innerHTML=shapeTable([
  ['f = 0','立繪，遮罩 1','沒有立繪格'],
  ['f = 1','生成的第 44 幀，遮罩 1','原舞第 44 幀，遮罩 1'],
  ['f = 2–12','後續灰底的特徵，遮罩 0','原舞第 45–88 幀，遮罩 1'],
  ['f = 13','最後一組灰底特徵，遮罩 0','原舞第 89 幀與 3 幀補齊，遮罩 1']
]);
$('#resume-comparison').innerHTML=shapeTable([
  ['進入 DiT',shape(36,14,128,72),shape(36,13,128,72)],
  ['卷積後',shape(5120,14,64,36),shape(5120,13,64,36)],
  ['展開序列',shape(32256,5120),shape(29952,5120)],
  ['每層 Q、K、V 各自尺寸',shape(32256,40,128),shape(29952,40,128)],
  ['每個查詢的候選位置','影片 34560，立繪 32256','原舞 29952'],
  ['傳出結果','每步速度 '+shape(16,14,128,72),'每層提供原舞 K、V']
]);
$('[data-resume]').addEventListener('click',()=>traceDimensions(1));
const examples=[
  ['Kiara 首窗',0,45,0],
  ['Kiara 續窗',45,45,1],
  ['Mori 首窗',0,40,0],
  ['Mori 續窗',40,40,1],
  ['Mori 切鏡',80,46,0]
];
$('#window-presets').innerHTML=examples.map(([name],i)=>`<button data-preset="${i}">${name}</button>`).join('');
function drawWindow(i){
  const [name,start,count,overlap]=examples[i];
  const size=count+overlap,length=1+4*Math.ceil((size-1)/4);
  const pad=length-size,stop=start+count-1,slots=1+(length-1)/4;
  const frames=Array.from({length},(_,n)=>{
    const state=n<overlap?'overlap':n<size?'retain':'pad';
    const desc=state==='retain'?`保留第 ${start+n-overlap} 幀`:state==='overlap'?'略過續接幀':'捨棄補齊幀';
    return `<i class="${state}" title="解碼索引 ${n} · ${desc}"></i>`;
  }).join('');
  all('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.preset===i)));
  $('#window-example').innerHTML=`
    <p><strong>${name}　／　第 ${start}–${stop} 幀</strong><br>讀原舞第 ${start-overlap}–${stop} 幀，${overlap?`傳入上一窗的第 ${start-1} 幀`:'不傳入上一窗的生成圖'}，offset = ${overlap}。</p>
    <p>${count} 個新幀 ＋ ${overlap} 個續接幀 ＋ ${pad} 個補齊幀 ＝ ${length} 幀</p>
    <div class="window-strip" aria-hidden="true">${frames}</div>
    <div class="window-key">
      ${overlap?`<span class="overlap">索引 0　略過續接幀（第 ${start-1} 幀）</span>`:''}
      <span class="retain">索引 ${overlap}–${size-1}　保留 ${count} 幀</span>
      ${pad?`<span class="pad">索引 ${size}${pad>1?'–'+(length-1):''}　裁掉 ${pad} 個補齊幀</span>`:''}
    </div>
    <p>生成支 ${slots+1} 格（含立繪），動作支 ${slots} 格。去掉立繪後，解碼 ${slots} 格得到 ${length} 幀。</p>
    <p class="result">取解碼索引 ${overlap}–${size-1}　→　輸出第 ${start}–${stop} 幀</p>`;
}
all('[data-preset]').forEach(b=>b.onclick=()=>drawWindow(+b.dataset.preset));
drawWindow(1);

}
