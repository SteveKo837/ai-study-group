(() => {
  const panel = document.querySelector('#panel-continue');
  const one = s => panel.querySelector(s);
  const each = (s,fn) => panel.querySelectorAll(s).forEach(fn);
  const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
  const pressed = (selector,fn) => each(selector,b=>b.setAttribute('aria-pressed',String(fn(b))));
  let k=1, file='cut';
  const first=45;
  function align(){
    const begin=file==='cut'?first-k:0, offset=first-begin, read=Math.max(0,offset-k);
    const before=first-k;
    const row=(title,values)=>'<div class="ct-track"><b>'+title+'</b>'+repeat(7,i=>values(40+i))+'</div>';
    const tile=(t,v)=>'<span class="'+t+'">'+v+'</span>';
    const tone=f=>f>=first?'ct-new':f>=before?'ct-old':'ct-idle';
    one('#ct-axis').innerHTML=`
      <div class="ct-caption">原舞檔從第 ${begin} 幀開始　·　offset ＝ ${offset}</div>
      <div class="ct-tracks">
        ${row('原片幀號',f=>tile('ct-number',f))}
        ${row('檔內索引',f=>tile(f===first?'ct-point':f<begin?'ct-out':tone(f),f<begin?'–':f-begin))}
        <div class="ct-move"><b>讀取起點</b><div style="grid-column:${before-38} / 8;--span:${k+1}">${k?`<span>←</span><strong>${k} 幀</strong>`:'↓'}</div><i>offset</i></div>
        ${row('動作支',f=>tile(f<before?'ct-out':'ct-pose',f<before?'':f))}
        ${row('生成支',f=>tile(tone(f),f<before?'':f<first?f:'新'))}
      </div>
      <div class="ct-key"><span class="ct-pose">原舞</span><span class="ct-old">上一段生成圖</span><span class="ct-new">要生成的新幀</span></div>
      <div class="ct-answer">檔內起點　${offset} − ${k} ＝ ${read}<br>對應原片第 ${begin+read} 幀${k?'，兩支從這一拍對齊':'，直接開始新段落'}</div>`;
  }
  function pack(){
    const n=Number(one('#ct-count').value), raw=n+k, rest=raw-1;
    const g=Math.ceil(rest/4), length=1+4*g, pad=length-raw;
    const kind=i=>i<k?'ct-old':i<raw?'ct-new':'ct-pad';
    one('#ct-n').value=n;
    pressed('[data-n]',b=>Number(b.dataset.n)===n);
    one('#ct-groups').innerHTML=`
      <div class="ct-key"><span class="ct-old">續接 ${k}</span><span class="ct-new">新幀 ${n}</span><span class="ct-pad">補齊 ${pad}</span></div>
      <div class="ct-caption">${raw} 幀先取出第 1 張，剩下 ${rest} 張分組</div>
      <div class="ct-packets" aria-hidden="true">
        <div class="ct-single"><div><i class="${kind(0)}"></i></div>首幀</div>
        ${repeat(g,j=>`<div class="${j===g-1?'ct-final':''}"><div>${repeat(4,i=>`<i class="${kind(1+j*4+i)}"></i>`)}</div>${j+1}</div>`)}
      </div>
      <div class="ct-caption">首幀 ＋ ${g} 組 ＝ ${g+1} 個影片時格</div>
      <div class="ct-zoom">
        <strong>原舞第 ${g} 組　·　${pad?`有 ${4-pad} 張，缺 ${pad} 張`:'剛好 4 張，不用補'}</strong>
        <div>${repeat(4,j=>{
          const i=length-4+j;
          return `<span class="${kind(i)}">${i>=raw?'補齊':i<k?'續接':'新幀'}<small>${i>=raw?'複製末幀':'第 '+(first-k+i)+' 幀'}</small></span>`;
        })}</div>
        <small>原舞從第 ${first-k} 幀讀起${pad?`，最後一張（第 ${first+n-1} 幀）再放 ${pad} 次`:''}。</small>
      </div>
      <div class="ct-mask">
        <strong>生成支的條件遮罩</strong>
        <div aria-hidden="true"><span>1</span>${repeat(g+1,i=>`<span class="${i*4<k?'ct-old':'ct-new'}">${i*4<k?1:0}</span>`)}</div>
        <small>立繪 1 格 ＋ 續接 ${Math.ceil(k/4)} 格已知，剩下 ${g+1-Math.ceil(k/4)} 格待生成</small>
      </div>
      <div class="ct-answer">${k} ＋ ${n} ＋ ${pad} ＝ ${length} 幀<br>解碼後${k?'略過 '+k+' 幀，':''}取索引 ${k}–${raw-1}${pad?'，裁尾 '+pad+' 幀':''}<br>輸出第 45–${first+n-1} 幀，共 ${n} 幀</div>`;
  }
  each('.ct-k',e=>{
    e.innerHTML='<strong>續接</strong><button data-k="0">0 幀</button><button data-k="1">1 幀</button><button data-k="5">5 幀（推算）</button>';
  });
  function update(){
    pressed('[data-file]',b=>b.dataset.file===file);
    pressed('[data-k]',b=>Number(b.dataset.k)===k);
    align();pack();
  }
  each('[data-file]',b=>b.onclick=()=>{file=b.dataset.file;update()});
  each('[data-k]',b=>b.onclick=()=>{k=Number(b.dataset.k);update()});
  each('[data-n]',b=>b.onclick=()=>{one('#ct-count').value=b.dataset.n;pack()});
  one('#ct-count').oninput=pack;
  update();
})();
