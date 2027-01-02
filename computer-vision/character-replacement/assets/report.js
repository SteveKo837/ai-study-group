'use strict';
const $ = (s, root=document) => root.querySelector(s);
const all = (s, root=document) => [...root.querySelectorAll(s)];
const math = (src, displayMode=false) => katex.renderToString(src, {displayMode, throwOnError:true});
const block = src => `<div class="math">${math(src,true)}</div>`;
const tex = String.raw;
const pages = all('article'), bar = $('.tabbar');
const jason = 'https://steveko837.github.io/ai-study-group/generative-models/diffusion-flow/#';
all('[data-ref]').forEach(a=>{ a.href=jason+a.dataset.ref; a.target='_blank'; a.rel='noopener'; });
all('[data-code]').forEach(a=>a.href='https://github.com/Comfy-Org/ComfyUI/blob/7c4390a6f70cd8eb41014d6af52969397a752fc4/'+a.dataset.code);

// Keep prose in HTML and typeset just the math delimiters.
const walker = document.createTreeWalker($('main'),NodeFilter.SHOW_TEXT);
const nodes = [];
while(walker.nextNode()) if(walker.currentNode.data.includes('\\')) nodes.push(walker.currentNode);
for(const node of nodes){
  // DOM text is already decoded. Keep TeX alignment markers intact and append prose as text.
  const fragment=document.createDocumentFragment();
  const expression=/\\\((.*?)\\\)|\\\[(.*?)\\\]/gs;
  let cursor=0;
  for(const match of node.data.matchAll(expression)){
    fragment.append(node.data.slice(cursor,match.index));
    const container=document.createElement('span');
    katex.render(match[1]??match[2],container,{displayMode:match[2]!==undefined,throwOnError:true});
    fragment.append(...container.childNodes);
    cursor=match.index+match[0].length;
  }
  if(cursor){
    fragment.append(node.data.slice(cursor));
    node.replaceWith(fragment);
  }
}
all('table').forEach(table=>{
  const wrapper=document.createElement('div');
  wrapper.className='table-wrap';table.before(wrapper);wrapper.append(table);
});
const dialog=$('dialog'), stage=$('.figure-stage');
all('figure[data-img]').forEach(fig=>{
  const {img,alt}=fig.dataset;
  fig.classList.add('experiment-figure');
  fig.innerHTML=`<a class="figure-open" href="./assets/${img}" aria-label="放大${alt}"><img src="./assets/${img}" alt="${alt}"></a><figcaption>${fig.innerHTML}</figcaption>`;
  $('a',fig).onclick=e=>{
    if(!dialog.showModal)return;
    e.preventDefault();$('h2',dialog).textContent=alt;
    $('img',stage).src=$('img',fig).src;$('img',stage).alt=alt;
    stage.classList.remove('actual-size');$('#zoom').textContent='原始尺寸';
    dialog.showModal();stage.scrollTo(0,0);
  };
});
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
$('#zoom').onclick=e=>{
  e.target.textContent=stage.classList.toggle('actual-size')?'適合視窗':'原始尺寸';
  stage.scrollTo(0,0);
};

