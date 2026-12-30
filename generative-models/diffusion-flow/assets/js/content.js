/* 報告內容與頁面結構。公式採原生 HTML 排版，無外部字型或數學 CDN 依賴。 */
const mathBlock=(tex,boxed=false)=>'<div class="dd-eq'+(boxed?' result':'')+'">'+katex.renderToString(tex,{displayMode:true,throwOnError:true,strict:'error'})+'</div>';
const formula=parts=>mathBlock(parts.raw[0]);
const result=parts=>mathBlock(parts.raw[0],true);
const frac=(a,b)=>`<span class="frac"><span>${a}</span><span>${b}</span></span>`;
const eq=(formula,caption='')=>`<div class="equation"><div class="math" role="math">${formula}</div>${caption?`<div class="equation-caption">${caption}</div>`:''}</div>`;
const note=t=>`<div class="notice">${t}</div>`;
const pipeline=items=>`<div class="flowline">${items.map((x,i)=>`${i?'<span class="connector" aria-hidden="true">→</span>':''}<div class="flowbox ${i===items.length-1?'accent':''}"><strong>${x[0]}</strong><span>${x[1]}</span></div>`).join('')}</div>`;
const samplingFigure=(name,title,width,height,alt,caption)=>`
 <figure class="experiment-figure"><a class="figure-open" data-figure data-title="${title}" href="assets/videos/${name}.mp4" aria-label="放大${title}動畫"><video muted autoplay loop playsinline preload="metadata" width="${width}" height="${height}" src="assets/videos/${name}.mp4" aria-label="${alt}"></video><span class="figure-action">放大播放動畫</span></a><figcaption>${caption}</figcaption></figure>`;
