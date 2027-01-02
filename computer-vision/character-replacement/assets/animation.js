(()=>{
'use strict';
// The chapter clock is shared by the interactive canvas and the silent film.
const root=document.getElementById('map-player');
const get=id=>root.querySelector('#fm-'+id);
const canvas=get('canvas'), c=canvas.getContext('2d',{alpha:false});
const ink='#173539', green='#087466',blue='#315f9b',orange='#b54b24',gold='#db8939',slate='#486568',purple='#76559b',line='#cbdcd9',white='#ffffff';
const bg='#f4f8f7',mint='#e4f3ec',sky='#e7effa';
const X=1042,left=786,right=1298;
const background=['architecture.png','portrait.png','drive-0000.jpg','drive-0045.jpg','generated-0000.jpg','generated-0045.jpg','continue-gen.png'];
const art=background.map(file=>{const img=new Image();img.src='./assets/'+file;return img});
const clamp=x=>Math.min(1,Math.max(0,x));
const lerp=(a,b,u)=>a+(b-a)*u;
const smooth=u=>{u=clamp(u);return u*u*(3-2*u)};
const digits=n=>n.toLocaleString('en-US');
const num=n=>String(n).padStart(2,'0');
const duration=6;
const scenes=[
 ['輸入','一張立繪，兩條特徵路徑',[20,4,970,195]],
 ['VAE','VAE 如何壓縮時間軸？',[190,233,555,81]],
 ['時間軸','生成支多出一格立繪',[218,303,395,119]],
 ['通道','把狀態、遮罩和條件疊在一起',[258,369,290,60]],
 ['切片','一個 patch 會讀取全部 36 個通道',[245,419,485,75]],
 ['展平','把每個時格的網格排成序列',[208,416,556,77]],
 ['Q、K、V','每個頭都讀取完整的 5,120 維',[218,479,537,55]],
 ['RoPE','同一拍，兩支的空間編號分開',[220,529,530,81]],
 ['時格範圍','生成支跨時格，原舞只接同一拍',[210,616,551,51]],
 ['拼接 K、V','整窗生成特徵接上原舞第 3 格',[210,616,551,51]],
 ['共同權重','生成支與原舞一起做 softmax',[210,616,551,51]],
 ['合併時格','各時格的輸出如何拼回整窗？',[210,616,551,51]],
 ['交叉注意力','影片提供新 Q，文字與立繪提供 K、V',[205,665,562,51]],
 ['Softmax 範圍','一個框內的候選一起做 softmax',[206,618,560,99]],
 ['輸出相加','為什麼兩路的輸出可以相加？',[205,665,562,51]],
 ['FFN','逐個位置擴維，再投影回來',[206,420,560,304]],
 ['40 層','每層都更新內容，保留序列長度',[203,423,572,451]],
 ['速度預測頭','一個 token 為何預測 64 個速度分量？',[208,794,549,90]],
 ['速度重排','把每塊的速度放回原來的位置',[208,794,549,90]],
 ['估計終點','為什麼 t = 1 時仍可能猜錯？',[206,419,559,458]],
 ['時間排程','第二步的 0.9617 怎麼來？',[206,419,559,458]],
 ['重新加噪','乾淨估計怎麼變成第二步的輸入？',[206,419,559,458]],
 ['六步更新','追蹤同一個 latent 分量',[206,419,559,458]],
 ['解碼','移除立繪格，解碼後只保留新幀',[202,875,564,234]]
];
const total=duration*scenes.length;
let win=0,L,T,G,Ng,Nr,Z,R,A,B;
function setWindow(v){
 win=+v;L=win?49:45;T=(L-1)/4+1;G=T+1;
 Ng=G*2304;Nr=T*2304;Z=digits(Ng);R=digits(Nr);
 A=art[2+win];B=art[4+win];
}
function box(x,y,w,h,color,r=0,stroke=null,sz=1){
 c.beginPath();c.roundRect(x,y,w,h,r);
 if(color){c.fillStyle=color;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=sz;c.stroke()}
}
function text(s,x,y,size=30,clr=ink,bold=500,limit=970,align='center'){
 c.font=`${bold} ${size}px "PingFang TC","Microsoft JhengHei","Noto Sans CJK TC",sans-serif`;
 c.textBaseline='middle';c.textAlign=align;c.fillStyle=clr;
 c.fillText(String(s),x,y,limit);
}
function segment(x,y,x2,y2,col=line,w=2){
 c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
function circle(x,y,r,col){c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=col;c.fill()}
function arrow(x,y,u,v,col=slate,w=4){
 const a=Math.atan2(v-y,u-x);
 segment(x,y,u-11*Math.cos(a),v-11*Math.sin(a),col,w);
 c.save();c.translate(u,v);c.rotate(a);c.fillStyle=col;c.beginPath();c.moveTo(0,0);c.lineTo(-16,-9);c.lineTo(-16,9);c.fill();c.restore();
}
function opacity(alpha,fn){c.save();c.globalAlpha*=clamp(alpha);fn();c.restore()}
function flow(x,y,u,v,p,col=gold){
 arrow(x,y,u,v,col,3);
 circle(lerp(x,u,p),lerp(y,v,p),7,col)
}
function frame(img,x,y,h,n=0){
 const w=h*9/16;
 c.save();c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,7);c.clip();
 if(img===A||img===B)c.drawImage(img,270*n,0,270,480,x-w/2,y-h/2,w,h);
 else c.drawImage(img,x-w/2,y-h/2,w,h);
 c.restore();
}
function tiles(x,y,w,h,cols,rows,color,selected=-1,hi=gold){
 const dx=w/cols,dy=h/rows;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const n=j*cols+i;
  opacity(n===selected?1:.22+.68*((n*17+11*j+3)%23)/22,()=>box(x+i*dx,y+j*dy,dx-2,dy-2,n===selected?hi:color,2))
 }
}
function chip(x,y,w,h,label,col,size=27){
 box(x-w/2,y-h/2,w,h,col,7);text(label,x,y+1,size,white,600,w-10)
}
function lanes(g='生成支',r='動作支'){
 segment(1042,170,1042,648,line,2);
 text(g,left,182,31,green,650,472);text(r,right,182,31,blue,650,472);
}
function answer(s,y=690,size=35,col=ink){text(s,X,y,size,col,650,980)}
function detail(a,b){
 if(get('alt').dataset.id!==scene+'-'+win){
  get('alt').dataset.id=scene+'-'+win;
  get('alt').textContent=a+' '+b
 }
 box(0,753,1600,147,ink);
 text(a,54,796,34,white,600,1495,'left');
 text(b,54,852,30,'#c3e2d8',450,1495,'left')
}
function base(k,p){
 const [name,title,focus]=scenes[k];
 box(0,0,1600,900,bg);
 box(0,0,1600,111,white);
 text('WAN-ANIMATE-2',42,39,24,green,700,460,'left');
 text(`${win?'Kiara  續窗':'Kiara  首窗'}    /    ${k===1?'條件影片與原舞':L+' 幀輸入'}`,42,78,25,slate,550,450,'left');
 text(`${num(k+1)} / ${scenes.length}`,538,57,29,green,700,134,'left');
 text(k===1?`VAE 把 ${L} 幀壓成 ${T} 個時間格`:title,692,56,43,ink,650,875,'left');
 for(let j=0;j<scenes.length;j++){
  const stride=1600/scenes.length;
  box(j*stride,111,stride-4,7,'#d6e2df');
  if(j<=k)box(j*stride,111,(j<k?1:p)*(stride-4),7,green)
 }
 box(24,140,476,591,white,10,line);
 const f=.459,ox=31,oy=156;
 c.drawImage(art[0],0,0,1008,1118,ox,oy,1008*f,1118*f);
 const [x,y,w,h]=focus.map(v=>v*f);
 c.save();c.fillStyle='rgba(248,250,251,.52)';c.beginPath();c.rect(ox,oy,1008*f,1118*f);c.rect(ox+x,oy+y,w,h);c.fill('evenodd');c.restore();
 box(ox+x,oy+y,w,h,'rgba(235,151,45,.065)',5,'#cc5b1c',4);
 text('Figure 1   /   '+name,262,698,24,ink,600,438);
}
const noise=document.createElement('canvas');noise.width=144;noise.height=256;
const ctx=noise.getContext('2d');
let seed=79;
for(let j=0;j<256;j+=2)for(let i=0;i<144;i+=2){
 seed=seed*16807%2147483647;
 const v=65+Math.round(148*seed/2147483647);ctx.fillStyle=`rgb(${v-7},${v+3},${v})`;ctx.fillRect(i,j,2,2)
}
function rotation(x,y,angle,col){
 c.beginPath();c.arc(x,y,88,0,2*Math.PI);c.strokeStyle=line;c.lineWidth=3;c.stroke();
 segment(x-100,y,x+100,y);segment(x,y-100,x,y+100);
 arrow(x,y,x+88*Math.cos(angle),y-88*Math.sin(angle),col,6);circle(x,y,5,col);
}
function row(x,y,n,w,h,col,hot=-1,first=false){
 const start=x-n*w/2;
 for(let j=0;j<n;j++){
  box(start+j*w+2,y-h/2,w-4,h,j===hot?gold:first&&j===0?purple:col,4);
  if(w>=30)text(first&&j===0?'圖':first?j:j+1,start+(j+.5)*w,y,19,white,600,w-4)
 }
}

// One outlined region corresponds to one softmax along the keys, for one query and head.
function scopeFigure(ctx,p,compact=false){
 const w=compact?600:1020,h=compact?860:610;
 const label=(v,x,y,sz,col=ink,limit=w,align='center')=>{
  ctx.fillStyle=col;ctx.font='600 '+sz+'px "PingFang TC","Microsoft JhengHei",sans-serif';
  ctx.textBaseline='middle';ctx.textAlign=align;ctx.fillText(v,x,y,limit)
 };
 const rect=(x,y,width,height,col,r=4,edge=null)=>{
  ctx.beginPath();ctx.roundRect(x,y,width,height,r);
  if(col){ctx.fillStyle=col;ctx.fill()}
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=3;ctx.stroke()}
 };
 const path=(pts,col=slate,lw=3)=>{
  ctx.beginPath();pts.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.stroke()
 };
 const arrowAt=(x,y)=>path([[x-10,y-10],[x,y],[x+10,y-10]]);
 const prog=(a,b)=>smooth((p-a)/(b-a));
 const band=(x,y,width,n,col,z,joint=false)=>{
  rect(x,y,width,66,white,10,ink);
  const dx=(width-16)/n;
  for(let i=0;i<n;i++){
   const color=joint&&i===n-1?blue:col;
   ctx.globalAlpha=.3+.7*clamp(z*n-i+.2);
   rect(x+9+i*dx,y+9,dx-2,48,color,3);
  }
  ctx.globalAlpha=1;
  if(z>0&&z<1){
   const a=x+8+(width-16)*z;
   path([[a,y-5],[a,y+71]],orange,5);
  }
 };
 const mid=w/2, n=digits(Ng+2304);
 rect(0,0,w,h,bg);
 label('Time-aware　生成與原舞一起算',mid,30,compact?30:32);
 const start=compact?25:111,end=w-start,len=end-start,y=compact?137:101;
 const blueCenter=end-8-(len-16)/(G+1)/2;
 const bl=end-(compact?85:73);
 label('生成支 '+Z,start+len*.37,y-36,compact?28:29,green);
 label('原舞 2,304',bl,y-36,compact?25:28,blue);
 path([[bl,y-19],[blueCenter,y-4]],blue,2);
 band(start,y,len,G+1,green,prog(.02,.36),true);
 label(n+' 個候選一起做 1 次 softmax',mid,y+107,compact?28:32,ink);
 const sep=compact?300:252;
 path([[18,sep],[w-18,sep]],line,2);
 label('Cross-attention　文字與影像分開算',mid,sep+39,compact?29:32);
 const qY=sep+99;
 rect(mid-118,qY-25,236,50,ink,8);
 label('同一份新 Q',mid,qY,27,white);
 const cy=compact?[qY+113,qY+320]:[qY+103,qY+103];
 for(let i=0;i<2;i++){
  const col=i?blue:purple, count=i?257:512;
  const x=compact?mid+23:(i?755:265),by=cy[i],width=compact?460:430;
  if(compact){
   path([[mid-118,qY],[32,qY],[32,by+33],[x-width/2-8,by+33]]);
   const tip=x-width/2-8;
   path([[tip-10,by+23],[tip,by+33],[tip-10,by+43]]);
  }else{
   path([[mid+(i?118:-118),qY],[x,qY],[x,by-59]]);
   arrowAt(x,by-59);
  }
  label((i?'影像':'文字')+'　'+count+' 個候選',x,by-29,28,col);
  band(x-width/2,by,width,i?9:18,col,i?prog(.65,.88):prog(.39,.62));
  label('獨立做 1 次 softmax',x,by+100,28,col);
  label('權重尺寸　'+Z+' × '+count,x,by+137,24,slate);
 }
}