const navLink=(p,label)=>`<a class="nav-page" href="#${p.dataset.id}"><small>${label}</small>${p.dataset.name}</a>`;
pages.forEach((page,i)=>{
  const {id,name}=page.dataset;
  page.id='panel-'+id;page.className='page';page.setAttribute('role','tabpanel');
  page.setAttribute('aria-labelledby','tab-'+id);
  bar.insertAdjacentHTML('beforeend',`<button role="tab" id="tab-${id}" aria-controls="${page.id}" data-page="${id}">${name}</button>`);
  const sections=all('section',page);
  const layout=document.createElement('div');layout.className='reading-layout';
  layout.innerHTML=`<aside class="toc" aria-label="${name}目錄"><div class="toc-title">ON THIS PAGE</div></aside><div class="article"></div>`;
  page.append(layout);
  for(const sec of sections){
    const d=sec.dataset;sec.id=id+'-'+d.id;sec.className='report-section';
    sec.insertAdjacentHTML('afterbegin',`<div class="section-label">${d.label}</div>`);
    $('.toc',page).insertAdjacentHTML('beforeend',`<a href="#${id}/${d.id}">${d.nav}</a>`);
    $('.article',page).append(sec);
  }
  $('.article',page).insertAdjacentHTML('beforeend',`<div class="page-navigation">${i?navLink(pages[i-1],'上一個主題'):'<span></span>'}<span class="page-count">${i+1} / ${pages.length}</span>${navLink(pages[(i+1)%pages.length],i===pages.length-1?'重新回顧':'下一個主題')}</div>`);
});
const tabs=all('[role=tab]');
let active;
function progress(){
  const max=document.documentElement.scrollHeight-innerHeight;
  $('#progress').style.width=(max>0?Math.min(100,Math.max(0,100*scrollY/max)):0)+'%';
  const sections=all('section',active),links=all('.toc a',active);
  let i=Math.max(0,sections.findLastIndex(s=>s.getBoundingClientRect().top<145));
  if(scrollY>=max-2)i=sections.length-1;
  links.forEach((a,n)=>{a.classList.toggle('active',i===n);if(i===n)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
}
function route(){
  if(location.hash==='#main'&&active){$('#main').focus();return}
  const [name,anchor]=location.hash.slice(1).split('/');
  active=pages.find(p=>p.dataset.id===name)||pages[0];
  if(active!==pages[0])$('#movie').pause();
  pages.forEach((p,i)=>{
    p.hidden=p!==active;
    tabs[i].setAttribute('aria-selected',String(!p.hidden));tabs[i].tabIndex=p.hidden?-1:0;
  });
  const tab=tabs[pages.indexOf(active)];
  bar.scrollLeft=tab.getBoundingClientRect().left-bar.getBoundingClientRect().left+bar.scrollLeft-(bar.clientWidth-tab.offsetWidth)/2;
  document.title=active.dataset.name+'｜舞蹈影片換角';
  const sec=all('section',active).find(s=>s.dataset.id===anchor);
  if(sec)sec.scrollIntoView({block:'start',behavior:'instant'});
  else window.scrollTo({top:0,behavior:'instant'});
  progress();
}
function go(id){if(location.hash==='#'+id)route();else location.hash=id}
tabs.forEach((tab,i)=>{
  tab.onclick=()=>go(tab.dataset.page);
  tab.onkeydown=e=>{
    const n={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
    if(n===undefined)return;
    e.preventDefault();tabs[n].focus({preventScroll:true});go(tabs[n].dataset.page);
  };
});
window.addEventListener('hashchange',route);
window.addEventListener('scroll',progress,{passive:true});
window.addEventListener('resize',progress);
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');
  if(a&&a.hash===location.hash){e.preventDefault();route()}
});

const video=$('#movie'), clips={kiara:{frames:586,key:293},mori:{frames:978,key:517}};
let clip='kiara';
const frame=()=>Math.min(clips[clip].frames-1,Math.floor(video.currentTime*24+1e-5));
function showFrame(){$('#frame').textContent=`第 ${frame()} 幀`;}
function reveal(){
  video.controls=true;
  $('#play').hidden=true;
}
$('#play').onclick=()=>{reveal();video.play().catch(()=>{video.controls=true})};
video.onplay=reveal;
function seek(n){
  reveal();
  video.pause();video.currentTime=(Math.max(0,Math.min(n,clips[clip].frames-1))+.25)/24;
  showFrame();
}
function choose(id,jump=false){
  if(id!==clip){
    video.pause();video.controls=false;$('#play').hidden=false;video.onloadedmetadata=null;clip=id;
    video.poster=`./assets/${id}.jpg`;video.src=`./assets/${id}.mp4`;
  }
  if(jump){
    if(video.readyState)seek(clips[id].key);
    else video.onloadedmetadata=()=>{seek(clips[id].key);video.onloadedmetadata=null};
  }
  $('#duration').textContent=`${clips[id].frames} 幀　/　24 fps`;
  $('#moment').textContent=`看第 ${clips[id].key} 幀`;
  all('[data-clip]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.clip===clip)));
  showFrame();
}
all('[data-clip]').forEach(b=>b.onclick=()=>choose(b.dataset.clip));
all('[data-seek]').forEach(b=>b.onclick=()=>{choose(b.dataset.seek,true);go('demo')});
$('#back').onclick=()=>seek(frame()-1);
$('#forward').onclick=()=>seek(frame()+1);
$('#moment').onclick=()=>choose(clip,true);
video.ontimeupdate=video.onseeked=showFrame;
choose(clip);

// Each straight path runs from clean data at t=0 to noise at t=1.
const paths=[
  {id:'A',x:3,eps:-1,color:'#087466'},
  {id:'B',x:2,eps:0,color:'#b44e20'},
  {id:'C',x:4,eps:-2,color:'#5553a8'}
].map(p=>({...p,b:p.eps-p.x}));
const pathX=t=>58+354*t, pathY=z=>164-40*(z-1);
const signed=n=>String(n).replace('-','−');
const line=(x1,y1,x2,y2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
const dot=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const label=(x,y,txt,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}">${txt}</text>`;
$('#path-lines').innerHTML=`
  <g stroke="#dfe9e6">${[-2,-1,0,1,2,3,4].map(z=>line(58,pathY(z),412,pathY(z))).join('')}
  ${[0,.25,.5,.75,1].map(t=>line(pathX(t),44,pathX(t),284)).join('')}</g>
  <g fill="#526964">
    ${label(58,22,'乾淨特徵 x','start')}${label(412,22,'雜訊 ε','end')}
    ${label(29,22,'zₜ')}${label(450,312,'t')}
    ${[-2,-1,0,1,2,3,4].map(z=>label(30,pathY(z)+5,signed(z))).join('')}
    ${[0,.25,.5,.75,1].map(t=>label(pathX(t),312,t)).join('')}
  </g>
  <g stroke="#758f89" stroke-dasharray="5 4">${line(58,164,235,164)}${line(235,164,235,284)}</g>
  ${paths.map(({id,x,eps,color})=>`<g fill="${color}" font-weight="700">
    <g stroke="${color}" stroke-width="3">${line(58,pathY(x),412,pathY(eps))}</g>
    ${dot(58,pathY(x),4,color)}${dot(412,pathY(eps),4,color)}
    ${label(71,pathY(x)+27,id)}${label(430,pathY(eps)+5,id,'start')}</g>`).join('')}
  ${dot(235,164,6,'#182f34')}
  <path d="M235 152 V88" stroke="#49635e" fill="none"/>
  <text x="235" y="78" font-weight="650" fill="#182f34" text-anchor="middle">(0.5, 1)</text>`;
$('#path-data').innerHTML=paths.map(({id,color,x,eps,b})=>
  `<tr><th style="color:${color}">${id}</th><td>${x}</td><td>${signed(eps)}</td><td id="value-${id}"></td><td>${signed(b)}</td></tr>`).join('');
function drawPaths(){
  const t=Number($('#mix').value)/100;
  $('#mixout').value=t.toFixed(2);
  const marks=paths.map(({id,x,b,color})=>{
    const z=x+t*b;
    $('#value-'+id).textContent=signed(z.toFixed(2));
    return dot(pathX(t),pathY(z),6,color);
  });
  $('#path-markers').innerHTML=t===.5
    ? `${dot(235,164,14,'#182f3422')}${dot(235,164,7,'#182f34')}`
    : `<g stroke="#6f8881" stroke-dasharray="3 3">${line(pathX(t),44,pathX(t),284)}</g><g stroke="white" stroke-width="1.6">${marks.join('')}</g>`;
  $('#path-note').textContent=t===.5?'三條線都通過同一點。特徵值都是 1，速度卻分別為 −4、−2、−6。':'三個特徵值已經分開。沿著每條直線移動，速度始終不變。';
}
$('#mix').oninput=drawPaths;
$('#crossing').onclick=()=>{$('#mix').value=50;drawPaths()};
drawPaths();

const avgB=paths.reduce((s,p)=>s+p.b,0)/paths.length;
function comparePredictions(){
  const v=Number($('#prediction').value);
  $('#predicted').value=signed(v);
  let sum=0;
  $('#squared-errors').innerHTML=paths.map(({id,b,color})=>{
    const error=(v-b)**2;
    sum+=error;
    return `<div class="err-row"><b style="color:${color}">${id}</b>
      <span>${math(`(${v}-(${b}))^2`)}</span><div class="err-track"><div style="background:${color};width:${error/25*100}%"></div></div><strong>${error}</strong></div>`;
  }).join('');
  const delta=(v-avgB)**2;
  $('#mean-error').innerHTML=`<strong>平均平方誤差　${sum} ÷ 3 ≈ ${(sum/3).toFixed(2)}</strong><span>${delta===0?'已達最低值':`比最低值高 ${delta}`}</span>`;
  all('[data-v]').forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.v)===v)));
}
$('#prediction').oninput=comparePredictions;
all('[data-v]').forEach(btn=>btn.onclick=()=>{$('#prediction').value=btn.dataset.v;comparePredictions()});
comparePredictions();

