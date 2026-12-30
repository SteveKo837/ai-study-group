'use strict';
const main=document.querySelector('#main');
const sectionId=(page,section)=>`${page}-${section}`;
main.insertAdjacentHTML('beforeend',reportPages.map((page,index)=>`
 <article id="panel-${page.id}" class="page" role="tabpanel" aria-labelledby="tab-${page.id}" ${index?'hidden':''}>
  ${page.overview || `<div class="hero"><div><span class="eyebrow">${page.eyebrow}</span><h1>${page.title}</h1><p class="hero-lead">${page.lead}</p><div class="hero-tags">${page.tags.map(t=>`<span>${t}</span>`).join('')}</div></div>${page.id==='compare'?'':`<div class="hero-visual">${page.art||heroArt(page.id)}</div>`}</div>
  <div class="thesis"><span class="thesis-label">這一頁的核心</span><p>${page.thesis}</p></div>
  <div class="reading-layout"><aside class="toc" aria-label="${page.short} 頁內目錄"><div class="toc-title">ON THIS PAGE</div>${page.sections.map(s=>`<a href="#${page.id}/${s.id}" data-section="${sectionId(page.id,s.id)}">${s.nav}</a>`).join('')}</aside>
  <div class="article">${page.sections.map(s=>`<section class="report-section" id="${sectionId(page.id,s.id)}" aria-labelledby="heading-${sectionId(page.id,s.id)}">${s.history?`<div class="score-history"><p><strong role="heading" aria-level="2" id="heading-${sectionId(page.id,s.id)}">${s.title}</strong></p></div>`:`<div class="section-label">${s.label}</div><h2 id="heading-${sectionId(page.id,s.id)}">${s.title}</h2>`}${s.html}</section>`).join('')}
  ` }<div class="page-navigation">${index?`<button type="button" class="nav-page" data-goto="${reportPages[index-1].id}"><small>上一個主題</small>${reportPages[index-1].short}</button>`:'<span></span>'}<span class="page-count">${index+1} / ${reportPages.length}</span>${index<reportPages.length-1?`<button type="button" class="nav-page" data-goto="${reportPages[index+1].id}"><small>下一個主題</small>${reportPages[index+1].short}</button>`:`<button type="button" class="nav-page" data-goto="${reportPages[0].id}"><small>重新回顧</small>${reportPages[0].short}</button>`}</div>
  ${page.overview?'':'</div></div>'}
 </article>`).join(''));

