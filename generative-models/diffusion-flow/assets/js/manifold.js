/* 個人流形實驗：原圖照錄，文字依腳本與快取校正；未重新執行模型。 */
const experimentFigure=(file,width,height,alt,caption)=>`<figure class="experiment-figure"><a class="figure-open" href="assets/images/${file}" data-figure aria-label="放大：${alt}"><img src="assets/images/${file}" width="${width}" height="${height}" alt="${alt}" loading="lazy" decoding="async"><span class="figure-action">點圖放大檢視</span></a><figcaption>${caption}</figcaption></figure>`;
const methodDetails=(title,body)=>`<details class="method-details"><summary>${title}</summary><div>${body}</div></details>`;
const manifoldArt=`<svg viewBox="0 0 480 300" role="img" aria-label="嵌在高維空間裡的彎曲曲面；曲面上的彎曲路徑與穿過內側的直線"><defs><linearGradient id="surface-fill" x2="0" y2="1"><stop stop-color="#c7e6d5"/><stop offset="1" stop-color="#edf5ef"/></linearGradient></defs><path d="M36 186 Q118 45 233 125 T437 106 L420 237 Q302 283 213 204 T36 269 Z" fill="url(#surface-fill)" stroke="#9bbbaf"/>${[0,1,2,3,4].map(i=>`<path d="M${36+i*3} ${186+i*20} Q118 ${45+i*25} 233 ${125+i*20} T${437-i*4} ${106+i*32}" fill="none" stroke="#9bbbaf" stroke-width="1"/>`).join('')}<path d="M70 164 Q134 90 232 146 T408 154" fill="none" stroke="#136f65" stroke-width="4"/><path d="M70 164 L408 154" stroke="#cc6a41" stroke-width="2.5" stroke-dasharray="7 6"/><circle cx="70" cy="164" r="7" fill="#172f34"/><circle cx="408" cy="154" r="7" fill="#136f65"/><text x="44" y="48" font-family="sans-serif" font-size="15" fill="#136f65">LOW-DIMENSIONAL STRUCTURE</text><text x="145" y="285" font-family="sans-serif" font-size="14" fill="#5a6c72">嵌入高維空間的概念示意</text></svg>`;
reportPages.push({
 id:'manifold',short:'自然影像與流形',eyebrow:'Manifold Hypothesis · Pixel Geometry',title:'像素很多，<br>自由度卻少得多。',
 lead:'一張照片可以有數十萬個像素數值，但自然影像的結構並不會均勻填滿所有可能的組合。從三組高維像素實驗，建立生成模型要學什麼的幾何直覺。',
 tags:['流形假說','三組個人實驗','銜接 Score Matching'],art:manifoldArt,
 thesis:'自然影像通常集中在高維像素空間中的低維結構附近。彎曲路徑、少數內在參數與方向敏感性，提供理解這個「流形假說」的三個切入點。',
 sections:[
 {id:'hypothesis',nav:'流形假說',label:'THE GEOMETRIC INTUITION',title:'把影像想成高維空間裡的一個點',html:`
 <p>將 RGB 影像攤平，一張 256 × 256 的圖就是 <strong>196,608 維向量</strong>。這個空間中，任意獨立組合像素大多只會得到雜訊；人臉、飛機、光照與材質，則帶來強烈的結構與相依關係。</p>
 <div class="two-col"><div class="panel"><h3>外在維度 · Ambient dimension</h3><p>儲存一張圖所需的數值數量。解析度提高，像素空間的維度就跟著增加。</p></div><div class="panel green"><h3>內在維度 · Intrinsic dimension</h3><p>描述某個影像家族變化所需的局部自由度。例如固定一張照片，只改旋轉與亮度，就由兩個參數控制。</p></div></div>
 <p>「流形」可以先想成一張嵌在高維空間中的彎曲曲面：局部能用較少的座標描述，整體卻不必是一個平面。<strong>低內在維度，也不等於只要幾個線性 PCA 主成分就能完整表示。</strong></p>
 ${pipeline([['彎曲性','像素平均與生成路徑'],['低維性','兩個參數形成影像曲面'],['方向性','相近距離、不同視覺結果']])}
 <p class="caption">本頁圖像來自個人探索實驗。它們示範受控影像家族與模型的幾何行為，沒有估計所有自然影像的內在維度或流形厚度。真實資料還包含感測雜訊、量化與細微紋理，因此使用「集中在結構附近」的描述。</p>`},
 {id:'curvature',nav:'圖 1 · 彎曲路徑',label:'CURVATURE · 圖 1',title:'兩張清楚人臉的像素平均，可能變成重影',html:`
 <p>固定人臉 DDPM，以兩個隨機種子產生端點 Face A、Face B，比較<strong>像素直線內插</strong>與<strong>初始雜訊 SLERP 後完整 DDIM 生成</strong>的路徑。每個結果都在原始 196,608 維像素空間比較。</p>
 ${eq('x<sub>linear</sub>(λ) = (1−λ)x<sub>A</sub> + λx<sub>B</sub>','紅線：直接混合兩張輸出影像的 RGB 像素。')}
 ${eq('x<sub>gen</sub>(λ) = G( SLERP(z<sub>A</sub>, z<sub>B</sub>; λ) )','藍線：在初始高斯雜訊之間球面內插，再由固定 DDIM 生成器 G 產生每張影像。λ 是端點內插比例。')}
 ${experimentFigure('fig1-diffusion-manifold.png',3630,1892,'圖 1：像素直線混合與 DDIM 雜訊內插生成路徑的 PCA 投影、人臉影格和距離曲線','原圖照錄。圖內「manifold」指取樣的模型生成路徑；曲線上的距離是到 13 個生成樣本的最近 L₂ 距離，並非到完整自然影像流形的真實距離。')}
 <div class="term-grid"><div><strong>97.4% · 線性投影</strong><p>前三個 PCA 分量保留這 13 個生成樣本的變異；藍色路徑明顯彎曲。</p></div><div><strong>50.9 · 中點距離</strong><p>λ=0.5 的像素混合，到已取樣生成路徑的最近 L₂ 距離約為 50.9。</p></div><div><strong>重影 vs. 結構連續變化</strong><p>像素平均疊加兩套五官；這組生成路徑保留較一致的人臉結構。</p></div></div>
 <p class="takeaway">自然影像的合理變化，未必沿著像素直線前進。這組人臉實驗中，生成路徑呈現彎曲，而直接混合會產生重影。</p>
 ${methodDetails('實驗設定與距離怎麼算',`<ul><li>模型：google/ddpm-ema-celebahq-256；種子 5、9；DDIM 設定 η=0。腳本預設 40 次取樣更新，現有快取未記錄實際步數。</li><li>兩個端點均為模型生成的人臉。z 是形狀為 3 × 256 × 256 的初始高斯雜訊，沒有經過 LDM 的 autoencoder。</li><li>λ 均勻取 13 點。PCA 直接使用完整像素向量，重算解釋變異為 97.409%。</li><li>距離定義為 d(x)=minⱼ ‖x−x<sub>gen</sub>(λⱼ)‖₂，RGB 範圍為 [0,1]。生成樣本到自身的距離為零，是參考集合的構造結果，不能當成獨立的真實度驗證。</li><li>一條生成曲線的彎曲不能證明整個自然影像支撐集非凸；SLERP 也沒有保證每個結果一定真實，或給出流形上的最短路徑。</li></ul>`)}`},
 {id:'coordinates',nav:'圖 2 · 內在座標',label:'INTRINSIC DIMENSION · 圖 2',title:'78 萬維的影像，可以只由兩個參數控制',html:`
 <p>取一張 512 × 512 × 3 的實拍飛機照片，只改變<strong>影像平面的旋轉角 θ</strong>與<strong>像素亮度倍率 α</strong>。25 個角度乘上 9 個亮度，共得到 225 張影像；每張有 786,432 個數值。</p>
 ${eq('x(θ, α) = clip( α · Rotate(x<sub>base</sub>, θ), 0, 1 )','θ ∈ [−75°, +75°]，α ∈ [0.55, 1.30]。這是受控的二參數影像家族。')}
 ${experimentFigure('fig2-image-manifold-surface.png',3630,1716,'圖 2：飛機影像的旋轉與亮度變化形成 PCA 曲面，Isomap 展開為扇形座標','左：完整像素向量的線性 PCA，前三個分量解釋 80.2% 變異。右：Isomap 使用像素距離建立鄰近關係，得到與旋轉、亮度變化對應的二維結構。')}
 <div class="two-col"><div class="panel"><h3>左圖：低維不必是平面</h3><p>兩個參數在像素空間中形成彎曲的影像家族。3D 投影保留大部分變異，剩餘 19.8% 仍在其他主成分，不能說其餘維度全部為空。</p></div><div class="panel green"><h3>右圖：由鄰近關係找座標</h3><p>Isomap 擬合時沒有輸入 θ、α 標籤，也能得到連續的扇形結構。座標與參數有對應趨勢，但不保證半徑精確等於亮度、角度精確等於旋轉。</p></div></div>
 <p class="takeaway">外顯像素數量，與控制變化的自由度，是兩回事。這個例子用兩個參數，就能在 786,432 維空間裡描述一整族影像。</p>
 ${methodDetails('實驗設定與可推論的範圍',`<ul><li>來源：assets/aircraft_512.png。旋轉採 bicubic 插值與背景補邊，再裁切；α 為 RGB 乘法後截斷，屬影像變換，並非完整相機曝光模型或三維視角變換。</li><li>Isomap 使用原始像素歐氏距離、8 個鄰居與 2 個輸出座標。擬合後使用已知標籤調整軸向正負與著色。</li><li>二參數是實驗預先控制的自由度，不是從所有自然影像估計出的內在維度；飽和、裁切等也可能造成局部退化。</li><li>生成模型的 latent 可以承載更有用的表示，但不必是最小維度、唯一或可逆的流形內在座標。</li></ul>`)}`},
 {id:'directions',nav:'圖 3 · 方向差異',label:'DIRECTION MATTERS · 圖 3',title:'離原圖一樣遠，視覺結果卻可以差很多',html:`
 <p>從同一張生成的人臉出發，選兩條不同雜訊內插生成路徑 A、B，再對照一個經去噪器有限差分與正交化構造的<strong>近似法向擾動</strong>。各欄比較約 72、114、155、185 的像素 L₂ 距離。</p>
 ${experimentFigure('fig3-diffusion-tangent-vs-normal.png',3630,1980,'圖 3：兩條生成路徑與近似法向擾動在相近像素距離下的人臉結果','原圖照錄。圖內「strict normal」與「Jacobian verification」應讀作模型依賴的有限差分近似分析；不是完整自然影像流形之法空間的嚴格驗證。A 與擾動列的 L₂ 對齊，B 列為近似對齊。')}
 <div class="two-col"><div class="panel green"><h3>前兩排：沿生成家族變化</h3><p>五官、髮型與外觀逐漸改變。到約 184.5 的 L₂ 距離時，畫面仍有清楚的人臉結構。</p></div><div class="panel"><h3>第三排：近似法向擾動</h3><p>相近的像素位移量，以高頻彩色雜訊的形式出現。方向不同，造成的視覺變化也不同。</p></div></div>
 ${eq('MSE = '+frac('‖Δx‖₂²','D')+'，　PSNR = 10 log₁₀ '+frac('1','MSE'),'固定維度 D、RGB 範圍 [0,1] 時，相同 L₂ 就有相同 MSE 與 PSNR。')}
 <p class="takeaway">像素距離只描述改變多少，沒有描述怎麼改。相同 MSE／PSNR，可以對應語意改變或雜訊污染，無法單靠它們判斷視覺真實度。</p>
 ${methodDetails('距離、切向與法向近似的細節',`
 ${table(['比較列','四欄 L₂ 距離（四捨五入）','構造'],[['生成路徑 A','71.9 / 113.7 / 155.2 / 184.5','初始雜訊種子 5 → 9'],['生成路徑 B','70.9 / 113.3 / 155.8 / 184.5','初始雜訊種子 5 → 7，內插參數校準'],['擾動列','對齊 A 的 L₂','構造方向後縮放，並截斷像素到 [0,1]']])}
 <ul><li>兩條生成路徑使用不同端點，沒有明確構造為兩個正交的潛空間方向。初始切向候選是相鄰生成樣本的有限割線。</li><li>腳本在離散噪聲時間 t=80，以對稱有限差分估計去噪器的方向響應；圖中 0.99、0.98、0.02 是該設定下的響應範數。擾動幅度有限，且不同方向使用不同幅度，不能直接當成精確 Jacobian 投影。</li><li>範數接近 1 不等於方向完全保留。QR 僅消去兩個已取樣候選方向，與它們的內積小於 10⁻¹⁷，不代表與未知的完整切空間正交。</li><li>大步長的像素截斷會再改變位移方向。此圖支持方向敏感的直覺，並未嚴格測量流形厚度。</li><li>A 與擾動列對應 PSNR 約為 15.8、11.8、9.1、7.6 dB；B 列距離略有差異，PSNR 也並非逐欄完全相同。</li></ul>`)}`},
 {id:'bridge',nav:'如何銜接去噪',label:'FROM GEOMETRY TO GENERATION',title:'如果資料集中在低維結構附近，為什麼要加噪？',html:`
 <p>若理想化地假設資料只支撐在低維流形上，它相對完整像素空間不一定有一般的機率密度，直接寫 <span class="math">∇ log p<sub>data</sub>(x)</span> 會遇到定義問題。加入非零高斯雜訊，能把分布平滑到周圍空間，讓模型學習各噪聲尺度的 score。</p>
 ${pipeline([['集中、複雜的資料','低維結構附近'],['非零高斯加噪','建立平滑的 pₜ'],['學習 score','∇ₓ log pₜ(x)'],['反向生成','逐步接近資料分布']])}
 ${note('<strong>兩種「路徑」要分開。</strong> 圖 1 的 λ 在不同生成結果間內插；Diffusion 的 t 是單次生成的噪聲時間。帶噪中間樣本通常離開乾淨影像結構，反向過程才逐步接近資料分布，並非全程貼著乾淨流形走。')}
 <p><a href="#ddpm">DDPM</a> 從機率模型推導去噪目標，<a href="#score">Score Matching</a> 從密度梯度推導生成方向。兩條路線會在高斯加噪的公式相遇。</p>
 ${methodDetails('Q&A 備用：為什麼不用像素切向直接 Euler 步進？',`
 <p>彎曲曲面上的局部切線，只描述局部方向。有限步長向前走可能偏離曲面；實際效果還受方向估計、步長、去噪器與截斷影響。</p>
 ${experimentFigure('exp-pixel-tangent-loop.png',3300,1920,'備用實驗：像素切向 Euler、加一次去噪修正，以及完整 DDIM 內插生成的比較','探索性對照：24 步、每步名義 L₂ 步長 10；切向近似使用 t=80，單步去噪修正使用 t=40。圖內「exact manifold retraction」只是原圖標籤，完整 DDIM 並非已驗證的精確流形投影。')}
 <p>這組設定中，純 Euler 出現重影，增加一次去噪後較平滑但有過度平滑現象。完整 DDIM 生成使用不同計算量；此對照沒有隔離所有因素，不能推論像素 Euler 必然失敗，或把失敗全部歸因於曲率。</p>`)}`},
 {id:'sources',nav:'實驗與參考資料',label:'PROVENANCE & READING',title:'原始實驗與理論依據',html:`
 <p>圖像與數值取自 <code>img_proj_tmp</code> 的既有輸出，並依腳本與 NumPy 快取核對；本次沒有重新執行模型。圖像保持原檔，解讀以本頁圖說與方法說明為準。</p>
 ${table(['材料','用途'],[['diffusion_manifold_fig1.py','人臉 DDIM 雜訊內插、像素平均、PCA 與最近樣本距離'],['generate_manifold_figures_512.py','飛機旋轉／亮度影像家族、PCA 與 Isomap'],['diffusion_manifold_fig3.py','不同生成路徑與近似法向擾動的 L₂ 比較'],['pixel_tangent_loop_exp.py','Euler 與單步去噪修正備用實驗'],['assets/ddim_slerp_5_9.npz 等快取','已生成影像、內插比例與距離核對']])}
 ${refs([
 ['Generative Modeling by Estimating Gradients of the Data Distribution','https://arxiv.org/abs/1907.05600','Song & Ermon · NeurIPS 2019；流形假說下 score 的困難與多尺度噪聲建模。'],
 ['Denoising Diffusion Implicit Models','https://arxiv.org/abs/2010.02502','Song et al. · ICLR 2021；確定性生成與初始雜訊內插的背景。'],
 ['What Regularized Auto-Encoders Learn from the Data-Generating Distribution','https://arxiv.org/abs/1211.4246','Alain & Bengio · JMLR 2014；去噪、score 與局部幾何的理論背景，含小噪聲等條件。'],
 ['google/ddpm-ema-celebahq-256','https://huggingface.co/google/ddpm-ema-celebahq-256','實驗使用的像素空間人臉 DDPM。模型識別以本地腳本為準；本頁並非使用 Stable Diffusion。']])}
 <p class="caption">內容類型：前三組圖與 Euler 對照為個人探索實驗；將結果連到生成模型的幾何直覺屬分析性詮釋。查核與整理日期：2026-12-16。</p>`}
 ]
});