let offsetRope=36;
function ropeGrid(){
 const x=+$('#rp-col').value;
 $('#rp-col-n').value=x;
 all('[data-shift]').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.shift===offsetRope)));
 $('#rp-grid-pair').innerHTML=[0,1].map(i=>{
  const c=i?'#315f9b':'#087466',off=i?offsetRope:0;
  const xx=8*x+4;
  return `<div style="color:${c}"><b>${i?'動作支 · 原舞':'生成支'}</b><svg viewBox="-12 0 312 155" role="img" aria-label="第 18 列第 ${x} 欄，編碼欄 ${x+off}">
  <defs><pattern id="rg${i}" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0H8V8H0Z" stroke="${c}" fill="${c}" fill-opacity=".055" stroke-opacity=".3" stroke-width=".65"/></pattern></defs>
  <g fill="${c}" font-size="16" font-weight="600"><text x="4" y="21" text-anchor="middle">${off}</text><text x="284" y="21" text-anchor="middle">${off+35}</text><text x="144" y="21" text-anchor="middle">編碼欄 ${x+off}</text></g>
  <rect x="0" y="40" width="288" height="104" fill="url(#rg${i})" stroke="${c}" stroke-opacity=".45"/>
  <rect y="88" width="288" height="8" fill="${c}" opacity=".16"/><rect x="${xx-4}" y="40" width="8" height="104" fill="${c}" opacity=".3"/>
  <path d="M144 27L${xx} 36" stroke="${c}" stroke-width="1.6"/><rect x="${xx-4}" y="88" width="8" height="8" fill="${c}"/><circle cx="${xx}" cy="92" r="10" stroke="${c}" stroke-width="2" fill="none"/></svg>
  <strong>(1, 18, ${x+off})</strong></div>`
 }).join('');
 $('#rp-read').textContent=offsetRope
   ?'時間、列號相同，原舞的編碼欄為 '+x+' ＋ 36 ＝ '+(x+36)+'。'
   :'兩支的時格、列、欄都相同，座標重疊。';
}
all('[data-shift]').forEach(el=>el.onclick=()=>{offsetRope=+el.dataset.shift;ropeGrid()});
$('#rp-col').oninput=ropeGrid;
$('#rp-home').onclick=()=>{offsetRope=36;$('#rp-col').value=17;ropeGrid()};
ropeGrid();