const drawSteps=[
 (p,u)=>{
  const vals=[[702,'狀態 zₜ',noise,'從高斯雜訊開始',green],[1042,'角色立繪',art[1],'指定外觀',purple],[1382,'原舞影片',A,'提供動作',blue]];
  for(let i=0;i<3;i++){
   const [x,t,img,sub,col]=vals[i];
   text(t,x,186,33,col,650);
   const count=i===1?1:4;
   for(let j=count-1;j>=0;j--){
    const d=j*lerp(4,23,u(.02,.45));
    frame(img,x+d-((count-1)*10),376-d*.46,264,Math.min(4,j+1))
   }
   text(sub,x,550,27,slate,500,308);
   flow(x,580,i===1?912:x,621,p*2%1,col);
  }
  chip(822,663,489,65,'生成支  ·  畫出新角色',green,30);
  chip(1382,663,335,65,'動作支  ·  讀原舞',blue,29);
  detail('從 Figure 1 看推論。生成支由雜訊起步，動作支保留原舞的每一拍。','論文左上方的乾淨目標影片用於訓練。推論時已知的是立繪、原舞和提示詞。')
 },
 (p,u)=>{
  const m=1+(L-1)/2;
  const ys=[280,422,564],ns=[L,m,T],pitch=790/(L-1);
  const center=(i,j)=>j===0?731:761+(j-.5)*pitch*2**i;
  const progress=[1,u(.09,.39),u(.46,.76)];
  const colors=[slate,blue,green];
  const labels=['輸入影格','第一次減半','第二次減半'];
  text('首幀',731,185,26,purple,650);
  text(`其餘 ${L-1} 幀，時間長度每次減半`,1150,185,31,ink,600);
  segment(731,208,731,244,purple,3);
  for(let i=0;i<3;i++){
   const y=ys[i],col=colors[i],t=progress[i];
   text(labels[i],614,y-23,24,slate,550,151);
   text(ns[i]+(i?' 格':' 幀'),614,y+18,36,col,700,153);
   for(let j=0;j<ns[i];j++){
    const x=center(i,j),w=j===0?34:pitch*2**i-3;
    const color=j===0?purple:col;
    if(i){
     for(const prev of j?[2*j-1,2*j]:[0]){
      const x0=center(i-1,prev),y0=ys[i-1]+27;
      segment(x0,y0,x,y-27,line,2);
      const dx=lerp(x0,x,t),dy=lerp(y0,y-27,t);
      segment(x0,y0,dx,dy,color,2);
      if(t>0&&t<1)circle(dx,dy,5,color)
     }
    }
    box(x-w/2,y-24,w,48,'#e4ecec',4);
    opacity(t,()=>box(x-w/2,y-24,w,48,color,4));
    if(i===2)text(j+1,x,y+1,23,t>.62?white:slate,600);
   }
  }
  answer(`1 + (${L} − 1) ÷ 4 = ${T} 個時間格`,638,38,green);
  text("高 × 寬　1,024 × 576  →  512 × 288  →  256 × 144  →  128 × 72",X,706,29,slate,550);
  detail(`紫色的首幀獨立保留。其餘 ${L-1} 幀先縮成 ${m-1} 格，再縮成 ${T-1} 格。`,
   `高、寬各減半三次。兩支影片各輸出 16 × ${T} × 128 × 72（通道 × 時間 × 高 × 寬）。`)
 },
 (p,u)=>{
  text('沿時間軸串接',X,173,31,slate,600);
  const w=60,base=X-(G-1)*w/2;
  frame(art[1],base,260,111);
  text('立繪佔第 0 格',X,248,32,purple,650);
  const dy=lerp(0,75,u(.08,.48));
  chip(base,315+dy,53,55,'圖',purple,22);
  for(let j=1;j<G;j++){
   const x=base+w*j,hi=j===1&&win;
   box(x-26,363,52,54,hi?gold:green,5);
   text(j,x,391,24,white,600);
   box(x-26,507,52,54,blue,5);
   text(j,x,535,24,white,600);
   opacity(u(.45+j*.012,.56+j*.012),()=>segment(x,425,x,498,'#81aba3',3))
  }
  text(`生成支 · 1 + ${T} = ${G} 格`,X,324,29,green,600);
  text(`動作支 · ${T} 格`,X,607,29,blue,600);
  answer(`時間格數相差 1，影片部分逐格對齊`,688,32);
  detail(win?'續窗第 1 格是上一窗的續接幀。後續格對應灰底，原舞則從同一拍開始。':'首窗的生成支先放一格立繪，後面接灰底條件影片。動作支只放原舞。',`生成支 16 × ${G} × 128 × 72　　動作支 16 × ${T} × 128 × 72`)
 },
 (p,u)=>{
  lanes();
  for(const [x,col,n,labs] of [[left,green,G,['狀態 zₜ','遮罩','立繪與條件影片']],[right,blue,T,['原舞特徵','全 1','同一份原舞特徵']]]){
   const gap=lerp(34,2,u(.2,.65));
   const sizes=[110,44,110];
   let y=394-132-gap;
   sizes.forEach((h,i)=>{
    const cc=[col,gold,x===left?purple:col][i];
    box(x-195,y,390,h,cc,5);text([16,4,16][i],x-143,y+h/2,31,white,700);
    text(labs[i],x+45,y+h/2,25,white,550,272);
    y+=h+gap;
   });
   text("C 通道 × T 時間 × H 高 × W 寬",x,559,23,slate,550);
   text(`36 × ${n} × 128 × 72`,x,605,31,col,650);
  }
  answer('16 + 4 + 16 = 36 個通道',685);
  detail('這次沿通道疊加，時間、高、寬都不動。兩支因此能共用同一個切片卷積。',win?'生成支的立繪與尾幀兩格遮罩為 1。動作支全程已知，所以遮罩全為 1。':'生成支只有立繪那一格的遮罩為 1。動作支每一格都已知。')
 },
 (p,u)=>{
  // Keep time outside the axonometric C × H × W view.
  text('輸入順序　C 通道 × T 時間 × H 高 × W 寬',X,158,28,slate,600);
  text(`生成支　36 × ${G} × 128 × 72`,left,211,31,green,650);
  text(`動作支　36 × ${T} × 128 × 72`,right,211,31,blue,650);
  segment(540,244,1544,244,line);
  const face=(pts,fill,stroke)=>{
   c.beginPath();
   pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
   c.closePath(); c.fillStyle=fill;c.fill();
   c.lineWidth=2;c.strokeStyle=stroke;c.stroke()
  };
  function volume(x,y,w,h,dx,dy,patch){
   const edge=patch?'#a24622':'#236960';
   const side=patch?'#dc873a':'#5ca99b',top=patch?'#ffc576':'#a5dacc';
   face([[x,y],[x+dx,y-dy],[x+w+dx,y-dy],[x+w,y]],top,edge);
   face([[x+w,y],[x+w+dx,y-dy],[x+w+dx,y+h-dy],[x+w,y+h]],side,edge);
   for(let j=1;j<36;j++){
    const a=x+dx*j/36,b=y-dy*j/36;
    const stroke=j===16||j===20?edge:'rgba(255,255,255,.48)';
    segment(a,b,a+w,b,stroke,1);segment(a+w,b,a+w,b+h,stroke,1)
   }
   box(x,y,w,h,patch?'#ffdfab':'#d4eee8',0,edge,2);
   if(patch){
    segment(x+w/2,y,x+w/2+dx,y-dy,edge,2);
    segment(x+w,y+h/2,x+w+dx,y+h/2-dy,edge,2);
    segment(x+w/2,y,x+w/2,y+h,edge,2);
    segment(x,y+h/2,x+w,y+h/2,edge,2);
   }
  }
  const d=82+26*u(0,.17);
  volume(626,363,144,256,d,d*.53,false);
  // 72 columns, 128 rows. The highlighted patch spans 2 × 2 cells.
  for(let i=1;i<72;i++)segment(626+2*i,363,626+2*i,619,'#b6ded5',.65);
  for(let i=1;i<128;i++)segment(626,363+2*i,770,363+2*i,'#b6ded5',.65);
  text('C = 36 通道',759,277,30,green,700);
  segment(606,363,606,619,slate,2);
  for(const y of [363,619])segment(598,y,614,y,slate,2);
  text('高 H',559,468,25,slate,600);text('128',559,504,29,ink,650);
  text('寬 W = 72',698,650,27,ink,600);
  const z=u(.11,.48);
  box(718,451,4,4,orange);
  c.beginPath();c.arc(720,453,13,0,Math.PI*2);c.strokeStyle=orange;c.lineWidth=3;c.stroke();
  c.save();c.setLineDash([7,7]);
  segment(733,449,965,386,orange,2);segment(733,457,965,558,orange,2);
  c.restore();
  const x=lerp(718,965,z),y=lerp(451,386,z),w=lerp(4,172,z);
  if(z<1)opacity(.28*(1-z),()=>volume(965,386,172,172,86,49,true));
  if(z>0)volume(x,y,w,w,86*z,49*z,true);
  text('2 × 2 個位置',1094,292,30,orange,650);
  opacity(u(.30,.50),()=>{
   for(let i=0;i<4;i++)text('36',x+(i%2+.5)*w/2,y+(Math.floor(i/2)+.5)*w/2,32,orange,700);
  });
  text('每個位置有 36 個通道',1094,606,26,slate,550);
  text('4 × 36 = 144',1094,650,31,orange,700);
  text('1 個 token',1462,292,30,green,650);
  text('Conv3D',1306,397,25,ink,650);
  flow(1242,439,1370,439,u(.52,.75),green);
  for(let j=0;j<12;j++){
   const t=u(.60+j*.014,.77+j*.014);
   box(1393,340+j*19,137,15,'#d7e8e3',3);
   if(t>0)box(1393,340+j*19,137*t,15,j%3===0?'#52a18e':green,3)
  }
  text('5,120 維',1462,608,31,green,700);
  answer('高　128 ÷ 2 = 64　　　　寬　72 ÷ 2 = 36',711,31);
  detail('固定一個時格。卷積核與步幅都是 1 × 2 × 2，每個 patch 的 144 個數經 5,120 個濾波器投影成一個 token。',
   `輸出（C × T × H × W）　生成支 5,120 × ${G} × 64 × 36　　 動作支 5,120 × ${T} × 64 × 36`)
 },
 (p,u)=>{
  text('每個時格有 64 × 36 = 2,304 個位置',X,179,33,ink,620);
  for(let n=0;n<32;n++){
   const i=n%8,j=Math.floor(n/8),t=u(.09,.47),v=u(.48,.78);
   const x=lerp(X-208+i*52,X-448+28*n,t),y=lerp(231+j*52,397,v);
   box(x,y,lerp(49,24,t),lerp(48,68,v),[green,'#47a38f',blue,'#7297bc'][j],3)
  }
  opacity(u(.77,.93),()=>text('每一格的 2,304 個 token 依序排好，特徵維度不變。',X,310,30,slate,500));
  text(`生成支　${G} × 2,304 = ${Z}`,X,539,34,green,650);
  text(`動作支　${T} × 2,304 = ${R}`,X,602,34,blue,650);
  answer('網格 → 序列　N × 5,120',689);
  detail('依照時格、列、欄的順序攤平網格。動畫只取一小塊，顏色標示原本的列。',`生成支有 ${Z} 個 token，動作支有 ${R} 個。多出的 2,304 個就是立繪。`)
 }
];