let activePage=reportPages[0].id;
const tabs=[...document.querySelectorAll('[role=tab]')];
function renderRoute(initial=false){
 if(location.hash==='#main'){main.focus({preventScroll:true});return;}
 const route=location.hash.slice(1);
 const legacy={'ddpm/score':'score/score','score/matching':'score/score','ddpm/sde':'score/sde'};
 const [rawId,rawSection]=(legacy[route]||route).split('/');
 const page=reportPages.find(p=>p.id===rawId)||reportPages[0];
 const switched=activePage!==page.id;
 activePage=page.id;
 tabs.forEach(tab=>{const selected=tab.dataset.page===page.id;tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;});
 document.querySelectorAll('.page').forEach(p=>{p.hidden=p.id!==`panel-${page.id}`;});
 document.title=`${page.short}｜從去噪，到一次生成`;
 const validSection=page.sections.find(s=>s.id===rawSection) || (page.id==='ddpm' && ['sampling','jensen'].includes(rawSection) && {id:rawSection});
 if(validSection){requestAnimationFrame(()=>document.getElementById(sectionId(page.id,validSection.id)).scrollIntoView({behavior:initial?'instant':'smooth',block:'start'}));}
 else if(switched||!initial){window.scrollTo({top:0,behavior:'instant'});}
 const selectedTab=tabs.find(t=>t.dataset.page===page.id);
 if(switched)selectedTab.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
 updateProgress();
}
tabs.forEach(tab=>{
 tab.addEventListener('click',()=>{if(location.hash!==`#${tab.dataset.page}`)location.hash=tab.dataset.page;else window.scrollTo({top:0,behavior:'smooth'});});
 tab.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();let i=tabs.indexOf(tab);
  i=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
  tabs[i].focus();location.hash=tabs[i].dataset.page;
 });
});
document.querySelectorAll('[data-goto]').forEach(b=>b.addEventListener('click',()=>{location.hash=b.dataset.goto;}));
window.addEventListener('hashchange',()=>renderRoute());
let scrollPending=false;
function updateProgress(){
 const max=document.documentElement.scrollHeight-window.innerHeight;
 document.getElementById('progress').style.width=`${max>0?Math.max(0,Math.min(100,scrollY/max*100)):0}%`;
 const sections=[...document.querySelectorAll(`#panel-${activePage} .report-section`)];
 let current=sections[0];for(const section of sections){if(section.getBoundingClientRect().top<190)current=section;}
 document.querySelectorAll(`#panel-${activePage} .toc a`).forEach(a=>{const on=a.dataset.section===current?.id;a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
 scrollPending=false;
}
window.addEventListener('scroll',()=>{if(!scrollPending){scrollPending=true;requestAnimationFrame(updateProgress);}},{passive:true});
window.addEventListener('resize',updateProgress);

// 原圖可在頁內放大，並保留無 JavaScript 時開啟圖片的連結。
const figureDialog=document.createElement('dialog');
figureDialog.className='figure-dialog';
figureDialog.setAttribute('aria-labelledby','figure-dialog-title');
figureDialog.innerHTML='<div class="figure-toolbar"><h2 id="figure-dialog-title">實驗原圖</h2><button type="button" class="btn" data-zoom>原始尺寸</button><a class="btn" data-original target="_blank" rel="noopener">另開原圖</a><button type="button" class="btn" data-close>關閉</button></div><p class="figure-dialog-caption"></p><div class="figure-stage"><img alt=""></div>';
document.body.append(figureDialog);
const figureStage=figureDialog.querySelector('.figure-stage');
const figureImage=figureDialog.querySelector('img');
let inlineVideo=null;
const originalLink=figureDialog.querySelector('[data-original]');
figureDialog.addEventListener('close',()=>{
 if(!inlineVideo)return;
 const expanded=figureStage.querySelector('video');
 expanded.pause();
 inlineVideo.currentTime=expanded.currentTime;
 inlineVideo.play().catch(()=>{});
 inlineVideo=null;
 figureStage.replaceChildren(figureImage);
});
const zoomButton=figureDialog.querySelector('[data-zoom]');
document.querySelectorAll('[data-figure]').forEach(link=>link.addEventListener('click',e=>{
 if(typeof figureDialog.showModal!=='function')return;
 e.preventDefault();
 figureDialog.querySelector('h2').textContent=link.dataset.title || (link.closest('#panel-overview')?'Diffusion 與 Flow 總覽':link.closest('#panel-compare')?'DDPM 與 Score-based SDE':'實驗原圖');
 inlineVideo=link.querySelector('video');
 originalLink.textContent=inlineVideo?'另開影片':'另開原圖';
 if(inlineVideo){
  inlineVideo.pause();
  const expanded=inlineVideo.cloneNode(false);
  expanded.controls=true;
  expanded.muted=true;
  expanded.currentTime=inlineVideo.currentTime;
  figureStage.replaceChildren(expanded);
  expanded.play().catch(()=>{});
 }else{
  figureImage.src=link.href;
  figureImage.alt=link.querySelector('img').alt;
 }
 figureDialog.querySelector('.figure-dialog-caption').textContent=link.closest('figure').querySelector('figcaption').textContent;
 figureDialog.querySelector('[data-original]').href=link.href;
 figureStage.classList.remove('actual-size');zoomButton.textContent='原始尺寸';
 figureDialog.showModal();figureStage.scrollTo(0,0);
}));
figureDialog.querySelector('[data-close]').addEventListener('click',()=>figureDialog.close());
figureDialog.addEventListener('click',e=>{if(e.target===figureDialog)figureDialog.close();});
zoomButton.addEventListener('click',()=>{const actual=figureStage.classList.toggle('actual-size');zoomButton.textContent=actual?'適合視窗':'原始尺寸';figureStage.scrollTo(0,0);});

const palette={ink:'#182f34',green:'#136f65',orange:'#cc6a41',gray:'#91aaa0',line:'#dbe5df',muted:'#5a6c72'};
function canvasBase(canvas){const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#f1f5f3';ctx.fillRect(0,0,canvas.width,canvas.height);return ctx;}
function label(ctx,text,x,y,color=palette.muted,size=17){ctx.font=`${size}px "PingFang TC", sans-serif`;ctx.fillStyle=color;ctx.fillText(text,x,y);}
function dot(ctx,x,y,color,r=5){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
function arrow(ctx,x1,y1,x2,y2,color,width=2){const a=Math.atan2(y2-y1,x2-x1);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-12*Math.cos(a-.4),y2-12*Math.sin(a-.4));ctx.lineTo(x2-12*Math.cos(a+.4),y2-12*Math.sin(a+.4));ctx.closePath();ctx.fill();}
function grid(ctx){ctx.fillStyle='#d9e3dc';for(let x=20;x<760;x+=24)for(let y=18;y<320;y+=24){ctx.beginPath();ctx.arc(x,y,.8,0,7);ctx.fill();}}

const cleanCanvas=document.createElement('canvas');cleanCanvas.width=240;cleanCanvas.height=168;
const cleanCtx=cleanCanvas.getContext('2d');
cleanCtx.fillStyle='#dcebe6';cleanCtx.fillRect(0,0,240,168);
cleanCtx.fillStyle='#e8be75';cleanCtx.beginPath();cleanCtx.arc(176,47,22,0,Math.PI*2);cleanCtx.fill();
cleanCtx.fillStyle='#7f9e84';cleanCtx.beginPath();cleanCtx.moveTo(0,150);cleanCtx.lineTo(70,48);cleanCtx.lineTo(144,150);cleanCtx.closePath();cleanCtx.fill();
cleanCtx.fillStyle='#39735f';cleanCtx.beginPath();cleanCtx.moveTo(65,168);cleanCtx.lineTo(157,65);cleanCtx.lineTo(240,168);cleanCtx.closePath();cleanCtx.fill();
cleanCtx.fillStyle='#1d514c';cleanCtx.fillRect(0,147,240,21);
const cleanPixels=cleanCtx.getImageData(0,0,240,168);
let rngState=314159;
function random(){rngState^=rngState<<13;rngState^=rngState>>>17;rngState^=rngState<<5;return((rngState>>>0)+1)/4294967297;}
const noise=Float32Array.from({length:240*168*3},()=>Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random()));
const noisyCanvas=document.createElement('canvas');noisyCanvas.width=240;noisyCanvas.height=168;
function drawNoise(){
 const time=Number(document.getElementById('noise-time').value)/100;
 document.getElementById('noise-value').value=time.toFixed(2);
 const alpha=Math.cos(time*Math.PI/2),sigma=Math.sin(time*Math.PI/2);
 const target=noisyCanvas.getContext('2d');const pixels=target.createImageData(240,168);
 for(let i=0;i<240*168;i++){for(let c=0;c<3;c++){const v=cleanPixels.data[i*4+c]/127.5-1;pixels.data[i*4+c]=127.5*(1+alpha*v+sigma*noise[i*3+c]);}pixels.data[i*4+3]=255;}
 target.putImageData(pixels,0,0);
 const ctx=canvasBase(document.getElementById('noise-demo'));
 label(ctx,'乾淨資料  x₀',50,29,palette.ink,18);label(ctx,`加噪結果  xₜ（t=${time.toFixed(2)}）`,425,29,palette.ink,18);
 ctx.drawImage(cleanCanvas,50,48,280,196);ctx.drawImage(noisyCanvas,425,48,280,196);
 arrow(ctx,355,144,398,144,palette.gray,2);
 label(ctx,'訊號與雜訊混合；每次拖曳使用同一份 ε',50,270,palette.muted,15);
}
document.getElementById('noise-time').addEventListener('input',drawNoise);

function drawODE(){
 const n=Number(document.getElementById('ode-steps').value),canvas=document.getElementById('ode-demo'),ctx=canvasBase(canvas);grid(ctx);
 document.getElementById('ode-value').value=`${n} 步`;
 const cx=370,cy=230,scale=115,omega=Math.PI/2;
 const pt=(x,y)=>[cx+x*scale,cy+y*scale];
 ctx.strokeStyle=palette.green;ctx.lineWidth=3;ctx.beginPath();
 for(let i=0;i<=100;i++){const a=omega*i/100,p=pt(-Math.cos(a),-Math.sin(a));if(i===0)ctx.moveTo(...p);else ctx.lineTo(...p);}ctx.stroke();
 let x=-1,y=0;ctx.strokeStyle=palette.orange;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(...pt(x,y));const points=[pt(x,y)];
 for(let i=0;i<n;i++){const nx=x-omega*y/n,ny=y+omega*x/n;x=nx;y=ny;const p=pt(x,y);ctx.lineTo(...p);points.push(p);}ctx.stroke();
 points.forEach(p=>dot(ctx,...p,palette.orange,n>20?2:3));
 const start=pt(-1,0),end=pt(0,-1),approx=pt(x,y);dot(ctx,...start,palette.ink,6);dot(ctx,...end,palette.green,7);dot(ctx,...approx,palette.orange,6);
 label(ctx,'起點 · t=1',start[0]-80,start[1]+35,palette.ink,17);label(ctx,'精確終點 · t=0',end[0]+18,end[1]+5,palette.green,17);
 label(ctx,'Euler 終點',approx[0]+15,Math.max(25,approx[1]-17),palette.orange,17);
 label(ctx,'旋轉場：dz/ds = (π/2) Jz',455,265,palette.muted,16);label(ctx,'s=1−t；J(x,y)=(−y,x)',455,290,palette.muted,15);
 const error=Math.hypot(x,y+1);
 document.getElementById('ode-error').textContent=`目前 ${n} 步；終點誤差為初始半徑的 ${(error*100).toFixed(1)}%。這個例子中，增加步數可減少 Euler 的離散化誤差。`;
}
document.getElementById('ode-steps').addEventListener('input',drawODE);

function drawMean(){
 const r=Number(document.getElementById('mean-r').value)/100;
 document.getElementById('mean-value').value=r.toFixed(2);
 const ctx=canvasBase(document.getElementById('mean-demo'));grid(ctx);
 const p=s=>({x:115+515*s,y:248-160*s-76*Math.sin(Math.PI*s)});
 ctx.strokeStyle='#c0d2c7';ctx.lineWidth=3;ctx.beginPath();for(let i=0;i<=100;i++){const q=p(i/100);if(!i)ctx.moveTo(q.x,q.y);else ctx.lineTo(q.x,q.y);}ctx.stroke();
 const endS=1-r;ctx.strokeStyle=palette.green;ctx.lineWidth=3;ctx.beginPath();for(let i=0;i<=100;i++){const q=p(endS*i/100);if(!i)ctx.moveTo(q.x,q.y);else ctx.lineTo(q.x,q.y);}ctx.stroke();
 const start=p(0),target=p(endS);arrow(ctx,start.x,start.y,target.x,target.y,palette.orange,3);
 const tx=515,ty=-160-76*Math.PI,len=Math.hypot(tx,ty);
 arrow(ctx,start.x,start.y,start.x+tx/len*145,start.y+ty/len*145,palette.gray,2);
 dot(ctx,start.x,start.y,palette.ink,7);dot(ctx,target.x,target.y,palette.orange,7);
 label(ctx,'z₁：雜訊端',start.x-50,start.y+36,palette.ink,18);
 label(ctx,`zᵣ：r=${r.toFixed(2)}`,Math.min(570,target.x+10),Math.max(32,target.y-20),palette.orange,18);
 label(ctx,'跨區間位移 = −(1−r)u',300,250,palette.orange,17);
 label(ctx,'瞬時速度對應的反向切線',45,35,palette.muted,16);
}
document.getElementById('mean-r').addEventListener('input',drawMean);
drawNoise();drawODE();drawMean();renderRoute(true);