// The film, schedule, and scalar walkthrough use the same six times.
const shiftedTime=(r,alpha)=>alpha*r/((1-r)+alpha*r);
const kiaraSchedule=Array.from({length:6},(_,i)=>{
 const k=1000-Math.floor(i*1000/6),r=k/1000;
 return {k,r,t:shiftedTime(r,5)};
});
const times=kiaraSchedule.map(row=>row.t).concat(0);
const fix=x=>x.toFixed(4);
const factor=x=>x<0?`(${fix(x)})`:fix(x);
function mixBar(container,alpha){
 const bars=container.querySelectorAll('i');
 bars[0].style.width=(1-alpha)*100+'%';bars[1].style.width=alpha*100+'%';
}
mixBar($('#first-mix'),times[1]);
$('#weight-d').textContent=((1-times[1])*100).toFixed(2)+'%';
$('#weight-e').textContent=(times[1]*100).toFixed(2)+'%';
$('#mix-formula').innerHTML=block(tex`z_{t_2}\approx ${fix(1-times[1])}d_1+${fix(times[1])}\varepsilon_1`);
$('#schedule').innerHTML=kiaraSchedule.map(({k,r,t},i)=>`
<button data-schedule="${i}" aria-label="查看第 ${i+1} 步">
<small>第 ${i+1} 步</small><span class="schedule-bars"><i style="height:${r*100}%"></i><i style="height:${t*100}%"></i></span>
<span>${fix(r)}</span><b>${fix(t)}</b></button>`).join('');
function scheduleAt(i){
 const {k,r,t}=kiaraSchedule[i],n=i+1;
 all('[data-schedule]').forEach(bt=>bt.setAttribute('aria-pressed',String(+bt.dataset.schedule===i)));
 $('#schedule-readout').innerHTML=`<div class="tick-journey"><div>取樣刻度 ${math('k_'+n)}<strong>${k}</strong></div><div>原始比例 ${math('r_'+n)}<strong>${r.toFixed(3)}</strong></div><div>採樣時間 ${math('t_'+n)}<strong>${fix(t)}</strong></div><div>模型刻度 ${math(tex`\tau_${n}`)}<strong>${(t*1000).toFixed(2)}</strong></div></div>`+
 block(tex`t_${n}=\frac{5\times ${r.toFixed(3)}}{1+4\times ${r.toFixed(3)}}${i?'\\approx':'='}${fix(t)}`);
}
all('[data-schedule]').forEach(bt=>bt.onclick=()=>scheduleAt(+bt.dataset.schedule));
scheduleAt(1);
(()=>{
 const plot=$('#alpha-plot'), slider=$('#alpha-value');
 let picked=3;
 $('.alpha-picks').innerHTML=kiaraSchedule.map((_,i)=>`<button data-apick="${i}">第 ${i+1} 步</button>`).join('');
 function draw(){
  const width=plot.clientWidth;
  if(!width)return;
  const mobile=width<550, W=Math.max(width,285),left=mobile?54:84,right=W-(mobile?16:29),span=right-left;
  const top=mobile?37:40,h=mobile?204:278,bot=top+h,ay=bot+(mobile?94:107),row=mobile?39:45;
  const X=r=>left+span*r,Y=t=>bot-h*t;
  const a=+slider.value,r=kiaraSchedule[picked].r;
  const palette=['#3969ad','#b55a24','#087466'], entries=[1,2,a].map((v,i)=>({v,c:palette[i],active:i===2}));
  const series=entries.filter(s=>s.active||s.v!==a);
  const ink='#173438',muted='#52696c',grid='#d7e2e2',size=mobile?12:16;
  const label=(x,y,t,col=ink,anchor='middle',bold=500,sz=size)=>`<text x="${x}" y="${y}" fill="${col}" text-anchor="${anchor}" font-size="${sz}" font-weight="${bold}">${t}</text>`;
  const line=(x,y,x1,y1,c=grid,dash='')=>`<line x1="${x}" y1="${y}" x2="${x1}" y2="${y1}" stroke="${c}" stroke-dasharray="${dash}" stroke-width="1.2"/>`;
  const dot=(x,y,c,sel,small=false)=>{
   const radius=small?mobile?2.4:4:mobile?3.3:5;
   return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${c}" stroke="white" stroke-width="1"/>`+(sel?`<circle cx="${x}" cy="${y}" r="${radius+3}" stroke="${c}" stroke-width="1.8" fill="none"/>`:'');
  };
  $('#alpha-num').value=a;
  all('[data-apick]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.apick===picked)));
  $('.alpha-legend').innerHTML=series.map(({v,c})=>`<span style="color:${c}">α = ${v}${v===5?'（Kiara）':''}</span>`).join('');
  let g=label(4,top-15,'採樣時間 t ↑',ink,'start',650)+label(right,top-15,'高雜訊',muted,'end');
  g+=`<rect x="${left}" y="${top}" width="${span}" height="${h/2}" fill="#f0f8f5"/>`;
  const ticks=[0,.25,.5,.75,1];
  for(const n of ticks){
   g+=line(left,Y(n),right,Y(n))+line(X(n),top,X(n),bot)+label(left-12,Y(n)+5,n,muted,'end')+label(X(n),bot+size+7,n,muted);
  }
  g+=label((left+right)/2,bot+2*size+19,'原始比例 r →',ink,'middle',600);
  g+=line(X(r),top,X(r),bot,'#647879','4 4');
  for(const {v,c,active} of series){
   const path=Array.from({length:301},(_,n)=>(n?'L':'M')+X(n/300).toFixed(2)+' '+Y(shiftedTime(n/300,v)).toFixed(2)).join(' ');
   g+=`<path d="${path}" stroke="${c}" stroke-width="${active?3.5:2.5}" fill="none"/>`;
   kiaraSchedule.forEach(({r},i)=>{g+=dot(X(r),Y(shiftedTime(r,v)),c,i===picked)});
  }
  g+=label(left,ay-20,'低雜訊',muted,'start')+label(right,ay-20,'高雜訊',muted,'end')+label((left+right)/2,ay-20,'← 採樣時間 t',ink,'middle',650);
  const foot=ay+(series.length-1)*row;
  g+=`<rect x="${X(.5)}" y="${ay-11}" width="${span/2}" height="${foot-ay+22}" fill="#edf7f3"/>`;
  for(const n of ticks)g+=line(X(n),ay-10,X(n),foot+10,grid,'3 3')+label(X(n),foot+size+12,n,muted);
  series.forEach(({v,c,active},j)=>{
   const y=ay+j*row;
   g+=label(left-11,y+5,'α = '+v,c,'end',650)+line(left,y,right,y,'#bfcfce');
   kiaraSchedule.forEach(({r},i)=>{g+=dot(X(shiftedTime(r,v)),y,c,i===picked,true)});
  });
  const tall=foot+size+26;
  plot.innerHTML=`<svg viewBox="0 0 ${W} ${tall}" role="img" aria-label="上圖以原始比例 r 對照採樣時間 t，下圖是各組 α 的六個 t 值。高雜訊端在右邊。">${g}</svg>`;
  const t=shiftedTime(r,a);
  $('#alpha-reading').innerHTML=`<b>第 ${picked+1} 步　r = ${r.toFixed(3)}</b>　`+series.map(({v,c})=>`<b style="color:${c}">α = ${v} 時，t = ${fix(shiftedTime(r,v))}</b>`).join('　');
  slider.setAttribute('aria-valuetext',`α 為 ${a}，第 ${picked+1} 步的 t 為 ${fix(t)}`);
 }
 slider.oninput=draw;
 all('[data-apick]').forEach(b=>b.onclick=()=>{picked=+b.dataset.apick;draw()});
 $('#alpha-reset').onclick=()=>{slider.value=5;picked=3;draw()};
 let lastWidth=-1;
 new ResizeObserver(()=>{if(plot.clientWidth!==lastWidth){lastWidth=plot.clientWidth;draw()}}).observe(plot);
 draw();
})();

// A separate, fixed scalar example, not recorded model predictions.
const velocity=[.5,-1.1,-.4,-1.5,.25,-.85],noise=[-.3,.4,-.7,1.05,-.05],trace=[];
let z=1.2;
velocity.forEach((v,i)=>{
 const t=times[i],next=times[i+1],eps=noise[i],d=z-t*v;
 const out=next>0?(1-next)*d+next*eps:d;
 trace.push({z,t,v,d,next,eps,out});z=out;
});
$('#steps').innerHTML=trace.map((_,i)=>`<button data-step="${i}" aria-label="第 ${i+1} 步">${i+1}</button>`).join('');
$('#trace').innerHTML=`<div class="table-wrap"><table><thead><tr>${['步 '+math('i'),math('z_{t_i}'),math('t_i'),math('v_i'),math('d_i'),math('t_{i+1}'),math(tex`\varepsilon_i`),'下一步輸入或最終估計'].map(s=>`<th>${s}</th>`).join('')}</tr></thead>
<tbody>${trace.map(({z,t,v,d,next,eps,out},i)=>`<tr><td><button data-step="${i}">${i+1}</button></td>${[z,t,v,d,next,eps].map(x=>`<td>${x===undefined?'未抽取':fix(x)}</td>`).join('')}<td>${math(i===5?'d_6':'z_{t_'+(i+2)+'}')}　${fix(out)}</td></tr>`).join('')}</tbody></table></div>`;
let current=0;
function calculate(i){
 current=Math.max(0,Math.min(5,i));
 const n=current+1,{z,t,v,d,next,eps,out}=trace[current],last=n===6;
 $('#prev').disabled=n===1;$('#next').disabled=last;
 all('[data-step]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.step===current)));
 all('#trace tbody tr').forEach((row,j)=>row.classList.toggle('selected',j===current));
 $('#calculation').innerHTML=`<h3>第 ${n} 步　${n===1?'從雜訊開始':last?'保留最後的乾淨估計':`接收第 ${n-1} 步的結果`}</h3>
 <p>①　模型讀取 ${math(`z_{t_${n}}\\approx${fix(z)}`)} 和 ${math(`t_${n}\\approx${fix(t)}`)}，假設預測速度為 ${math(`v_${n}=${fix(v)}`)}。</p>
 <p>②　用當步的時間回推乾淨值。</p>
 ${block(tex`\begin{aligned}d_${n}&=z_{t_${n}}-t_${n}v_${n}\\&\approx ${fix(z)}-${fix(t)}\times${factor(v)}\\&\approx ${fix(d)}\end{aligned}`)}
 ${last?`<p>③　${math('t_7=0')}，停止加噪。保留 ${math('d_6')}，移除立繪格後交給 VAE。</p>`:
 `<p>③　改用 ${math(`t_${n+1}\\approx${fix(next)}`)}，混入新雜訊 ${math(tex`\varepsilon_${n}=${fix(eps)}`)}。</p>
 <div class="mix-bar" aria-hidden="true"><i></i><i></i></div>
 <div class="mix-labels"><span>估計 ${math('d_'+n)}　${((1-next)*100).toFixed(2)}%</span><span>新雜訊 ${math(tex`\varepsilon_${n}`)}　${(next*100).toFixed(2)}%</span></div>
 ${block(tex`\begin{aligned}z_{t_${n+1}}&=(1-t_${n+1})d_${n}+t_${n+1}\varepsilon_${n}\\&\approx ${fix(1-next)}\times${factor(d)}\\&\quad +${fix(next)}\times${factor(eps)}\\&\approx ${fix(out)}\end{aligned}`)}`}
 <div class="result">${last?'最終乾淨估計':`第 ${n+1} 步的輸入`}　${math((last?'d_6':'z_{t_'+(n+1)+'}')+'\\approx '+fix(out))}</div>`;
 if(!last)mixBar($('#calculation .mix-bar'),next);
 $('#cost').textContent=`生成支已跑 ${40*n} / 240 次 block`;
}
all('[data-step]').forEach(b=>b.onclick=()=>calculate(+b.dataset.step));
$('#prev').onclick=()=>calculate(current-1);
$('#next').onclick=()=>calculate(current+1);
$('#restart').onclick=()=>calculate(0);
calculate(0);route();
window.addEventListener('load',()=>{if(location.hash.includes('/')&&scrollY>0)route()},{once:true});