drawSteps.push(
 (p,u)=>{
  text('生成支刻度',627,180,28,slate,600);
  text('時間嵌入與本層參數',904,180,26,slate,600);
  text('逐項縮放與平移',1326,180,26,slate,600);
  chip(627,245,143,70,'1,000 t',blue,30);
  flow(713,245,789,245,u(.01,.12),blue);
  chip(906,245,201,70,'s(t) 和 a(t)',blue,30);
  flow(1023,245,1100,245,u(.12,.21),blue);
  chip(1325,245,418,70,'(1 + s) ⊙ LN(H) + a',ink,32);
  segment(1325,280,1325,312,ink,3);
  box(545,311,994,63,ink,7);
  text('同一個 token 的完整輸入 u　·　5,120 維',X,342,31,white,600);
  for(let i=0;i<3;i++){
   const x=X+(i-1)*342,cl=[green,orange,purple][i];
   flow(x,375,x,426,u(.22,.35),cl);
   text(['Q　查詢','K　比對','V　內容'][i],x,453,30,cl,700);
   text('40 組  5,120 → 128',x,499,26,ink,600);
   for(let j=0;j<40;j++){
    const xx=x+(j-19.5)*7.4;
    const t=u(.38+.12*j/39,.61+.12*j/39);
    segment(x,524,xx,573,line,1);
    if(t>0)segment(x,524,lerp(x,xx,t),524+49*t,cl,1.2);
    box(xx-2.9,579,5.8,42,line,1);
    opacity(u(.59+.12*j/39,.73+.12*j/39),()=>box(xx-2.9,579,5.8,42,cl,1));
   }
   text('40 頭 × 128 維',x,664,30,cl,650);
  }
  text('每條色帶代表一個頭的 128 個輸出',X,718,25,slate,550);
  detail('每個頭都用自己的權重讀取完整的 5,120 維。Q、K、V 各把 40 組投影合併成一個線性層。',
   `Q、K 各自對 5,120 維做 RMSNorm 再分頭，V 直接分頭。生成支 ${Z} 個 token，動作支 ${R} 個。`)
 },
 (p,u)=>{
  const shifted=p>=.34;
  const off=shifted?36:0;
  text('同一拍 · 第 18 列 · 畫面第 17 欄',X,183,32,ink,650);
  for(let i=0;i<2;i++){
   const cx=i?right:left,col=i?blue:green,base=i?off:0;
   text(i?'動作支（原舞）':'生成支',cx,255,32,col,650);
   text('編碼欄 '+base+'–'+(base+35),cx,316,29,col,600);
   for(let j=0;j<36;j++)for(let k=0;k<11;k++){
    const x=cx-216+j*12,y=359+12*k;
    opacity(k===5&&j===17?1:k===5||j===17?.48:.14,()=>box(x,y,11,11,col,1));
   }
   box(cx-22,409,31,31,null,16,col,4);
   text('(1, 18, '+(17+base)+')',cx,555,39,col,650);
  }
  answer(shifted?'原舞欄號 17 ＋ 36 ＝ 53':'若都從 0 編號，兩支的座標會重疊',661,35);
  detail('兩支的影片時格都從 1 開始。這段影片每排有 36 個 patch，原舞的欄號就加 36。','時間和列號相同，欄號分開。RoPE 用這三個座標旋轉 Q 和 K，讓相對位置影響分數。')
 },
 (p,u)=>{
  const w=920/(G*2),h=371/G,x0=625,y0=257;
  const f=1+Math.round(u(.05,.57)*2);
  text('生成支 K　立繪與所有時格',855,173,29,green,650);
  text('動作支 K　只取同一格',1325,173,29,blue,650);
  text('Q',575,225,25,slate,700);
  for(let i=0;i<2*G;i++)if(i!==G)text(i?i%G:'圖',x0+(i+.5)*w,225,21,i<G?green:blue,600);
  for(let j=0;j<G;j++){
   const y=y0+j*h;
   text(j?'G'+j:'圖',575,y+h/2,22,j===f?orange:slate,600);
   for(let i=0;i<2*G;i++)if(i!==G){
    const yes=i<G||i-G===j;
    const col=!yes?'#e2ebe9':i<G?green:blue;
    opacity(j===f||!yes?1:.4,()=>box(x0+i*w,y,w-3,h-3,col,2));
   }
   if(j===f)box(x0-4,y-2,924,h+1,null,3,orange,4)
  }
  answer(`G${f} 查詢　→　立繪、G1 到 G${T}，再加 M${f}`,686,32);
  detail('橘框標出查詢的時格。綠色涵蓋整窗，連後面的時格也能看見。藍色只開放同一拍的原舞。',
   '每小格代表 2,304 × 2,304 次配對。立繪只讀生成支。原舞另做整窗自注意力，只讀原舞。')
 },
 (p,u)=>{
  const m=digits(Ng+2304);
  text('第 3 格 · 一個頭 · 每個位置有 128 維',X,171,32,ink,650);
  chip(X,244,753,61,'影片查詢 Q₃　2,304 × 128',ink,31);
  for(const [i,x] of [left,right].entries()){
   text(i?'V　帶回內容':'K　用來比對',x,330,30,ink,650);
   chip(x,407,454,70,`整窗生成　${Z} × 128`,green,27);
   const y=lerp(535,481,u(.08,.5));
   chip(x,y,454,70,'原舞 M3　2,304 × 128',blue,27);
   opacity(u(.44,.72),()=>{
    box(x-233,366,466,156,null,8,ink,3);
    flow(x,532,x,581,u(.53,.78),slate);
    text(`${m} × 128`,x,618,34,ink,650)
   })
  }
  answer(`沿候選軸拼接　${Z} + 2,304 = ${m}`,697,32);
  detail('保留整窗的 K、V，在尾端接上當前時格的原舞 K、V。切換查詢時格，只需換掉藍色部分。','這裡只切出第 3 格的 Q。原舞張量從 0 開始編號，所以 M3 對應索引 2。')
 },
 (p,u)=>{
  const m=digits(Ng+2304);
  const eq=(y,labels,shapes,t)=>{
   for(let i=0;i<3;i++){
    const x=696+i*346;
    text(labels[i],x,y,27,slate,600);
    chip(x,y+63,288,64,shapes[i],i===2?green:ink,29);
    if(i!==2)text(i?'=':'×',x+173,y+61,36,slate,600)
   }
   const x=550+980*t; segment(550,y+104,x,y+104,orange,4);
  };
  eq(169,['Q₃','Kᵀ','內積 Q₃ Kᵀ'],['2,304 × 128',`128 × ${m}`,`2,304 × ${m}`],u(0,.28));
  text('權重 A = softmax(Q₃ Kᵀ / √128)',X,320,30,ink,600);
  const a=564,w=954;
  for(let i=0;i<4;i++){
   const y=355+i*20;
   for(let j=0;j<G+1;j++){
    const xx=a+j*w/(G+1);
    opacity(i===1?1:.32,()=>box(xx,y,w/(G+1)-3,16,j<G?green:blue,2));
   }
  }
  const sweep=u(.22,.58);
  box(a-4,371,(w+5)*sweep,24,null,3,orange,3);
  text(`A 的每列共有 ${m} 個權重，綠色與藍色合計 1`,X,462,28,ink,600);
  eq(528,['權重 A','V','單頭輸出'],[`2,304 × ${m}`,`${m} × 128`,'2,304 × 128'],u(.58,.9));
  answer('候選軸加總掉，查詢位置保留',694,30);
  detail('每一列是一個查詢。生成支與原舞的分數排在同一列，一起做 softmax。',`用 A 加權讀取 V。${m} 個候選各提供 128 維，最後每個查詢只帶回一個 128 維向量。`)
 },
 (p,u)=>{
  text('每個時格、每個頭都輸出 2,304 × 128',X,175,33,ink,650);
  const w=65;
  for(let j=0;j<G;j++){
   const x=X+(j-(G-1)/2)*w;
   const t=u(.02+j*.018,.2+j*.018);
   chip(x,267-35*(1-t),58,58,j||'圖',j?green:purple,24);
   opacity(t,()=>segment(x,306,x,349,line,4));
  }
  chip(X,383,910,67,`依序排回 ${G} 格　→　每頭 ${Z} × 128`,green,30);
  for(let j=0;j<40;j++){
   const t=u(.32+j*.006,.54+j*.006);
   const x=X+(j-19.5)*23;
   box(x-10,459,20,58,line,3);
   if(t>0)box(x-10,459,20,58*t,green,3);
  }
  text(`${Z} × 40 × 128　→　${Z} × 5,120`,X,566,35,ink,650);
  flow(X,597,X,640,u(.68,.88),slate);
  answer(`輸出投影、閘門與殘差　H₁ 尺寸 ${Z} × 5,120`,686,31);
  detail(`立繪只讀生成支，單頭分數是 2,304 × ${Z}。乘 V 後的尺寸和每個影片時格相同。`,
   `整窗輸出保留 ${Z} 個位置。每頭 128 維，合併 40 頭，下一段會用這個 H₁ 重新產生 Q。`)
 },
 (p,u)=>{
  text('Cross-attention　從更新後的影片重新算 Q',X,176,31,ink,650);
  chip(X,250,960,68,`H₁　${Z} × 5,120　→　單頭 Q　${Z} × 128`,ink,31);
  for(const [x,cl,n,label,d] of [[left,purple,512,'UMT5 文字','4,096'],[right,blue,257,'CLIP 立繪','1,280']]){
   text(label,x,343,31,cl,650);
   text(`${n} × ${d}`,x,396,30,ink,600);
   flow(x,426,x,478,u(.05,.39),cl);
   chip(x,513,427,60,`投影　${n} × 5,120`,cl,29);
   flow(x,560,x,606,u(.4,.75),cl);
   text('各自投影 K 和 V，再分頭',x,639,26,slate,550);
   text(`每頭各 ${n} × 128`,x,695,32,cl,650);
  }
  detail('同一份新 Q 分別查詢文字和影像。這裡的影像來自 CLIP 編碼的立繪，與 VAE 立繪格分開處理。',
   `生成支有 ${Z} 個查詢。動作支有 ${R} 個查詢，搭配動作提示詞與這一窗的原舞首幀。`)
 },
 (p,u)=>{
  c.save();c.translate(532,132);scopeFigure(c,p);c.restore();
  detail(`每個頭看一個影片查詢。生成支 ${Z} 個位置加上同時格原舞 2,304 個位置，一起做一次 softmax。`,
   '交叉注意力用新的 Q 查兩路。512 個文字位置自己算一次，257 個影像位置自己算一次。')
 },
 (p,u)=>{
  for(const [x,cl,n,label] of [[left,purple,512,'文字'],[right,blue,257,'影像']]){
   text(label+'輸出',x,157,27,cl,650);
   text('softmax(QKᵀ / √128) × V',x,206,32,cl,650,470);
   text(`(${Z} × ${n}) (${n} × 128)`,x,259,28,ink,600,478);
   flow(x,282,x,314,u(.02,.26),cl);
   chip(x,348,445,60,`每頭　${Z} × 128`,cl,30);
   text('合併 40 個頭',x,419,27,slate,600);
   chip(x,486,425,57,`${Z} × 5,120`,cl,30);
   flow(x,523,X+(x===left?-41:41),577,u(.36,.68),cl);
  }
  circle(X,580,33,ink);text('+',X,578,43,white,600);
  text(`相加結果　${Z} × 5,120`,X,642,32,ink,650);
  answer(`輸出投影後加回 H₁　→　H₂　${Z} × 5,120`,705,30,green);
  detail('矩陣乘法把 512 和 257 這兩個候選軸各自加總掉。兩路都為同一批影片查詢帶回 128 維向量。',
   '各自合併 40 頭後，文字和影像的輸出尺寸完全相同。逐項相加，再做輸出投影和殘差連接。')
 },
 (p,u)=>{
  text('只改變最後一維，token 數固定',X,175,32,ink,650);
  const expand=u(.1,.38)-u(.56,.84),w=lerp(288,778,expand);
  text(p<.25?'線性上投影':p<.57?'GELU 啟動函數':'線性下投影與殘差',X,252,29,slate);
  for(const [y,cl,N] of [[348,green,Z],[493,blue,R]]){
   box(X-w/2,y-35,w,70,cl,5);
   for(let i=1;i<29;i++)opacity(.3,()=>segment(X-w/2+i*w/29,y-32,X-w/2+i*w/29,y+32,white,2));
   text(`${N} × ${expand>.45?'13,824':'5,120'}`,X,y+73,30,cl,650)
  }
  answer('5,120 → 13,824 → 5,120',667,39);
  detail('每個 token 獨立通過前饋網路。第一層擴大特徵維度，第二層把它投影回原本的寬度。','最後乘上時間調節的閘門，再加回輸入，下一個 block 就能接收相同形狀的特徵。')
 },
 (p,u)=>{
  const n=1+Math.min(39,Math.floor(40*clamp((p-.04)/.81)));
  lanes();
  for(const [x,col,N] of [[left,green,Z],[right,blue,R]]){
   text(`${N} × 5,120`,x,248,30,col,600);
   for(let j=0;j<40;j++){
    const a=x-210+j%8*53,b=306+Math.floor(j/8)*52;
    box(a,b,46,43,j===n-1?orange:j<n?col:'#dae5e2',5);
    text(j+1,a+23,b+22,20,j<n?white:slate,600)
   }
   text(n===40?(x===left?'進入速度預測頭':'動作支到此結束'):`傳給第 ${n+1} 層`,x,604,29,col,600)
  }
  answer(`Block  ${num(n)} / 40`,690,36);
  detail('每一層都有自己的權重。生成支逐層讀取原舞的動作，序列長度始終各自固定。','這是第一步的完整計算。後續步驟命中快取時，動作支取回每層輸入，再投影原舞 K、V。')
 },
 (p,u)=>{
  const colors=[green,blue,purple,orange];
  text('第 40 層的生成支　·　取一個 token',X,166,30,ink,650);
  chip(724,236,290,62,'5,120 維特徵',ink,29);
  flow(890,236,1186,236,u(.02,.22),green);
  text('線性投影',1035,203,25,slate,600);
  chip(1360,236,304,62,'64 個速度分量',green,29);
  text('每一小條代表一個通道的速度',X,306,25,slate,550);
  const move=u(.29,.73);
  for(let j=0;j<4;j++){
   const x=X+(j-1.5)*237, dx=X+(j%2-.5)*288,dy=491+Math.floor(j/2)*106;
   const cl=colors[j];
   const a=lerp(x,dx,move),b=lerp(358,dy+10,move);
   const t=u(.06+j*.035,.19+j*.035);
   box(x-110,338,220,40,'#dce6e4',4);
   text(`${16*j+1}–${16*j+16}`,x,402,24,cl,650);
   for(let k=0;k<16;k++){
    const px=x+(k-7.5)*13.3;
    opacity(.25+.75*t,()=>box(px-5.5,340,11,36,cl,2));
    const size=.22+.78*u(.6,.73);
    opacity(t*u(.33,.50),()=>box(a+((k-7.5)*13.3-5.5)*size,b-13*size,11*size,26*size,cl,2));
   }
   opacity(u(.72,.81),()=>{
    box(dx-141,dy-52,282,102,null,6,cl,3);
    text(['左上','右上','左下','右下'][j]+' · 16 通道',dx,dy-24,24,cl,650);
   });
  }
  opacity(1-u(.21,.29),()=>text('一個 patch 覆蓋 2 列 × 2 欄',X,524,35,ink,600));
  answer('1 個時格 × 2 列 × 2 欄 × 16 通道 = 64',698,34,ink);
  detail('每個 token 對應一塊 2 × 2 的 latent。速度預測頭先做 LayerNorm 與時間調節，再投影到 64 維。',
   '每個位置要更新 16 個狀態通道。輸入的 4 個遮罩通道和 16 個影像條件通道都不用預測。')
 },
 (p,u)=>{
  const colors=[green,blue,purple,orange],v=u(.16,.69);
  text(`${Z} 個 token = ${G} 個時格 × 64 列 × 36 欄`,X,168,32,ink,650);
  text('一個時格的局部放大',X,221,25,slate,500);
  const x0=754,x1=1330;
  for(let j=0;j<9;j++){
   const dx=(j%3-1)*82,dy=(Math.floor(j/3)-1)*82;
   const ax=x0+dx,ay=383+dy,bx=x1+dx;
   box(ax-39,ay-39,78,78,j===4?ink:'#cfe3dd',5);
   text('64',ax,ay,28,j===4?white:slate,650);
   box(bx-39,ay-39,78,78,'#deebe7',5);
   const t=u(.1+j*.07,.29+j*.07);
   if(t>0&&t<1)box(ax-39,ay-39,78,78,null,5,orange,4);
   for(let k=0;k<4;k++){
    const x=bx+(k%2-.5)*39*t,y=ay+(Math.floor(k/2)-.5)*39*t;
    opacity(t,()=>{
     box(x-18.5*t,y-18.5*t,37*t,37*t,colors[k],3);
     if(t>.86)text('16',x,y,20,white,650);
    })
   }
  }
  text('Unpatchify',X,311,30,ink,650);
  text('高、寬各 × 2',X,358,28,green,600);
  flow(913,405,1170,405,v,green);
  text('時格數不變',X,458,26,slate,550);
  text('64 × 36 個 patch',x0,549,27,ink,650);
  text('128 × 72 個位置',x1,549,27,ink,650);
  text(`${Z} × 64 = 16 × ${G} × 128 × 72 = ${digits(Ng*64)}`,X,614,32,ink,650);
  chip(X,694,969,68,`當步速度與狀態 zₜ 尺寸相同　[ 16, ${G}, 128, 72 ]`,green,31);
  detail('左邊每格是一個 patch。將裡面的四組速度放回左上、右上、左下、右下，通道移到最前面。',
   `重排後仍是 ${digits(Ng*64)} 個分量。順序為通道、時間、高、寬。這一步仍包含立繪格，省略批次軸。`)
 },
 (p,u)=>{
  chip(X,183,922,69,'固定條件 c　·　t₁ = 1　·　初始雜訊 ε = 1',ink,32);
  for(let j=0;j<3;j++){
   const x=X+(j-1)*319;
   flow(X,229,x,304,u(.02,.32),slate);
   chip(x,353,270,74,'乾淨值 x = '+[3,5,10][j],green,30);
   text('速度 b = '+['−2','−4','−9'][j],x,433,30,ink,600);
   flow(x,464,X,526,u(.33,.59),blue);
  }
  text('等機率時，平均速度 v₁ = (−2 − 4 − 9) ÷ 3 = −5',X,565,31,blue,650);
  opacity(u(.48,.73),()=>chip(X,665,950,78,'乾淨估計 d₁ = 1 − 1 × (−5) = 6',green,36));
  detail('只有知道配對的真實速度 b，才能用雜訊減掉 b 還原 x。模型看到同一個輸入，只能給一個預測。',
   '這是標準 Flow Matching 的教學例子。估計值 6 是三個可能值的平均，和任一筆原始資料都不同。')
 },
 (p,u)=>{
  const {k,r,t}=kiaraSchedule[1];
  text('Simple 排程　·　1,000 個刻度　·　6 步　·　shift = 5',X,170,31,slate,600);
  text(`k₂ = 1,000 − ⌊1,000 ÷ 6⌋ = ${k}　　 r₂ = ${r.toFixed(3)}`,X,241,34,ink,650);
  chip(X,317,942,70,`t₂ = 5 × ${r.toFixed(3)} ÷ (1 + 4 × ${r.toFixed(3)}) ≈ ${t.toFixed(4)}`,green,34);
  for(let i=0;i<6;i++){
   const a=kiaraSchedule[i],x=650+i*156,cl=i===1?orange:green;
   const v=u(.03+i*.04,.48+i*.04);
   box(x-49,582-166*a.r,43,166*a.r,'#9badba',3);
   const h=166*lerp(a.r,a.t,v);
   box(x+3,582-h,43,h,cl,3);
   text(a.t.toFixed(4),x,386,25,cl,650);
   text(`第 ${i+1} 步`,x,613,25,slate,600)
  }
  text('灰色　原始比例 rᵢ　　　彩色　採樣時間 tᵢ',X,689,29,ink,600);
  detail(`第 2 步選取第 ${k} 個刻度，換算後的採樣時間約為 ${t.toFixed(4)}。模型收到的內部刻度是 1,000 t₂ ≈ ${(1000*t).toFixed(2)}。`,
   'shift = 5 讓六個採樣點集中在高雜訊區。第六步後接 0，代表停止，沒有第七次速度預測。')
 },
 (p,u)=>{
  const {z,v,d,next,eps,out}=trace[0];
  text('換一個數值例子　·　第一步 t₁ = 1',X,170,30,slate,600);
  chip(left,248,420,69,'初始雜訊 ε = '+z,blue,31);
  chip(right,248,420,69,'預測速度 v₁ = '+v,ink,31);
  flow(left,297,X-60,353,u(.01,.24),green);
  flow(right,297,X+60,353,u(.01,.24),green);
  text(`乾淨估計 d₁ = ${z} − 1 × ${v} = ${d}`,X,395,36,green,650);
  const n=933,pct=next*u(.26,.62),x=X-n/2;
  box(x,463,n,58,green,4);
  if(pct>0)box(x+n*(1-pct),463,n*pct,58,blue,4);
  text(`估計 d₁　${(100*(1-pct)).toFixed(2)}%`,left,565,30,green,650);
  text(`新雜訊 ε₁　${(100*pct).toFixed(2)}%`,right,565,30,blue,650);
  opacity(u(.61,.75),()=>text(`下一步輸入　${(1-next).toFixed(4)} × ${d} + ${next.toFixed(4)} × (${eps}) ≈ ${out.toFixed(4)}`,X,664,31,ink,650));
  detail('LCM 先回推乾淨估計，再用下一步的 t₂ 混入新抽的雜訊。這裡假設 ε₁ = −0.3。',
   '3.83% 是乾淨估計的混合係數。每次都會抽新的雜訊，單看這個比例無法推算實際移動距離。')
 },
 (p,u)=>{
  const k=Math.min(5,Math.floor(p*6));
  text('六步都用當步時間估計，前五步再按下一個時間加噪',X,169,30,ink,600);
  const xs=[600,753,919,1080,1250,1440];
  ['步','輸入','時間 tᵢ','速度 vᵢ','估計 dᵢ','傳出'].forEach((lab,j)=>text(lab,xs[j],243,25,slate,650));
  for(let i=0;i<6;i++){
   const r=trace[i],y=304+i*58,hot=i===k;
   box(554,y-25,976,52,hot?green:i%2?white:'#e5eeea',5);
   [i+1,r.z,r.t,r.v,r.d,r.out].forEach((val,j)=>text(j?val.toFixed(4):val,xs[j],y,26,hot?white:ink,hot?700:500));
   if(i<5)text('→',1334,y,24,hot?white:slate,500);
   else text('=',1334,y,24,hot?white:slate,500)
  }
  answer(k<5?`新雜訊 ε${'₁₂₃₄₅'[k]} = ${trace[k].eps.toFixed(2)}　→　用 t${'₂₃₄₅₆'[k]} = ${trace[k].next.toFixed(4)} 混合`:'t₇ = 0　停止加噪，保留 d₆',692,30,green);
  detail('模型一共預測六次速度。每列的傳出值就是下一列的輸入，最後直接保留乾淨估計 d₆。',
   `時間來自 Kiara 的排程，其餘數值是教學示例。整窗的狀態、速度與估計都是 16 × ${G} × 128 × 72。`)
 },
 (p,u)=>{
  const t=u(.06,.27);
  text(`先移除立繪格，${G} 格 → ${T} 格`,X,173,31,ink,600);
  row(X+27,254,T,54,53,green);
  opacity(1-t,()=>chip(X-(G-1)*27,254-42*t,48,53,'圖',purple,21));
  for(let j=0;j<5;j++){
   const f=u(.19+j*.07,.51+j*.07);
   opacity(f,()=>frame(B,X+(j-2)*lerp(42,166,f),424,lerp(100,220,f),j))
  }
  text(`1 + ${T-1} × 4 = ${L} 幀`,X,576,31,ink,600);
  const dx=924/L;
  for(let n=0;n<L;n++){
   const col=win&&n===0?orange:win&&n>45?'#89959e':green;
   const f=u(.44+.2*n/L,.57+.2*n/L);
   box(X-462+n*dx,653-39*f,dx-2,39*f,col,2);
  }
  opacity(u(.59,.79),()=>{
   if(win){
    text('0  續接幀',X-466,699,27,orange,650,210,'left');
    text('1–45  保留 45 個新幀',X,699,29,green,650);
    text('46–48  補齊幀',X+466,699,27,slate,650,210,'right');
   }else text('索引 0–44　全部保留，共 45 個新幀',X,699,31,green,650);
  });
  detail(win?'續窗解碼 49 幀。索引 0 對應續接幀，46–48 是補齊幀。取索引 1–45，輸出第 45–89 幀。':'首個 latent 時格解碼出 1 幀，其餘每格解碼出 4 幀。上方抽出 5 張實際生成結果。','解碼得到的是灰底人物。最後還要取出角色遮罩，才能把她放回追蹤後的舞台。')
 }
);

