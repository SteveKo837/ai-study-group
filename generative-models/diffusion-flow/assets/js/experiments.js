// 所有示範使用解析分布與固定的隨機序列，拖回相同位置可重現畫面。
(()=>{
 const by=id=>document.getElementById(id);
 const {green,ink,orange,muted}=palette;
 const line=(c,pts,color,width=2)=>{
  c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
 };
 const series=(n,f)=>Array.from({length:n},(_,i)=>f(i));
 const labs={};
 function bind(id,draw){
  const input=by(id+'-range'),plot=by(id+'-plot');
  const render=()=>{
   const v=+input.value;
   by(id+'-out').value=v.toFixed(+input.step<1?2:0);
   by(id+'-caption').textContent=draw(canvasBase(plot),v);
  };
  labs[id]=render;input.addEventListener('input',render);render();
 }
 bind('likelihood',(c,m)=>{
  const xs=[-1,-.45,-.1,.1,.3,.5,.7,.9,1.1,1.45,2];
  const X=x=>400+80*x;
  const curve=(u,color)=>line(c,series(401,i=>[X(i/40-5),270-190*Math.exp(-.5*(i/40-5-u)**2)]),color,4);
  line(c,[[0,270],[800,270]],'#a0b8ad');
  curve(.5,green);curve(m,orange);
  xs.forEach(x=>dot(c,X(x),270,ink,6));
  label(c,'資料分布 μ = 0.50',24,40,green,22);label(c,'模型 μ = '+m.toFixed(2),540,40,orange,22);
  for(let i=-4;i<=4;i++)label(c,String(i),X(i)-7,307);
  const ll=-.5*Math.log(2*Math.PI)-xs.reduce((s,x)=>s+(x-m)**2,0)/(2*xs.length);
  return `綠線是已知的高斯資料分布，橘線是模型，兩者變異數都為 1。黑點是 11 筆示範值，樣本平均恰好等於母體平均。目前平均 log-likelihood 為 ${ll.toFixed(3)}，μ 到達樣本平均 0.50 時最高。`;
 });
 bind('bound',(c,d)=>{
  const gap=d*d/2,top=78,low=top+gap*95;
  for(const [y,text,color] of [[top,'log p(x) = −1.50',green],[low,'ELBO = '+(-1.5-gap).toFixed(2),orange]]){
   line(c,[[50,y],[740,y]],color,4);label(c,text,65,y+(color===green?-16:36),color,24);
  }
  c.fillStyle='#cc6a4118';c.fillRect(50,top,690,low-top);
  label(c,'KL = '+gap.toFixed(3),560,48,ink,23);
  return `示意模型的真正後驗與 q 都是單位變異數高斯。均值差 δ 造成的 KL 為 δ²/2 = ${gap.toFixed(3)}。將 δ 調到 0，兩條線就會重合。`;
 });
 const a=1.65,b=.50;
 const mass=(x,y,w=.5)=>((1-w)*Math.exp(-((x+a)**2+y*y)/(2*b))+w*Math.exp(-((x-a)**2+y*y)/(2*b)))/(2*Math.PI*b);
 const score=(x,y,m,v)=>[(m*Math.tanh(m*x/v)-x)/v,-y/v];
 bind('energy',(c,w)=>{
  for(let k=0;k<2;k++){
   const cx=200+400*k;
   label(c,k?'密度  p(x)':'能量  E(x) = −log p(x)',cx-134,39,k?green:orange,22);
   const point=(i,j)=>{
    const x=i/5,y=j/6,p=mass(x,y,w);
    return [cx+x*39+y*22,238+y*33-(k?p*490:-Math.log(p)*12)];
   };
   for(let j=-12;j<12;j++)for(let i=-17;i<17;i++){
    const pts=[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),point(i,j)];
    line(c,pts,k?'#438b80':'#bd7852',1);
    c.fillStyle=k?'#b5dfd4':'#f7d4bd';c.fill();c.stroke();
   }
  }
  return `兩個高斯成分的權重為 ${(1-w).toFixed(2)} 和 ${w.toFixed(2)}。提高右側權重，右側能量谷變深，對應的密度峰變高。此例選 E = −log p，因此 Z = 1。`;
 });
 function contours(c,map,m,v){
  for(const sign of [-1,1])for(const r of [1,2]){
   line(c,series(81,i=>map(sign*m+r*Math.sqrt(v)*Math.cos(i*Math.PI/40),r*Math.sqrt(v)*Math.sin(i*Math.PI/40))),'#a9cabe',1.6);
  }
 }
 const xy=(x,y)=>[400+x*90,170-y*90];
 bind('field',(c,x)=>{
  const y=+by('field-y').value;
  by('field-yo').value=y.toFixed(2);contours(c,xy,a,b);
  for(let i=-9;i<=9;i++)for(let j=-4;j<=4;j++){
   const u=i*.44,v=j*.4,[dx,dy]=score(u,v,a,b),[X,Y]=xy(u,v),l=Math.hypot(dx,dy);
   if(l<.12)continue;
   const scale=25/(1+l);arrow(c,X,Y,X+dx*scale,Y-dy*scale,'#6c9f93',1.6);
  }
  const [dx,dy]=score(x,y,a,b),[X,Y]=xy(x,y);
  if(Math.hypot(dx,dy)>.01)arrow(c,X,Y,X+dx*24,Y-dy*24,orange,4);
  dot(c,X,Y,ink,6);
  return `等權雙峰的 score 為 (${dx.toFixed(2)}, ${dy.toFixed(2)})。淡圈標示各高斯成分的一、兩個標準差。綠箭頭壓縮長度方便讀圖，橘箭頭標出選取點的梯度。試把 x、y 都調成零。`;
 });
 by('field-y').addEventListener('input',labs.field);
 let seed=165;
 const uniform=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)+.5)/4294967296;
 const normal=()=>Math.sqrt(-2*Math.log(uniform()))*Math.cos(2*Math.PI*uniform());
 const cloud=()=>series(500,()=>[(uniform()<.5?-a:a)+Math.sqrt(b)*normal(),Math.sqrt(b)*normal()]);
 const frames=(initial,n,step)=>{
  const history=[initial];
  for(let i=0;i<n;i++)history.push(history[i].map(([x,y])=>step(x,y,i)));
  return history;
 };
 const sigma=i=>2.4*Math.pow(.04,Math.min(9,Math.floor(i/10))/9);
 const anneal=frames(cloud().map(([x,y])=>[x+2.4*normal(),y+2.4*normal()]),100,(x,y,i)=>{
  const v=b+sigma(i)**2,h=.18*v,[sx,sy]=score(x,y,a,v);
  return [x+.5*h*sx+Math.sqrt(h)*normal(),y+.5*h*sy+Math.sqrt(h)*normal()];
 });
 // VP-SDE，β = 5。前向使用精確轉移，反向每格做 4 次 Euler–Maruyama。
 const decay=Math.exp(-.025),sd=Math.sqrt(1-decay**2);
 const forward=frames(cloud(),100,(x,y)=>[decay*x+sd*normal(),decay*y+sd*normal()]);
 const vp=t=>[a*Math.exp(-2.5*t),1+(b-1)*Math.exp(-5*t)];
 const back=frames(forward[100],100,(x,y,i)=>{
  for(let j=0;j<4;j++){
   const [m,v]=vp(1-(4*i+j)/400),[sx,sy]=score(x,y,m,v);
   x+=(2.5*x+5*sx)/400+Math.sqrt(5/400)*normal();
   y+=(2.5*y+5*sy)/400+Math.sqrt(5/400)*normal();
  }
  return [x,y];
 });
 function particles(c,points,m,v,scale,title,color){
  const map=(x,y)=>[400+x*scale,176-y*scale];
  contours(c,map,m,v);c.globalAlpha=.68;
  points.forEach(([x,y])=>dot(c,...map(x,y),color,3.2));c.globalAlpha=1;
  c.fillStyle='#f1f5f3ed';c.fillRect(0,0,800,38);label(c,title,22,27,ink,21);
 }
 bind('langevin',(c,i)=>{
  const s=sigma(Math.max(i-1,0));
  particles(c,anneal[i],a,b+s*s,26,'Langevin     σ = '+s.toFixed(2)+'     更新 '+i+' / 100',green);
  return '雙峰高斯示範。使用解析 score，在 10 個噪聲尺度各更新 10 次。固定座標比例，淡圈表示各成分的一、兩個標準差。';
 });
 // 和反向 SDE 使用相同終點與步長。VP 的反向 ODE 速度為 β(x + score)/2。
 const ode=frames(forward[100],100,(x,y,i)=>{
  for(let j=0;j<4;j++){
   const [m,v]=vp(1-(4*i+j)/400),[sx,sy]=score(x,y,m,v);
   x+=2.5*(x+sx)/400;y+=2.5*(y+sy)/400;
  }
  return [x,y];
 });
 bind('paths',(c,i)=>{
  const t=1-i/100,[m,v]=vp(t);
  [back,ode].forEach((history,k)=>{
   c.save();c.translate(400*k,0);c.beginPath();c.rect(0,0,400,340);c.clip();
   const map=(x,y)=>[200+42*x,181-42*y];
   contours(c,map,m,v);
   c.globalAlpha=.52;
   history[i].forEach(([x,y])=>dot(c,...map(x,y),green,2.5));
   c.globalAlpha=1;
   const trail=history.slice(0,i+1).map(frame=>map(...frame[0]));
   line(c,trail,orange,2.6);dot(c,...trail[i],orange,6);
   label(c,k?'Probability Flow ODE':'Reverse SDE',24,32,ink,22);
   c.restore();
  });
  line(c,[[400,12],[400,328]],'#b8cfca');
  return 't = '+t.toFixed(2)+'。兩側從相同的 500 個點出發。橘線追蹤同一個起點，綠點顯示整體分布。示範使用雙峰高斯的解析 score、固定亂數和有限步長，重播時會重現同一組路徑。';
 });
 document.querySelectorAll('[data-play]').forEach(button=>{
  const id=button.dataset.play,input=by(id+'-range'),start=button.textContent;
  let timer;
  function stop(){clearInterval(timer);timer=null;button.textContent=start;}
  button.addEventListener('click',()=>{
   if(timer)return stop();
   if(+input.value>=+input.max)input.value=0;
   button.textContent='暫停';
   timer=setInterval(()=>{
    input.stepUp();labs[id]();
    if(+input.value>=+input.max)stop();
   },55);
  });
  input.addEventListener('input',stop);window.addEventListener('hashchange',stop);
 });
})();