const table=(heads,rows)=>`<div class="table-wrap"><table><thead><tr>${heads.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const refs=items=>`<ol class="sources">${items.map(x=>`<li><a href="${x[1]}" target="_blank" rel="noopener noreferrer">${x[0]}</a><span>${x[2]}</span></li>`).join('')}</ol>`;
const heroArt=(kind)=>`<svg viewBox="0 0 480 300" role="img" aria-label="${kind==='mean'?'以平均速度連接生成軌跡的兩端':'從雜訊分布到資料分布的概念圖'}"><defs><pattern id="grid-${kind}" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#cedbd4"/></pattern></defs><rect x="0" y="0" width="480" height="300" rx="18" fill="url(#grid-${kind})"/><path d="M65 224 C110 38 335 275 412 76" fill="none" stroke="#c1d3c8" stroke-width="40" opacity=".35"/><path d="M65 224 C110 38 335 275 412 76" fill="none" stroke="#136f65" stroke-width="2.5"/><path d="M75 245 C165 76 260 264 401 95" fill="none" stroke="#9bb9a8" stroke-width="1.2"/><path d="M53 202 C150 11 335 239 424 58" fill="none" stroke="#9bb9a8" stroke-width="1.2"/>${kind==='mean'?'<path d="M65 224 L412 76" stroke="#cc6a41" stroke-width="3"/><circle cx="236" cy="151" r="6" fill="#cc6a41"/>':''}${[0,1,2,3,4,5,6].map(i=>`<circle cx="${45+(i*37)%62}" cy="${183+(i*23)%77}" r="${2+i%3}" fill="#839f91"/>`).join('')}<circle cx="65" cy="224" r="7" fill="#172f34"/><circle cx="412" cy="76" r="8" fill="#136f65"/><circle cx="412" cy="76" r="18" fill="none" stroke="#136f65" opacity=".25"/><text x="40" y="283" font-family="sans-serif" font-size="13" fill="#5a6c72">NOISE</text><text x="386" y="33" font-family="sans-serif" font-size="13" fill="#136f65">DATA</text></svg>`;
const stablePage={
 id:'stable',short:'Stable Diffusion',eyebrow:'Latent Space · Conditioning · Architecture',title:'先壓縮，再生成。',
 lead:'高解析影像生成的成本，來自每一步都要處理大量像素。Latent Diffusion 把昂貴的生成過程，搬進較小的表示空間。',tags:['LDM · CVPR 2022','SDXL · 2023','銜接 SD3 · 2024'],
 thesis:'LDM 改變的是生成所在的表示空間。SDXL 沿用 latent diffusion 並改善規模與條件；SD3 再改變生成目標與網路主幹。',
 sections:[
 {id:'latent',nav:'為什麼是 latent',label:'THE BOTTLENECK',title:'把感知壓縮，與生成分布建模分開',html:`
 <p>LDM 先讓 autoencoder 保存足以重建影像的資訊，再在壓縮表示上訓練 diffusion。神經網路不必在每個去噪步驟都直接處理完整 RGB 影像。</p>
 <div class="panel"><div class="panel-title"><h3>空間尺寸與通道數，要一起比較</h3><span class="badge">f=8 的示意配置</span></div>
 ${pipeline([['影像 x','512 × 512 × 3'],['Encoder E','空間下採樣 8 倍'],['Latent z','64 × 64 × 4'],['Decoder D','還原 RGB 影像']])}
 <p class="caption">此為常見 SD 配置的尺寸示意。原始 LDM 論文同時研究不同壓縮倍率與 KL／VQ regularization；不能把所有 LDM 都視為固定 4 通道。</p></div>
 <p>上例每步處理的空間位置從 262,144 降到 4,096，但這不等於整個系統必然加速 64 倍；通道數、網路架構與編解碼成本也要計算。</p>
 ${note('<strong>壓縮也帶來上限。</strong> Autoencoder 重建時丟失的精細資訊，會成為最終生成品質的瓶頸。')}`},
 {id:'two-stages',nav:'兩階段訓練',label:'LDM · TRAINING & INFERENCE',title:'先學會重建，再學會在 latent 裡生成',html:`
 <figure class="experiment-figure"><a class="figure-open" data-figure data-title="Latent Diffusion Model · Figure 3" href="assets/images/ldm-figure-3.png" aria-label="放大 LDM 架構圖"><img loading="lazy" width="1334" height="818" src="assets/images/ldm-figure-3.png" alt="左側編碼器將影像轉成 latent，中央 U-Net 在 latent 空間逐步去噪，右側的文字、語意圖或影像條件透過 cross-attention 或串接傳入。最後由解碼器還原影像。"><span class="figure-action">點圖放大檢視</span></a><figcaption>Rombach et al.（2022）· Figure 3。左側的編碼器與解碼器負責轉換影像和 latent。中央的 U-Net 在 latent 空間去噪，右側的條件則透過 cross-attention 或串接（concat）引導生成。</figcaption></figure>
 <h3>第一階段 · 訓練 Autoencoder</h3>
 <p>Encoder 把影像 x 壓縮成 z，Decoder 再從 z 重建影像。採用 KL 正規化時，Autoencoder 的訓練目標可簡寫為</p>
 ${result`\begin{aligned}\mathcal L_{\mathrm{AE}}&=\mathcal L_{\mathrm{rec}}+\lambda_p\mathcal L_{\mathrm{perc}}\\&\quad+\lambda_{\mathrm{KL}}\mathcal L_{\mathrm{KL}}+\lambda_{\mathrm{adv}}\mathcal L_{\mathrm{adv}}\end{aligned}`}
 <p>前兩項用 L1 和 LPIPS 比較原圖與重建圖的像素和感知特徵。第三項用 KL 散度約束 latent 分布，第四項透過 PatchGAN 改善局部紋理。判別器另有自己的訓練目標。</p>
 <h3>第二階段 · 固定 Autoencoder，訓練 Diffusion</h3>
 <p>將影像編碼成 latent，加入雜訊，讓去噪網路學習預測雜訊。</p>
 ${eq('L<sub>LDM</sub> = E [ ‖ ε − ε<sub>θ</sub>(z<sub>t</sub>,t,c) ‖² ]','與 DDPM 的簡化雜訊預測形式相似，但輸入改成壓縮後的 latent；c 是條件表示。')}
 <h3>文字生圖時怎麼走？</h3>
 ${pipeline([['高斯 latent 雜訊','從 prior 取樣'],['條件去噪','U-Net 重複更新 latent'],['VAE decoder','將最終 latent 解碼成影像']])}
 <p>純文字生圖不需要先把一張輸入圖送進 encoder；encoder 主要用於訓練資料編碼，以及 img2img／編輯等有輸入圖的情境。</p>`},
 {id:'conditioning',nav:'文字如何控制影像',label:'CROSS-ATTENTION & CFG',title:'文字條件，如何進入去噪網路？',html:`
 <p>文字編碼器先把 prompt 轉成表示。LDM 的 cross-attention 讓影像特徵向文字 tokens 讀取資訊，影響每一步去噪。</p>
 ${eq('Attention(Q,K,V) = softmax('+frac('QK<sup>T</sup>','√d')+')V','Q 來自當前影像／latent 的網路特徵；K、V 來自文字條件的投影。這是架構介面，不是另一個生成模型。')}
 <p><strong>Classifier-Free Guidance（CFG）</strong>則在取樣時，結合有條件與無條件的預測，強化對 prompt 的遵循。</p>
 ${eq('ε̂ = ε<sub>uncond</sub> + w(ε<sub>cond</sub> − ε<sub>uncond</sub>)','本式 w=1 為普通有條件預測；w>1 為加強 guidance。不同文獻對 w 的定義可能差 1。')}
 <p>訓練時隨機移除條件，讓同一個網路學會有條件與無條件去噪。推論時通常要計算兩份預測，可批次執行，但計算量仍需納入成本。</p>
 ${note('Guidance 太強可能犧牲多樣性、造成過飽和或其他失真；更高的 guidance scale 不保證畫質更好。')}`},
 {id:'sdxl',nav:'SDXL 與 refiner',label:'SDXL · 2023',title:'在 latent diffusion 上，改善規模、條件與細節',html:`
 ${table(['設計','SDXL 的做法','目的'],[['更大 U-Net','2.6B parameters；SD 1.x 約 860M','增加生成模型容量並調整 attention 配置'],['雙文字編碼器','CLIP ViT-L ＋ OpenCLIP ViT-bigG','結合文字 token 表示與 pooled embedding'],['Micro-conditioning','輸入原圖尺寸、裁切位置等資訊','讓模型知道影像的處理條件'],['多長寬比訓練','依 aspect ratio 分 buckets','支援約 1024² 面積的不同構圖'],['可選 refiner','另一個專注低噪聲區間的 LDM','改善局部背景、臉部與材質品質']])}
 <div class="panel green"><h3>Refiner 精修細節，維持原本影像尺寸</h3>
 ${pipeline([['Base','建立影像內容'],['低噪聲 latent','仍保留大部分結構'],['Refiner','修整生成後期細節']])}
 <p>原論文的 refiner 使用高品質、高解析資料，專注於 1,000 個噪聲尺度中靠近乾淨端的前 200 個。這描述訓練區間，不代表推論一定跑 200 步。</p>
 <p>可接手 base 尚未完成的低噪聲 latent；原論文也描述對 base 生成結果重新加噪、再以 SDEdit 精修。兩種流程都不以放大影像尺寸為主要目的。</p></div>
 ${note('「1024×1024 精修後仍為 1024×1024」與「1024×1024 放大到 2048×2048」是不同任務。後者才是 super-resolution 的尺寸提升。')}`},
 {id:'sd3',nav:'從 SDXL 走到 SD3',label:'TWO INDEPENDENT CHANGES',title:'表示空間、訓練目標與 backbone，是三個不同選擇',html:`
 ${table(['層次','SDXL','SD3 技術報告'],[['表示空間','Autoencoder latent','仍在 autoencoder latent'],['生成訓練路線','Latent diffusion','Rectified flow，搭配 timestep sampling 設計'],['生成主幹','U-Net','MM-DiT'],['條件融合','文字 cross-attention 等','文字與影像獨立權重，透過 joint attention 交換資訊']])}
 <p>SD3 保留壓縮影像的核心想法，並改用 Rectified Flow 與可擴展的多模態 Transformer。文字與影像在 MM-DiT 中各有參數，但在共同 attention 中互相作用。</p>
 <p class="takeaway">Latent space 決定「在哪裡生成」；U-Net／Transformer 決定「用什麼網路」；diffusion／flow 決定「學什麼生成動態」。</p>`},
 {id:'sources',nav:'本頁論文',label:'READING LIST',title:'本頁使用的論文與官方說明',html:refs([
 ['High-Resolution Image Synthesis with Latent Diffusion Models','https://arxiv.org/abs/2112.10752','Rombach et al. · CVPR 2022；wiki 來源為 arXiv v2。'],
 ['SDXL: Improving Latent Diffusion Models','https://arxiv.org/abs/2307.01952','Podell et al. · 本報告依 2023 年 arXiv v1，refiner 見 §2.5。'],
 ['SDXL Refiner 1.0 官方 Model Card','https://huggingface.co/stabilityai/stable-diffusion-xl-refiner-1.0','補充接手最後去噪步驟與 SDEdit 兩種使用方式。'],
 ['Scaling Rectified Flow Transformers for High-Resolution Image Synthesis','https://arxiv.org/abs/2403.03206','Esser et al. · 2024；Stable Diffusion 3 技術報告。']])}
 ]
};
const reportPages=[
{
 id:'flow',short:'Flow Matching / Rectified Flow',eyebrow:'Velocity Field · Coupling · Reflow',title:'直接學習，<br>資料該怎麼移動。',
 lead:'既然生成可以寫成 ODE，能否直接設計一條分布路徑，訓練模型預測沿途的速度？這是 Flow Matching 的出發點。',tags:['Flow Matching · ICLR 2023','Rectified Flow · 2022','從瞬時速度到軌跡'],
 thesis:'線性條件插值提供容易取得的訓練目標；最小平方學到的是 marginal velocity，其生成軌跡仍可能彎曲。',
 sections:[
 {id:'paths',nav:'從雜訊到資料',label:'TIME CONVENTION',title:'先指定如何連接資料與雜訊',html:`
 <p>本報告在 Flow Matching 與 MeanFlow 統一使用：<strong>t=0 是資料 x，t=1 是雜訊 ε</strong>。生成時從 1 積分到 0。Rectified Flow 原文可採相反方向，公式的正負號要一起轉換。</p>
 ${eq('z<sub>t</sub> = (1−t)x + tε，　b = '+frac('dz<sub>t</sub>','dt')+' = ε−x','b 是一筆資料與雜訊配對的 sample-conditional velocity，這條條件插值是直線。')}
 ${pipeline([['隨機配對','x ∼ pdata，ε ∼ N(0,I)'],['抽樣時間 t','算出 zₜ'],['已知速度 b','ε − x'],['速度網路','輸入 zₜ、t，預測速度']])}
 <p>Flow Matching 的廣義框架不只限於這條直線，也可以選擇 Gaussian／diffusion 等 probability paths。這裡用線性路徑，方便銜接 Rectified Flow 與 MeanFlow。</p>`},
 {id:'objective',nav:'CFM 如何訓練',label:'SIMULATION-FREE TRAINING',title:'不必先模擬 ODE，也有可以監督的速度',html:`
 ${eq('L<sub>CFM</sub> = E<sub>x,ε,t</sub> [ ‖ v<sub>θ</sub>(z<sub>t</sub>,t) − (ε−x) ‖² ]','直接回歸條件速度；訓練一個樣本時，只需要資料、雜訊與時間的插值。')}
 <p>同一個位置 <span class="math">z<sub>t</sub></span>，可能來自多組不同的 <span class="math">(x,ε)</span>。網路只看到位置與時間，無法知道是哪一組；最小平方的理想解是這些速度的條件平均。</p>
 ${eq('v(z,t) = E [ ε−x ∣ z<sub>t</sub>=z ]','這個 marginal velocity 才是生成 ODE 使用的場；它不同於每一組配對的條件速度 b。')}
 ${eq(frac('dz<sub>t</sub>','dt')+' = v<sub>θ</sub>(z<sub>t</sub>,t)，　z<sub>1</sub> ∼ N(0,I)','推論時仍需積分 ODE，由 t=1 走到 t=0。')}
 ${note('<strong>Simulation-free 指訓練。</strong> 它不表示標準 Flow Matching 在推論時不用多步取樣。')}`},
 {id:'curvature',nav:'為什麼仍需多步',label:'STRAIGHT PAIRS ≠ STRAIGHT FLOW',title:'條件路徑是直線，生成軌跡仍可能彎曲',html:`
 <p>不同直線配對在空間中交會時，marginal velocity 是多種可能方向的平均。沿這個場移動，途中遇到的平均方向會改變，所以實際生成軌跡不保證是直線。</p>
 <div class="panel"><div class="panel-title"><h3>步數越少，Euler 近似可能偏離多少？</h3><span class="badge">可計算的旋轉 ODE 玩具例</span></div><canvas id="ode-demo" class="visual-canvas" width="760" height="330" role="img" aria-label="旋轉 ODE 的精確曲線及 Euler 近似"></canvas><div class="controls"><label for="ode-steps">Euler 步數</label><input id="ode-steps" type="range" min="1" max="40" value="5"><output class="value" id="ode-value" for="ode-steps">5 步</output></div><div class="legend"><span>精確 ODE 軌跡</span><span class="orange">Euler 近似</span></div><p id="ode-error" class="caption"></p><p class="caption">這是固定旋轉速度場的數值積分示例，沒有訓練 Flow Matching 模型。它只說明曲率與離散化誤差，不代表任一論文的品質數據。</p></div>
 ${eq('z<sub>r</sub> ≈ z<sub>t</sub> − (t−r) v<sub>θ</sub>(z<sub>t</sub>,t)','一步 Euler 只使用起點的瞬時速度；當方向在區間內持續變化時，不能直接代表總位移。')}`},
 {id:'rectified',nav:'Rectification 與 reflow',label:'RECTIFIED FLOW',title:'讓路徑更直，降低少步積分的困難',html:`
 ${table(['概念','做法','要記住的邊界'],[['Rectification','從端點的線性插值回歸速度，再以 ODE 建立新的 coupling','新的生成軌跡仍不保證完全直線'],['Reflow','以既有 flow 產生的起點／終點重新配對，再次訓練','多了一輪資料生成與訓練成本'],['Distillation','學習 teacher 的端點輸出等訊號，壓成少步或一步','會承受 teacher 與蒸餾誤差']])}
 ${pipeline([['初始端點配對','例如獨立 noise／data'],['訓練 flow','得到可積分的速度場'],['重新配對端點','沿 flow 取樣'],['再次訓練','Reflow']])}
 <p>原始 Rectified Flow 論文在適當條件下，證明 rectification 的新 coupling 對凸 transport costs 非增加。這不表示已求得資料分布間唯一或精確的全域最優運輸。</p>
 <p>Reflow 的實驗優勢主要在低步數區間；大量步數下也可能因模型近似誤差而變差。Flow Matching 與 Rectified Flow 有高度重疊的線性插值訓練，但兩篇論文的理論建構與重點不同。</p>`},
 {id:'reflow',nav:'Reflow 取樣比較',label:'1-RECTIFIED VS. 2-RECTIFIED FLOW',title:'只走一步，能分出兩個峰嗎？',html:`
 <p>左欄是第一代 Rectified Flow，右欄用第一代生成的起點與終點配對，重新訓練出第二代。上排各走 50 步，下排各走 1 步。</p>
 ${samplingFigure('reflow','Reflow 取樣比較',1300,1060,'上排兩個模型都能生成雙峰。下排只走一步，第一代的樣本集中在兩峰中間，第二代的樣本已分成上下兩群。','看下排的橘色樣本。只走一步時，第一代落在兩峰之間，第二代已能分出兩群。虛線只連接起點與終點。這支動畫採用 t 從 0 到 1 的生成方向，與本頁前面的時間記號相反。')}`},
 {id:'comparison',nav:'接到 SD3 與 MeanFlow',label:'WHAT CHANGES NEXT?',title:'更直的路徑，與跨區間的平均速度',html:`
 <p>SD3 在 latent space 使用 Rectified Flow，搭配 logit-normal timestep sampling、MM-DiT、多文字編碼器與高解析訓練。最終效果來自整體設計，不能全歸因於單一 loss。</p>
 ${table(['方法','主要學什麼','少步生成的思路'],[['Flow Matching','瞬時 marginal velocity v(z,t)','用數值 solver 積分'],['Rectified Flow／reflow','速度場與重新耦合的端點','讓軌跡更適合粗粒度積分'],['MeanFlow','某個時間區間的平均速度 u(z,r,t)','讓一次更新直接表示跨區間位移']])}
 <p class="takeaway">下一頁的問題：如果路徑仍然會彎，能不能直接學「這段路總共要移動多少」？</p>`},
 {id:'sources',nav:'本頁論文',label:'READING LIST',title:'本頁使用的論文',html:refs([
 ['Flow Matching for Generative Modeling','https://arxiv.org/abs/2210.02747','Lipman et al. · ICLR 2023；wiki 來源為 arXiv v2。'],
 ['Flow Straight and Fast: Learning to Generate and Transfer Data with Rectified Flow','https://arxiv.org/abs/2209.03003','Liu et al. · 本報告依 2022 年 arXiv v1。'],
 ['Scaling Rectified Flow Transformers for High-Resolution Image Synthesis','https://arxiv.org/abs/2403.03206','Esser et al. · 2024；大型文字生圖應用。'],
 ['Mean Flows for One-step Generative Modeling','https://arxiv.org/abs/2505.13447v1','Geng et al. · 2025；曲率與平均速度的銜接依據。']])}
 ]
},
{
 id:'mean',short:'MeanFlow',eyebrow:'Average Velocity · One-step Generation',title:'不只問現在的方向。<br>直接學整段位移。',lead:'MeanFlow 把瞬時速度換成區間平均速度，從定義推導訓練恆等式，讓單次網路評估可以直接預測生成端點。',tags:['MeanFlow · 2025','Average velocity','1-NFE generation'],
 thesis:'MeanFlow 不必讓實際軌跡完全筆直；它學習沿軌跡的平均速度，用一個向量表示整段位移。',
 sections:[
 {id:'average',nav:'平均速度的直覺',label:'FROM LOCAL TO INTERVAL',title:'瞬時速度看切線，平均速度看兩端',html:`
 <p>Flow Matching 的 <span class="math">v(z,t)</span> 描述此時此地的瞬時速度。若要由時間 <span class="math">t</span> 一次走到 <span class="math">r</span>，我們真正需要的是整段軌跡的總位移。</p>
 <div class="panel"><div class="panel-title"><h3>移動區間端點，比較切線與平均速度</h3><span class="badge">理想場的幾何示意</span></div><canvas id="mean-demo" class="visual-canvas" width="760" height="330" role="img" aria-label="曲線軌跡上瞬時速度切線與區間平均速度弦線"></canvas><div class="controls"><label for="mean-r">目標時間 r</label><input id="mean-r" type="range" min="0" max="90" value="0"><output class="value" id="mean-value" for="mean-r">0.00</output></div><div class="legend"><span>沿途軌跡</span><span class="orange">跨區間位移</span><span class="gray">起點切線方向</span></div><p class="caption">固定 t=1。橘線代表 −(t−r)u 的位移；平均速度 u 等於位移除以帶方向的時間差。這是解析曲線示意，沒有執行 MeanFlow 網路。</p></div>
 ${eq('u(z<sub>t</sub>,r,t) = '+frac('1','t−r')+' ∫<sub>r</sub><sup>t</sup> v(z<sub>τ</sub>,τ) dτ','u 是沿同一條 marginal ODE 軌跡計算的區間平均速度；不是任意兩張資料影像之間的平均。')}
 ${eq('z<sub>r</sub> = z<sub>t</sub> − (t−r) u(z<sub>t</sub>,r,t)','當平均速度精確時，這是總位移的等式，而不是用起點瞬時速度做 Euler 近似。')}`},
 {id:'identity',nav:'MeanFlow Identity',label:'THE KEY IDENTITY',title:'平均速度沒有現成標籤，如何訓練？',html:`
 <p>直接算出精確平均速度，需要積分整條軌跡。MeanFlow 對平均速度的定義微分，推導它與瞬時速度之間的關係，作為訓練依據。</p>
 ${eq('(t−r)u(z<sub>t</sub>,r,t) = ∫<sub>r</sub><sup>t</sup> v(z<sub>τ</sub>,τ) dτ','固定 r，讓 zₜ 隨 ODE 軌跡移動，再對 t 做全微分。')}
 ${eq('u + (t−r) '+frac('du','dt')+' = v，　因此　u = v − (t−r) '+frac('du','dt'),'這就是 MeanFlow Identity。')}
 ${eq(frac('du','dt')+' = v · ∇<sub>z</sub>u + ∂<sub>t</sub>u','全微分包含位置隨時間變動的貢獻；r 在此固定。')}
 <p>當 <span class="math">r→t</span>，區間縮小，平均速度回到瞬時速度。因此 MeanFlow 也能在零區間長度的情況下連接普通 Flow Matching。</p>
 ${note('上式是理想速度場的數學關係。有限容量網路與實際最佳化能否精確滿足它，仍是學習問題；恆等式本身不等於訓練必然收斂的保證。')}`},
 {id:'training',nav:'JVP 與訓練目標',label:'TRAINING WITHOUT A MULTI-STEP TEACHER',title:'用 JVP 計算方向導數，建立訓練 target',html:`
 <p>實作時，抽取資料 <span class="math">x</span>、雜訊 <span class="math">ε</span> 與 <span class="math">r≤t</span>，建立 <span class="math">z<sub>t</sub>=(1−t)x+tε</span>。以可取得的條件速度 <span class="math">b=ε−x</span> 形成訓練訊號。</p>
 ${eq('d = JVP(u<sub>θ</sub> ; (z<sub>t</sub>,r,t), (b,0,1))','Jacobian-vector product 沿 (b,0,1) 的方向計算；不必顯式建立整個 Jacobian。')}
 ${eq('u<sub>target</sub> = b − (t−r)d')}
 ${eq('L = E [ w · ‖ u<sub>θ</sub>(z<sub>t</sub>,r,t) − stopgrad(u<sub>target</sub>) ‖² ]','w 可採原論文的 adaptive loss weighting；本式先省略 guidance 的額外項，凸顯核心訓練結構。')}
 <pre class="code" aria-label="MeanFlow 核心訓練概念碼">z = (1 - t) * x + t * noise
b = noise - x
u, d = jvp(model, (z, r, t), (b, 0, 1))
target = stop_gradient(b - (t - r) * d)
loss = weighted_squared_error(u, target)</pre>
 <p><strong>Stop-gradient</strong> 讓 target 在這次更新中視為常數，避免再對 target 裡的 JVP 做高階反向傳播。JVP 仍需要額外計算，不是免費的。</p>
 <p>原文 ImageNet 設定混合 <span class="math">r=t</span> 與 <span class="math">r≠t</span>；非零區間比例預設為 25%。時間抽樣、loss weighting 與 guidance 都屬於有效配方的一部分。</p>`},
 {id:'one-step',nav:'一步取樣與 guidance',label:'INFERENCE',title:'從 t=1，直接更新到 r=0',html:`
 ${eq('x̂ = ε − u<sub>θ</sub>(ε,0,1)，　ε ∼ N(0,I)','一次生成網路評估預測整段平均速度；若在 latent space 生成，最後還需 VAE decoder。')}
 ${pipeline([['高斯雜訊 ε','t=1'],['MeanFlow 網路','輸入位置與區間 (r=0,t=1)'],['一次區間更新','得到資料／影像 latent'],['必要時解碼','輸出像素影像']])}
 <p>多步生成則把時間切成幾段，每次使用對應區間的平均速度。這與普通 FM 在每一步只預測瞬時速度不同。</p>
 <p>原文將 CFG 納入目標速度場，讓模型學到 guided average velocity，推論時不用再額外組合兩份 conditional／unconditional 網路輸出。</p>
 ${note('<strong>1-NFE 是一次生成網路評估。</strong> 不代表一次浮點運算，也不包含 VAE decoding 等整個系統成本。訓練內建 guidance 也不等於能在推論免費套用任意 CFG 設定。')}`},
 {id:'results',nav:'實驗與整體比較',label:'EVIDENCE & LIMITS',title:'一步生成的結果，要連同條件一起讀',html:`
 <p>以下依 wiki 收錄的 <strong>arXiv v1（2025-05-19）</strong>。數值為作者報告，本報告未重現實驗。</p>
 ${table(['設定','NFE','FID ↓','條件'],[['MeanFlow-XL/2','1','3.43','ImageNet 256² class-conditional；676M，240 epochs'],['MeanFlow-XL/2','2','2.93','同一規模與 240-epoch 設定'],['MeanFlow-XL/2+','2','2.20','更長的 1,000 epochs 與相應配置'],['MeanFlow · U-Net','1','2.92','CIFAR-10 32² 無條件、pixel space']])}
 <p>ImageNet 實驗使用預訓練 VAE 將影像轉成 32×32×4 latent，從零訓練的是 flow generator。這不表示整個系統完全沒有預訓練元件。</p>
 ${table(['主題','學習重點','本次報告要帶走的觀念'],[['DDPM／Score-SDE','雜訊／score 與反向動態','去噪訓練與生成 sampler 可以分開'],['Stable Diffusion','在壓縮 latent 中建模','表示空間、backbone、訓練目標是不同維度'],['Flow Matching／Rectified Flow','瞬時速度與端點 coupling','條件直線不保證 marginal 軌跡筆直'],['MeanFlow','區間平均速度','用總位移支援一步，而非強迫所有軌跡變直']])}
 <p class="takeaway">從「估計此刻如何去噪」，走到「估計這段時間的平均速度」，改變的是模型所學的量，以及推論時如何使用它。</p>`},
 {id:'sources',nav:'本頁論文',label:'READING LIST',title:'本頁使用的論文',html:refs([
 ['Mean Flows for One-step Generative Modeling · v1','https://arxiv.org/abs/2505.13447v1','Geng, Deng, Bai, Kolter & He · 2025-05-19。方法見 §4，實驗見 §5，JVP／實作見附錄 A、B。'],
 ['MeanFlow 官方程式碼','https://github.com/Gsunshine/meanflow','用於後續實作對照；不同 commit 的配方需分別記錄。'],
 ['Flow Matching for Generative Modeling','https://arxiv.org/abs/2210.02747','背景：conditional 與 marginal velocity 的關係。']])+`<p class="caption">本報告依 LLM Wiki 的 MeanFlow 論文頁與既有來源整理；本頁互動圖為教學示意。數學記號依本報告統一時間方向。</p>`}
 ]
},stablePage
];