let now=0,playing=false,ready=false,last=0,scene=-1,handle;
function draw(at){
 if(!ready)return;
 now=Math.max(0,Math.min(total,at));
 const k=Math.min(scenes.length-1,Math.floor(now/duration)),p=(now-duration*k)/duration;
 const u=(a,b)=>smooth((p-a)/(b-a));
 base(k,p);
 if(scene!==k){
  scene=k;get('pick').value=k;
  get('prev').disabled=k===0;get('next').disabled=k===scenes.length-1;
 }
 drawSteps[k](p,u);
 get('time').value=`${num(Math.floor(now/60))}:${num(Math.floor(now%60))} / ${num(Math.floor(total/60))}:${num(total%60)}`;
 get('scrub').value=now;
 get('scrub').setAttribute('aria-valuetext',`${scenes[k][0]}，第 ${Math.floor(now)} 秒`);
}
function tick(stamp){
 if(!playing)return;
 const dt=last?(stamp-last)/1000:0;last=stamp;
 const speed=Number(get('speed').value);
 const next=now+speed*dt;
 if(get('stop').checked&&next>=(scene+1)*duration){
  draw(scene===scenes.length-1?total:(scene+1)*duration-.015);pause();return
 }
 draw(next);
 if(now===total){pause();return}
 handle=requestAnimationFrame(tick)
}
function pause(){
 playing=false;cancelAnimationFrame(handle);
 get('play').textContent=now>=total?'↻ 重播':'▶ 播放';
 get('play').setAttribute('aria-pressed','false')
}
function toggle(){
 if(playing){pause();return}
 if(now>=total-.02)draw(0);
 else if(now%duration>duration-.025)draw((scene+1)*duration);
 playing=true;last=0;get('play').textContent='Ⅱ 暫停';
 get('play').setAttribute('aria-pressed','true');
 handle=requestAnimationFrame(tick)
}
function seek(k){draw(Math.max(0,Math.min(scenes.length-1,k))*duration);pause()}
get('pick').innerHTML=scenes.map(([n],i)=>`<option value="${i}">${num(i+1)}　${n}</option>`).join('');
get('pick').onchange=e=>seek(+e.target.value);
get('play').onclick=toggle;get('prev').onclick=()=>seek(scene-1);get('next').onclick=()=>seek(scene+1);
get('scrub').oninput=e=>{draw(+e.target.value);pause()};
for(const [key,k] of [['ta',8],['cross',12],['range',13],['velocity',17],['sample',19]]){
 const button=get(key);button.disabled=true;
 button.onclick=()=>{seek(k);canvas.scrollIntoView({behavior:'instant',block:'center'});canvas.focus({preventScroll:true})}
}
get('scrub').max=total;
canvas.onclick=toggle;
canvas.onkeydown=e=>{
 if(e.key===' '||e.key==='Enter'){e.preventDefault();toggle()}
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();seek(scene+(e.key==='ArrowRight'?1:-1))}
};
const panel=get('screen');
const full=get('full');
full.onclick=async()=>{
 if(document.fullscreenElement){await document.exitFullscreen();return}
 if(panel.classList.contains('expanded')){panel.classList.remove('expanded');full.textContent='放大';return}
 try{await panel.requestFullscreen()}catch{
  panel.classList.add('expanded');full.textContent='縮小'
 }
};
document.addEventListener('fullscreenchange',()=>full.textContent=document.fullscreenElement?'縮小':'放大');
document.addEventListener('keydown',e=>{if(e.key==='Escape'){panel.classList.remove('expanded');full.textContent='放大'}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('hashchange',()=>{if(!location.hash.startsWith('#dit'))pause()});
document.addEventListener('shapechange',e=>{setWindow(e.detail);draw(now)});
setWindow(0);
const scope=document.getElementById('scope-figure'), replay=document.getElementById('scope-replay');
let scopeProgress=1, scopeRAF=0;
function showScope(){
 const small=scope.clientWidth<560;
 const w=small?600:1020,h=small?860:610;
 if(scope.width!==w*2){scope.width=w*2;scope.height=h*2}
 const ctx=scope.getContext('2d');ctx.setTransform(2,0,0,2,0,0);
 scopeFigure(ctx,scopeProgress,small);
 scope.setAttribute('aria-label','每個頭的每個影片查詢，生成支 '+Z+' 和原舞 2,304 個位置一起做一次 softmax。文字 512 和影像 257 個位置各做一次。');
}
replay.onclick=()=>{
 cancelAnimationFrame(scopeRAF);
 const start=performance.now();
 const step=now=>{
  scopeProgress=clamp((now-start)/6000);showScope();
  if(scopeProgress<1)scopeRAF=requestAnimationFrame(step);
 };
 scopeRAF=requestAnimationFrame(step);
};
new ResizeObserver(showScope).observe(scope);
document.addEventListener('shapechange',showScope);
showScope();

Promise.all(art.map(img=>img.decode())).then(()=>{
 ready=true;draw(0);for(const key of ['ta','cross','range','velocity','sample'])get(key).disabled=false;get('play').disabled=false;
 canvas.dataset.loaded='yes';
 get('status').hidden=true;
}).catch(()=>{get('status').textContent='無法讀取圖片。請保留完整的 assets 資料夾。'});


})();
