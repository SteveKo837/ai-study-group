
const nasDialog=document.getElementById('nas-image-dialog');document.getElementById('nas-image-open').onclick=()=>{document.getElementById('nas-enlarged-image').src=document.querySelector('#nas-image-open img').src;nasDialog.showModal()};document.getElementById('nas-image-close').onclick=()=>nasDialog.close();
document.querySelectorAll('[data-paper-image]').forEach(b=>b.onclick=()=>{const source=b.querySelector('img');const dest=document.getElementById('nas-enlarged-image');dest.src=source.src;dest.alt=source.alt;nasDialog.setAttribute('aria-label','論文原圖放大');nasDialog.showModal()});
const slides=[...document.querySelectorAll('.slide')];let current=0;
const notes=document.getElementById('notes'), counter=document.getElementById('counter'), progress=document.getElementById('progress');
function show(n,hash=true){current=Math.max(0,Math.min(slides.length-1,n));slides.forEach((s,i)=>{s.classList.toggle('active',i===current);s.setAttribute('aria-hidden',String(i!==current&&!document.body.classList.contains('reading')))});counter.textContent=`${current+1} / ${slides.length}`;progress.style.width=((current+1)/slides.length*100)+'%';document.getElementById('notes-text').textContent=slides[current].dataset.notes;document.title=`${current+1}. ${slides[current].querySelector('h1').textContent} · 讀書會`;if(hash)history.replaceState(null,'','#'+(current+1));document.getElementById('prev').disabled=current===0;document.getElementById('next').disabled=current===slides.length-1;if(document.body.classList.contains('reading'))slides[current].scrollIntoView({behavior:'instant'});else window.scrollTo(0,0)}
function toggleNotes(){const active=notes.classList.toggle('show');document.getElementById('notes-toggle').setAttribute('aria-pressed',String(active))}
function toggleOverview(){document.getElementById('overview').classList.toggle('show')}
function fullscreen(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{})}
document.getElementById('prev').onclick=()=>show(current-1);document.getElementById('next').onclick=()=>show(current+1);document.getElementById('notes-toggle').onclick=toggleNotes;document.getElementById('overview-toggle').onclick=toggleOverview;document.getElementById('overview-close').onclick=toggleOverview;document.getElementById('fullscreen').onclick=fullscreen;document.getElementById('reading').onclick=()=>{const on=document.body.classList.toggle('reading');document.getElementById('reading').textContent=on?'投影片':'閱讀版';show(current)};
document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]'))return;if(['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='Escape'){notes.classList.remove('show');document.getElementById('notes-toggle').setAttribute('aria-pressed','false');document.getElementById('overview').classList.remove('show');return}if(document.getElementById('overview').classList.contains('show'))return;if(['ArrowRight','PageDown',' '].includes(e.key)){if(e.target.tagName==='BUTTON'&&e.key===' ')return;e.preventDefault();show(current+1)}if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();show(current-1)}if(e.key==='Home')show(0);if(e.key==='End')show(slides.length-1);if(e.key.toLowerCase()==='n')toggleNotes();if(e.key.toLowerCase()==='o')toggleOverview();if(e.key.toLowerCase()==='f')fullscreen()});
const grid=document.getElementById('overview-grid');slides.forEach((s,i)=>{const b=document.createElement('button');const small=document.createElement('small');small.textContent=String(i+1).padStart(2,'0')+' / '+s.dataset.group;const strong=document.createElement('strong');strong.textContent=s.querySelector('h1').textContent;b.append(small,strong);b.onclick=()=>{toggleOverview();show(i)};grid.append(b)});window.addEventListener('hashchange',()=>{const n=Number(location.hash.slice(1));if(Number.isFinite(n)&&n>0)show(n-1,false)});
(()=>{
  const root=document.getElementById('dream-replay-interactive');
  if(!root)return;
  const get=id=>root.querySelector('#dream-replay-'+id);
  // Immutable simulator data. Only the replay transition reads hidden outcomes.
  const firstRecorded=Object.freeze([
    {id:'r',parent:null,score:0,depth:0,x:320,y:28},
    {id:'A1',parent:'r',score:.35,depth:1,x:100,y:118},
    {id:'A2',parent:'A1',score:.48,depth:2,x:100,y:208},
    {id:'A3',parent:'A2',score:.52,depth:3,x:100,y:298},
    {id:'B1',parent:'r',score:.28,depth:1,x:320,y:118},
    {id:'B2',parent:'B1',score:.86,depth:2,x:320,y:208},
    {id:'B3',parent:'B2',score:.91,depth:3,x:320,y:298},
    {id:'C1',parent:'r',score:.60,depth:1,x:540,y:118},
    {id:'C2',parent:'C1',score:.64,depth:2,x:540,y:208},
    {id:'C3',parent:'C2',score:.95,depth:3,x:540,y:298}
  ].map(n=>Object.freeze(n)));
  const secondScores=Object.freeze({r:0,A1:.30,A2:.42,A3:.98,B1:.45,B2:.61,B3:.70,C1:.60,C2:.66,C3:.75});
  const worlds=Object.freeze({
    tau1:firstRecorded,
    tau2:Object.freeze(firstRecorded.map(node=>Object.freeze({...node,score:secondScores[node.id]})))
  });
  let recorded=worlds.tau1;
  const budget=6, workers=2, branchLimit=3;
  let recordedBest=Math.max(...recorded.map(n=>n.score));
  let visible,selected,newly,rounds,phase,history,latest;
  let pastStates=[];
  // These toy policies see only revealed observations, never recorded or the answer toggle.
  // Teaching bounds are known in advance: three root branches, at most three steps per branch.
  function chooseBatch(observed,mode){
    const calls=observed.length-1, remaining=budget-calls;
    if(remaining<=0)return [];
    const leaves=observed.filter(n=>n.id!=='r'&&n.depth<3&&!observed.some(child=>child.parent===n.id)).sort((a,b)=>a.id.localeCompare(b.id));
    if(mode==='depth')return leaves.length?[leaves[0].id]:['r'];
    const branches=observed.filter(n=>n.parent==='r').length;
    if(mode==='propose'){
      if(branches<branchLimit)return ['r'];
      const ranked=leaves.slice().sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
      return ranked.length?[ranked[0].id]:[];
    }
    const batch=[];
    if(branches<2)batch.push('r');
    for(const node of leaves){if(batch.length>=Math.min(workers,remaining))break;batch.push(node.id)}
    return batch.slice(0,Math.min(workers,remaining));
  }
  const observations=()=>recorded.filter(n=>visible.has(n.id)).map(({id,parent,score,depth})=>({id,parent,score,depth}));
  const bestScore=()=>Math.max(0,...observations().map(n=>n.score));

  // Hypothetical completed runs for rho 0, .25, .5, .75, matching valid prefixes.
  // These scoring-only records never enter chooseBatch or observations.
  const cachedRhoRuns={
    tau1:{
      depth:[{rho:0,n:0,s:0,k:0},{rho:.25,n:1,s:.35,k:1},{rho:.5,n:3,s:.52,k:3},{rho:.75,n:5,s:.86,k:5}],
      parallel:[{rho:0,n:0,s:0,k:0},{rho:.25,n:1,s:.35,k:1},{rho:.5,n:3,s:.48,k:2},{rho:.75,n:5,s:.86,k:3}],
      propose:[{rho:0,n:0,s:0,k:0},{rho:.25,n:1,s:.35,k:1},{rho:.5,n:3,s:.60,k:3},{rho:.75,n:5,s:.95,k:5}]
    },
    tau2:{
      depth:[{rho:0,n:0,s:0,k:0},{rho:.25,n:1,s:.30,k:1},{rho:.5,n:3,s:.98,k:3},{rho:.75,n:5,s:.98,k:5}],
      parallel:[{rho:0,n:0,s:0,k:0},{rho:.25,n:1,s:.30,k:1},{rho:.5,n:3,s:.45,k:2},{rho:.75,n:5,s:.98,k:3}],
      propose:[{rho:0,n:0,s:0,k:0},{rho:.25,n:1,s:.30,k:1},{rho:.5,n:3,s:.60,k:3},{rho:.75,n:5,s:.75,k:5}]
    }
  };
  const lambda=.10;
  const normalizedQuality=s=>Math.max(0,Math.min(1,s/recordedBest));
  function scoringRows(){
    const rows=cachedRhoRuns[get('world').value][get('policy').value].map(row=>({...row,a:normalizedQuality(row.s)}));
    rows.push(phase==='done'?{rho:1,n:visible.size-1,s:bestScore(),a:normalizedQuality(bestScore()),k:rounds}:null);
    return rows;
  }
  function replayScore(rows){
    if(rows.some(row=>!row))return null;
    const B=recorded.length-1;
    const distinct=rows.filter((row,index)=>rows.findIndex(other=>other.n===row.n&&other.a===row.a)===index);
    const frontier=distinct.filter(row=>!distinct.some(other=>other.n<=row.n&&other.a>=row.a&&(other.n<row.n||other.a>row.a))).sort((a,b)=>a.n-b.n);
    let H=0,priorQuality=0;
    frontier.forEach(row=>{H+=(row.a-priorQuality)*(B-row.n)/B;priorQuality=row.a});
    const P=rows.reduce((total,row)=>total+(row.n>0?row.k/row.n:0),0)/5;
    return {H,P,V:H-lambda*P};
  }
  function renderScore(){
    const rows=scoringRows(),score=replayScore(rows);
    const tree=get('world').selectedOptions[0].textContent,policy=get('policy').selectedOptions[0].textContent;
    get('score-context').textContent=`${tree} × ${policy}；歷史共 ${recorded.length-1} calls，歷史最佳分數 ${recordedBest.toFixed(2)}。a = 已找到最佳分數／歷史最佳分數。`;
    get('score-rows').innerHTML=rows.map((row,index)=>`<tr class="${index===4?'replay-score-live':''}"><td>${index===4?'1.00':row.rho.toFixed(2)}</td><td>${index===4?(row?'本次互動已完成':'本次互動：待完成'):'假設已算好'}</td><td>${row?row.n:'—'}</td><td>${row?row.a.toFixed(3):'—'}</td><td>${row?row.k:'—'}</td></tr>`).join('');
    get('score-open').textContent=score?'查看五種 ρ 計分':'查看前四種 ρ';
    const summary=score?`H = ${score.H.toFixed(3)} · P = ${score.P.toFixed(3)} · λ = 0.10 → Vᵢᵐ = ${score.V.toFixed(3)}`:'前四種 ρ 已算好；完成本次 ρ = 1 回放後，即可合併計算 Vᵢᵐ。';
    get('bottom').textContent=summary;
    get('score-total').textContent=score?summary:'尚缺第 5 種 ρ 的完成結果，暫不計算 Vᵢᵐ。';
    get('score-total').dataset.complete=String(Boolean(score));
    if(score){get('score-total').dataset.h=score.H;get('score-total').dataset.p=score.P;get('score-total').dataset.v=score.V}
    else{delete get('score-total').dataset.h;delete get('score-total').dataset.p;delete get('score-total').dataset.v}
  }

  function render(){
    const answers=get('answers').checked;
    get('svg').innerHTML=recorded.filter(n=>n.parent).map(n=>{
      const parent=recorded.find(p=>p.id===n.parent);
      return `<path class="replay-edge" d="M${parent.x},${parent.y+24} L${n.x},${n.y-24}"/>`;
    }).join('')+recorded.map(n=>{
      const known=visible.has(n.id), showAnswer=known||answers;
      const classes=['replay-node',known?'is-visible':'',selected.includes(n.id)?'is-selected':'',newly.includes(n.id)?'is-new':''].join(' ');
      const label=showAnswer?n.id:'?';
      const score=n.id==='r'?'初始工作區':showAnswer?`${known?'':'答案 '}${n.score.toFixed(2)}`:'未揭露';
      return `<g class="${classes}" data-node="${n.id}" data-revealed="${known}" transform="translate(${n.x},${n.y})"><title>${known?n.id+'，策略已可見':answers?n.id+'，僅教學者可見；策略未收到此答案':'尚未揭露，策略看不到此節點的觀察'}</title><rect x="-67" y="-24" width="134" height="50" rx="8"/><text y="-2">${label}</text><text class="replay-node-score" y="18">${score}</text></g>`;
    }).join('');
    get('svg').setAttribute('aria-label',`${get('world').selectedOptions[0].textContent} 固定歷史樹；策略已可見 ${[...visible].join('、')}。${answers?'完整答案僅供教學者查看。':'未揭露節點以問號表示。'}`);
    get('calls').textContent=visible.size-1;
    get('rounds').textContent=rounds;
    get('best').textContent=bestScore().toFixed(2);
    get('visible').textContent='策略可讀：'+[...visible].join('、');
    get('log').innerHTML=history.slice(-3).map(row=>`<li>第 ${row.round} 輪：${row.transitions.join('；')}</li>`).join('');
    get('back').disabled=pastStates.length===0;
    get('step').disabled=phase==='done';
    get('step').textContent=phase==='reveal'?'下一步：揭露記錄結果':phase==='done'?'本次回放已停止':'下一步：策略選 batch';
    if(phase==='reveal'){
      get('phase').textContent='① 策略已選點，等待回放器';
      get('message').textContent=selected.length>1?'這輪同批選出兩個起點，代表 2 個平行 calls；按下一步才揭露結果，輪數只增加 1。':'只依目前可見資訊選出 batch。此時還沒揭露結果，calls 與完成輪數都不變。';
      get('batch').textContent='C = { '+selected.join(', ')+' }'+(selected.length>1?' · 2 calls（平行）':'');
    }else if(phase==='done'){
      get('phase').textContent='本次回放結束';
      get('message').textContent=`已達教學策略的 6 calls 上限。完成 ${rounds} 輪；另有 ${recorded.length-visible.size} 筆歷史結果仍未揭露。`;
      get('batch').textContent='本次 (n, a) = ('+(visible.size-1)+', '+(bestScore()/recordedBest).toFixed(3)+')';
    }else if(rounds===0){
      get('phase').textContent='① 策略選點';
      get('message').textContent=get('policy').value==='propose'?'優先從 r 開新分支；三條分支開齊後，再延伸目前最高分的可延伸節點。':'目前只知道根節點 r。按下一步，先讓策略決定要選誰。';
      get('batch').textContent='C = 尚未決定';
    }else{
      get('phase').textContent=`② 第 ${rounds} 輪結果已揭露`;
      get('message').textContent='回放器取出已存好的後繼與分數，加入可見子樹；下一輪策略才能使用這些新觀察。';
      get('batch').textContent='新增：'+latest.join('、')+(latest.length>1?' · 2 calls（同一批）':'');
    }
    renderScore();
  }
  function reset(){recorded=worlds[get('world').value];recordedBest=Math.max(...recorded.map(n=>n.score));pastStates=[];visible=new Set(['r']);selected=[];newly=[];rounds=0;phase='decide';history=[];latest=[];render()}
  get('step').addEventListener('click',()=>{
    if(phase==='done')return;
    pastStates.push(structuredClone({visible:[...visible],selected,newly,rounds,phase,history,latest}));
    if(phase==='decide'){
      newly=[];
      selected=chooseBatch(observations(),get('policy').value);
      if(!selected.length){phase='done';render();return}
      phase='reveal';render();return;
    }
    const children=selected.map(id=>recorded.find(n=>n.parent===id&&!visible.has(n.id))).filter(Boolean);
    const transitions=selected.map(id=>{const child=children.find(n=>n.parent===id);return child?`${id} → ${child.id} (${child.score.toFixed(2)})`:`${id} → 無後繼`});
    children.forEach(child=>visible.add(child.id));
    rounds++;
    newly=children.map(n=>n.id);latest=newly.slice();
    history.push({round:rounds,transitions});selected=[];
    phase=visible.size-1>=budget?'done':'decide';
    render();
  });
  get('back').addEventListener('click',()=>{
    const prior=pastStates.pop();
    if(!prior)return;
    visible=new Set(prior.visible);selected=prior.selected;newly=prior.newly;rounds=prior.rounds;phase=prior.phase;history=prior.history;latest=prior.latest;
    render();
  });
  get('reset').addEventListener('click',reset);
  get('policy').addEventListener('change',reset);
  get('world').addEventListener('change',reset);
  get('answers').addEventListener('change',render);
  get('score-open').addEventListener('click',()=>get('score-dialog').showModal());
  get('score-close').addEventListener('click',()=>get('score-dialog').close());
  reset();
})();
(()=>{
  const root=document.getElementById('dream-online-interactive');
  if(!root)return;
  const get=id=>root.querySelector('#dream-online-'+id);
  // Fixed teaching outcomes replace real LLM generation and evaluation only in this demo.
  const fakeScores={A1:.30,A2:.42,A3:.98,B1:.45,B2:.61,B3:.70,C1:.60,C2:.66,C3:.75};
  // A fixed illustrative controller, selecting only legal current root/leaf nodes.
  const batches=[['r'],['r','A1'],['r','B1'],['A2','C1'],['B2','C2']];
  let nodes,selected,newly,rounds,phase,work,past=[];
  const bestScore=()=>Math.max(0,...nodes.map(n=>n.score));
  function makeCandidate(parent){
    const branch=parent==='r'?'ABC'[nodes.filter(n=>n.parent==='r').length]:parent[0];
    const depth=parent==='r'?1:Number(parent.slice(1))+1;
    const id=branch+depth;
    return {id,parent,score:fakeScores[id],depth,x:{A:100,B:320,C:540}[branch],y:28+depth*90,workspace:'snapshot-'+id};
  }
  function render(){
    get('svg').innerHTML=nodes.filter(n=>n.parent).map(n=>{const parent=nodes.find(p=>p.id===n.parent);return `<path class="online-edge" d="M${parent.x},${parent.y+24} L${n.x},${n.y-24}"/>`}).join('')+nodes.map(n=>`<g class="online-node ${selected.includes(n.id)?'is-selected':''} ${newly.includes(n.id)?'is-new':''}" data-online-node="${n.id}" data-parent="${n.parent||''}" data-score="${n.score}" transform="translate(${n.x},${n.y})"><title>${n.id==='r'?'初始工作區':n.id+'，新產生的候選、工作區快照與分數 '+n.score.toFixed(2)}</title><rect x="-67" y="-24" width="134" height="50" rx="8"/><text y="-2">${n.id}</text><text class="online-score" y="18">${n.id==='r'?'初始工作區':n.score.toFixed(2)}</text></g>`).join('');
    get('svg').setAttribute('aria-label',`當前已生成 ${nodes.length-1} 個候選：${nodes.map(n=>n.id).join('、')}。未生成的節點尚不存在於當前樹。`);
    get('calls').textContent=nodes.length-1;
    get('rounds').textContent=rounds;
    get('best').textContent=bestScore().toFixed(2);
    get('back').disabled=past.length===0;
    get('step').disabled=phase==='done';
    get('step').textContent=phase==='execute'?'下一步：生成與評估':phase==='done'?'τ₂ 已記錄':'下一步：策略選 batch';
    if(phase==='execute'){
      get('phase').textContent='① 策略已選點，分派 workers';
      get('message').textContent='各 worker 恢復選定工作區，由 LLM 產生新候選，再交給 Evaluator 評估（此處為模擬）。';
      get('batch').textContent='C = { '+selected.join(', ')+' }'+(selected.length===2?' · 2 calls（平行）':'');
      get('workers').innerHTML=selected.map((id,i)=>`<li>Worker ${i+1}：恢復 ${id} → 生成＋評估</li>`).join('');
    }else if(phase==='done'){
      get('phase').textContent='③ 記錄為歷史樹 τ₂';
      get('message').textContent='已完成 5 輪，保存所有候選的工作區、分數與父子關係，將 τ₂ 加入歷史池 H（示意）。';
      get('batch').textContent='H ← H ∪ { τ₂ }';
      get('workers').innerHTML=work.map((row,i)=>`<li>Worker ${i+1}：${row.parent} → ${row.id}，分數 ${row.score.toFixed(2)}</li>`).join('');
    }else if(rounds===0){
      get('phase').textContent='① Python 策略選點';
      get('message').textContent='當前只有初始工作區 r。策略根據目前探索樹，選擇要啟動的工作。';
      get('batch').textContent='C = 尚未決定';
      get('workers').innerHTML='';
    }else{
      get('phase').textContent=`② 第 ${rounds} 輪已生成並評估`;
      get('message').textContent='新候選保存成子節點；策略在下一輪可使用這些新觀察，繼續開分支或延伸葉節點。';
      get('batch').textContent='新增：'+newly.join('、')+(newly.length===2?' · 2 calls（同一批）':'');
      get('workers').innerHTML=work.map((row,i)=>`<li>Worker ${i+1}：${row.parent} → ${row.id}，分數 ${row.score.toFixed(2)}</li>`).join('');
    }
    get('history').textContent=phase==='done'?'τ₂：9 個非根節點，歷史最佳分數 0.98。':'目前仍在建構本次探索樹，尚未記錄成 τ₂。';
    get('bottom').textContent=phase==='done'?'後續 Offline 可選用這棵 τ₂：按記錄揭露結果，不再呼叫 Discovery agent 生成新候選。':'Online：恢復選定工作區 → LLM 產生新候選 → Evaluator 評估 → 加入新節點。';
  }
  function reset(){nodes=[{id:'r',parent:null,score:0,depth:0,x:320,y:28,workspace:'initial'}];selected=[];newly=[];rounds=0;phase='decide';work=[];past=[];render()}
  get('step').addEventListener('click',()=>{
    if(phase==='done')return;
    past.push(structuredClone({nodes,selected,newly,rounds,phase,work}));
    if(phase==='decide'){selected=batches[rounds].slice();newly=[];phase='execute';render();return}
    work=selected.map(parent=>makeCandidate(parent));
    nodes.push(...work);newly=work.map(n=>n.id);selected=[];rounds++;
    phase=rounds===batches.length?'done':'decide';render();
  });
  get('back').addEventListener('click',()=>{const previous=past.pop();if(!previous)return;({nodes,selected,newly,rounds,phase,work}=previous);render()});
  get('reset').addEventListener('click',reset);
  reset();
})();

const initial=Number(location.hash.slice(1));show(Number.isFinite(initial)&&initial>0?initial-1:0);
