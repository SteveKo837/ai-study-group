const noiseDemo=` <div class="panel"><div class="panel-title"><h3>拖曳時間，看資料如何被雜訊淹沒</h3><span class="badge">加噪公式示意</span></div><canvas class="visual-canvas" id="noise-demo" width="760" height="280" role="img" aria-label="乾淨幾何影像與不同時間的加噪影像"></canvas><div class="controls"><label for="noise-time">加噪時間 t</label><input type="range" id="noise-time" min="0" max="100" value="38"><output class="value" id="noise-value" for="noise-time">0.38</output></div><p class="caption">固定一份高斯雜訊，依訊號／雜訊比例顯示加噪結果。這是合成圖形的教學示意，沒有執行生成模型；拖回 t=0 也不是 learned reverse process。</p></div>`;
const lab=(id,title,control,min,max,value,step,extra='')=>`<div class="panel lab"><h3>${title}</h3><canvas class="visual-canvas" id="${id}-plot" width="800" height="340" role="img" aria-label="${title}"></canvas><div class="controls"><label for="${id}-range">${control}</label><input type="range" id="${id}-range" min="${min}" max="${max}" step="${step}" value="${value}"><output class="value" for="${id}-range" id="${id}-out"></output></div>${extra}<p class="caption" id="${id}-caption"></p></div>`;
const DDPM={
 id:'ddpm',short:'DDPM',eyebrow:'Denoising Diffusion Probabilistic Models',title:'從機率模型，<br>推到雜訊預測。',
 lead:'手上只有乾淨影像，為什麼訓練 DDPM 卻要加上雜訊，再讓網路把這份雜訊預測出來？',
 tags:['Maximum Likelihood','Variational Inference','Noise Prediction'],
 thesis:'把整條加噪路徑當成隱變量，逐步拆解 log-likelihood 的下界，就能把生成問題化為一連串高斯分布的比較。最後改用雜訊表示均值，便得到加權的均方誤差。',
 sections:[
 {id:'mle',nav:'1　機率模型與 MLE',label:'01 / 07　MAXIMUM LIKELIHOOD ESTIMATION',title:'怎麼讓模型更容易生成真實影像？',html:`
 <p>假設我們有一群真實影像：</p>
 ${formula`x_1,x_2,\ldots,x_N\sim p_{\text{data}}(x)`}
 <p>假設每張影像都獨立抽自同一個資料分布。我們希望找到一組參數 θ，讓模型生成這批影像的機率盡可能高。</p>
 <p>像素取離散值時，p<sub>θ</sub>(x) 表示生成影像 x 的機率。把像素視為連續值時，p<sub>θ</sub>(x) 表示機率密度。</p>
 ${formula`\begin{aligned}\theta^*&=\arg\max_\theta\prod_{i=1}^N p_\theta(x_i)\\[5pt]&=\arg\max_\theta\sum_{i=1}^N\log p_\theta(x_i)\end{aligned}`}
 <p>固定這批影像，調整 θ 讓上式的乘積最大，就是 <strong>Maximum Likelihood Estimation（MLE）</strong>。因為樣本彼此獨立，可以把各張影像的機率或機率密度相乘。取對數後，連乘變成加總，最佳解保持不變。</p>
 <h3>最大化 log-likelihood，和逼近資料分布有什麼關係？</h3>
 <p>把樣本平均視為母體期望的估計。假設兩個分布有共同的參考測度，且以下期望有限，將 KL divergence 拆開。</p>
 ${formula`\begin{aligned}D_{\mathrm{KL}}(p_{\mathrm{data}}\|p_\theta)&=\mathbb E_{p_{\mathrm{data}}}\!\left[\log\frac{p_{\mathrm{data}}(x)}{p_\theta(x)}\right]\\[5pt]&=\underbrace{\mathbb E_{p_{\mathrm{data}}}[\log p_{\mathrm{data}}(x)]}_{\text{constant in }\theta}-\mathbb E_{p_{\mathrm{data}}}[\log p_\theta(x)]\end{aligned}`}
 <p>第一項與 θ 無關。因此在母體層次，這兩個最佳化問題有相同的解。</p>
 ${result`\arg\max_\theta\mathbb E_{p_{\mathrm{data}}}[\log p_\theta(x)]=\arg\min_\theta D_{\mathrm{KL}}(p_{\mathrm{data}}\|p_\theta)`}
 ${lab('likelihood','移動橘色模型，讓它靠近綠色資料分布','模型平均值 μ',-3,3,-1.4,0.1)}
 <p class="takeaway">目標已經明確。接下來要解決的是，如何用一個能生成影像的模型來計算 p<sub>θ</sub>(x)？</p>`},
 {id:'latent',nav:'2　隱變量模型',label:'02 / 07　LATENT VARIABLE MODEL',title:'把生成影像的過程拆成兩步',html:`
 <p>以<a href="#manifold/coordinates">飛機照片</a>為例。旋轉角度與亮度兩個參數，就能控制數十萬個像素值。若只看到照片，這些未被記錄的因素就可以視為隱變量。</p>
 <p>在一般生成模型裡，可以先從簡單的先驗抽出 z，再從條件分布產生影像。這裡以標準高斯先驗為例。</p>
 ${formula`z\sim\mathcal N(0,I)\qquad\longrightarrow\qquad x\sim p_\theta(x\mid z)`}
 <p>訓練資料只給了 x。同一張圖可能由許多不同的 z 產生，計算這張圖的邊際機率密度 p<sub>θ</sub>(x) 時，必須把所有可能性按先驗加權積分。</p>
 ${formula`\begin{aligned}p_\theta(x)&=\int p_\theta(x,z)\,dz\\[4pt]&=\int p_\theta(x\mid z)\,p(z)\,dz\end{aligned}`}
 <p>隱變量可以比 x 低維，也可以與 x 同維。它的特徵是訓練資料沒有直接提供它的值。DDPM 用的隱變量就是一系列與原圖同尺寸的帶噪影像。</p>
 <p class="takeaway">生成一個樣本只需抽一次 z，計算一張影像的機率密度卻需要對所有 z 積分。當條件分布由深度網路描述時，這個積分通常很難直接計算。</p>`},
 {id:'elbo',nav:'3　變分推論與 ELBO',label:'03 / 07　VARIATIONAL INFERENCE',title:'從 log-likelihood 推導可計算的下界',html:`
 <p>給定影像 x，哪些 z 最能解釋它？依照貝氏定理，計算後驗分布需要用到剛才難算的邊際機率密度 p<sub>θ</sub>(x)。</p>
 ${formula`p_\theta(z\mid x)=\frac{p_\theta(x,z)}{p_\theta(x)}\qquad\Longrightarrow\qquad q_\phi(z\mid x)\approx p_\theta(z\mid x)`}
 <p>引入容易取樣、也能計算密度的近似後驗 q<sub>φ</sub>。假設 q 涵蓋聯合密度有貢獻的區域，在積分內乘除同一個 q，就能把積分寫成期望。</p>
 ${formula`\begin{aligned}\log p_\theta(x)&=\log\int p_\theta(x,z)\,dz\\[4pt]&=\log\int q_\phi(z\mid x)\frac{p_\theta(x,z)}{q_\phi(z\mid x)}\,dz\\[4pt]&=\log\mathbb E_{q_\phi(z\mid x)}\!\left[\frac{p_\theta(x,z)}{q_\phi(z\mid x)}\right]\end{aligned}`}
 <h3 id="ddpm-jensen">套用 Jensen 不等式</h3>
 <p>對凹函數 f，Jensen’s inequality 給出</p>
 ${formula`f\!\left(\mathbb E_q[W]\right)\geq\mathbb E_q[f(W)]`}
 <p>代入 f = log、W = p<sub>θ</sub>(x,z) / q<sub>φ</sub>(z | x)，其中 z 從 q<sub>φ</sub>(z | x) 取樣。</p>
 ${result`\begin{aligned}\log p_\theta(x)&=\log\mathbb E_q\!\left[\frac{p_\theta(x,z)}{q_\phi(z\mid x)}\right]\\[5pt]&\geq\mathbb E_q\!\left[\log\frac{p_\theta(x,z)}{q_\phi(z\mid x)}\right]\\[5pt]&\equiv\mathcal L_{\mathrm{ELBO}}(x)\end{aligned}`}
 <p>再代入聯合分布的分解 p<sub>θ</sub>(x,z) = p<sub>θ</sub>(x | z)p(z)，得到</p>
 ${result`\mathcal L_{\mathrm{ELBO}}(x)=\underbrace{\mathbb E_q[\log p_\theta(x\mid z)]}_{\text{Reconstruction}}-\underbrace{D_{\mathrm{KL}}(q_\phi(z\mid x)\|p(z))}_{\text{Regularization}}`}
 <p><strong>重建項</strong>衡量從 q 抽到的 z 能否解釋原圖。<strong>正則項</strong>衡量 q 偏離生成時使用的先驗 p(z) 多少。</p>
 <h3>ELBO 和 log p<sub>θ</sub>(x) 相差多少？</h3>
 ${formula`\log p_\theta(x)-\mathcal L_{\mathrm{ELBO}}(x)=D_{\mathrm{KL}}\!\left(q_\phi(z\mid x)\|p_\theta(z\mid x)\right)\geq 0`}
 ${lab('bound','固定生成模型，改變 q 與真正後驗的距離','後驗平均值偏差 δ',-2,2,1.2,0.1)}
 <p class="takeaway">正則項拿 q 和<strong>先驗</strong>比較。下界差距拿 q 和<strong>真正後驗</strong>比較。當 q 等於真正後驗，ELBO 就等於 log-likelihood。</p>
 <p>標準 VAE 訓練時要最小化的 <strong>loss 就是負 ELBO</strong>，因此 KL 正則項在 loss 裡是正號。</p>`},
 {id:'hierarchy',nav:'4　從 VAE 到 DDPM',label:'04 / 07　HIERARCHICAL LATENT VARIABLES',title:'如果把一個隱變量擴展成一整條路徑呢？',html:`
 <p>第一節的下標代表第幾張影像。從這裡起，我們只看一張影像，改用下標表示擴散時間，x₀ 就是乾淨的原圖。典型 VAE 從 z 解碼出 x₀。DDPM 把同一個生成任務分給 T 個反向步驟，每一步只需描述上一個噪聲尺度的分布。</p>
 ${formula`\begin{aligned}\mathrm{VAE}\quad &x_0\longleftarrow z\\[6pt]\mathrm{DDPM}\quad &x_0\longleftarrow x_1\longleftarrow x_2\longleftarrow\cdots\longleftarrow x_T\end{aligned}`}
 ${table(['比較項目','典型 VAE','原始 DDPM'],[['Latent variables','單組 z','整條路徑 x₁,…,x<sub>T</sub>'],['Encoder / Inference','學習編碼器 qφ(z | x₀)','固定的高斯加噪過程'],['Decoder','通常一次重建','從 x<sub>T</sub> 逐步去噪到 x₀'],['Training objective','最大化 ELBO','從負 ELBO 推導，再簡化時間權重']])}
 <p>因此可以把 DDPM 看成具有特殊結構的階層式隱變量模型。將第三節的 z、q 和聯合分布逐一替換，原本的 ELBO 仍然適用。</p>
 ${result`\begin{aligned}z&\;\longrightarrow\;x_{1:T}\\q_\phi(z\mid x)&\;\longrightarrow\;q(x_{1:T}\mid x_0)\\p_\theta(x,z)&\;\longrightarrow\;p_\theta(x_{0:T})\end{aligned}`}
 <p>下一步先定義固定的 q，再定義需要學習的 p<sub>θ</sub>，最後把兩者帶回同一個下界。</p>`},
 {id:'intuition',nav:'5　前向加噪',label:'05 / 07　FORWARD DIFFUSION PROCESS',title:'從單步高斯轉移推到任意時間的取樣公式',html:`
 <h3>為什麼訊號和雜訊的係數都要開根號？</h3>
 <p>希望每一步都削弱原始訊號、加入高斯雜訊，同時讓標準高斯分布維持不變。先看一個維度，令 εₜ 為與 xₜ₋₁ 獨立的標準高斯雜訊。</p>
 ${formula`x_t=a\,x_{t-1}+b\,\epsilon_t,\qquad \epsilon_t\sim\mathcal N(0,1)`}
 <p>隨機變數乘上係數，變異數就乘上係數的平方。兩項彼此獨立，所以變異數可以直接相加。</p>
 ${formula`\operatorname{Var}(x_t)=a^2\operatorname{Var}(x_{t-1})+b^2`}
 <p>如果輸入的變異數是 1，希望加噪後仍是 1，就需要 a² + b² = 1。把這一步加入的雜訊變異數定為 βₜ，取正的係數便得到</p>
 ${formula`b^2=\beta_t,\quad a^2=1-\beta_t\qquad(0<\beta_t<1)`}
 ${result`x_t=\sqrt{1-\beta_t}\,x_{t-1}+\sqrt{\beta_t}\,\epsilon_t`}
 <p>若輸入已是標準高斯，兩個獨立高斯的線性組合仍是高斯，平均值為 0、變異數為 1。若原始資料的變異數不同，每一步就會讓它更接近 1。這也是下一頁 <a href="#score/sde">VP-SDE</a> 的設計直覺。</p>
 <h3>把單步更新寫成條件分布</h3>
 <p>回到整張影像。給定 xₜ₋₁ 後，第一項是固定的均值，只有新加入的雜訊帶來隨機性，因此條件共變異數為 βₜ I。</p>
 ${formula`q(x_{1:T}\mid x_0)=\prod_{t=1}^{T}q(x_t\mid x_{t-1})`}
 ${formula`q(x_t\mid x_{t-1})=\mathcal N\!\left(\sqrt{1-\beta_t}\,x_{t-1},\,\beta_t I\right)`}
 <p>用 αₜ 表示單步保留的訊號係數平方，再用累乘表示從原圖到時間 t 的保留比例。</p>
 ${formula`\alpha_t=1-\beta_t,\qquad\bar\alpha_t=\prod_{s=1}^{t}\alpha_s,\qquad \bar\alpha_0=1`}
 <h3>把前兩步展開</h3>
 ${formula`\begin{aligned}x_1&=\sqrt{\alpha_1}x_0+\sqrt{\beta_1}\epsilon_1\\x_2&=\sqrt{\alpha_2}x_1+\sqrt{\beta_2}\epsilon_2\\&=\sqrt{\alpha_2\alpha_1}x_0+\underbrace{\sqrt{\alpha_2\beta_1}\epsilon_1+\sqrt{\beta_2}\epsilon_2}_{\text{independent Gaussian terms}}\end{aligned}`}
 <p>ε₁ 和 ε₂ 是獨立標準高斯，所以兩個雜訊項的變異數可以相加。</p>
 ${formula`\alpha_2\beta_1+\beta_2=\alpha_2(1-\alpha_1)+(1-\alpha_2)=1-\alpha_2\alpha_1`}
 <p>逐步代入到 t，累積雜訊仍是高斯。於是可以直接從原圖抽出任意時間點的 xₜ。</p>
 ${formula`q(x_t\mid x_0)=\mathcal N\!\left(\sqrt{\bar\alpha_t}\,x_0,(1-\bar\alpha_t)I\right)`}
 ${result`x_t=\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\epsilon,\quad\epsilon\sim\mathcal N(0,I)`}
 <p>當 α̅ₜ 趨近 0，原圖的係數也趨近 0，雜訊的係數則趨近 1。因此即使原圖的變異數不是 1，經過足夠的加噪後，分布仍會接近標準高斯。</p>
 ${noiseDemo}
 <p>這裡的 ε 代表到時間 t 為止合併後的標準化雜訊。訓練只需要抽一個 t 和一份 ε，就能同時取得網路輸入與監督目標。</p>`}, {id:'reverse',nav:'6　反向過程與 ELBO',label:'06 / 07　REVERSE PROCESS & DDPM ELBO',title:'將整條路徑的負 ELBO 拆成單步高斯 KL',html:`
 <p>當累積訊號比例接近零時，x<sub>T</sub> 的分布接近標準高斯。生成從這個簡單的先驗開始，反覆取樣回到乾淨圖。</p>
 ${formula`p_\theta(x_{0:T})=p(x_T)\prod_{t=1}^{T}p_\theta(x_{t-1}\mid x_t),\qquad p(x_T)=\mathcal N(0,I)`}
 ${formula`p_\theta(x_{t-1}\mid x_t)=\mathcal N\!\left(\mu_\theta(x_t,t),\,\sigma_t^2 I\right)`}
 <p>本節採固定反向變異數 σₜ² 的設定。模型只需學習均值 μ<sub>θ</sub>。沿用第三節的變分下界，取負號改寫成要最小化的 loss。以下先固定一張 x₀，訓練時再對資料取平均。</p>
 ${formula`\begin{aligned}-\log p_\theta(x_0)&\leq -\mathcal L_{\mathrm{ELBO}}(x_0)\\&=\mathbb E_{q(x_{1:T}\mid x_0)}\!\left[\log\frac{q(x_{1:T}\mid x_0)}{p_\theta(x_{0:T})}\right]\equiv\mathcal L_{\mathrm{VLB}}\end{aligned}`}
 <h3>讓分子和分母都沿反向時間排列</h3>
 <p>給定 x₀，利用馬可夫性把同一個前向分布從終點反過來分解。乘積從 t = 2 開始，因為 x₀ 已經是條件。</p>
 ${formula`q(x_{1:T}\mid x_0)=q(x_T\mid x_0)\prod_{t=2}^{T}q(x_{t-1}\mid x_t,x_0)`}
 <p>把兩個乘積代回對數比。先配對終點，接著逐一配對中間的轉移，最後只剩分母的第一步。</p>
 ${formula`\begin{aligned}\mathcal L_{\mathrm{VLB}}={}&\mathbb E_q\!\left[\log\frac{q(x_T\mid x_0)}{p(x_T)}\right]\\[4pt]&+\sum_{t=2}^{T}\mathbb E_q\!\left[\log\frac{q(x_{t-1}\mid x_t,x_0)}{p_\theta(x_{t-1}\mid x_t)}\right]\\[4pt]&-\mathbb E_q[\log p_\theta(x_0\mid x_1)]\end{aligned}`}
 ${result`\mathcal L_{\mathrm{VLB}}=\mathcal L_T+\sum_{t=2}^{T}\mathcal L_{t-1}+\mathcal L_0`}
 <p><strong>終點項</strong>比較加噪終點與先驗。由於兩者固定，這項與 θ 無關。</p>
 ${formula`\mathcal L_T=D_{\mathrm{KL}}(q(x_T\mid x_0)\|p(x_T))`}
 <p><strong>中間項</strong>先對前一步 xₜ₋₁ 取期望得到 KL，再對帶噪的 xₜ 取平均。訓練時知道原圖，能算出左邊的條件後驗。生成時網路只能依據 xₜ 和 t 來估計反向分布。</p>
 ${result`\mathcal L_{t-1}=\mathbb E_{q(x_t\mid x_0)}\!\left[D_{\mathrm{KL}}\!\left(q(x_{t-1}\mid x_t,x_0)\,\|\,p_\theta(x_{t-1}\mid x_t)\right)\right]`}
 <p><strong>重建項</strong>取最後一步重建原圖的條件機率，算出負對數後再取平均。模型給原圖的機率越高，這項損失就越小。</p>
 ${formula`\mathcal L_0=-\mathbb E_{q(x_1\mid x_0)}[\log p_\theta(x_0\mid x_1)]`}
 <h3>先算出中間項的高斯後驗</h3>
 <p>由貝氏定理，後驗與兩個已知高斯項的乘積成正比。第一個來自單步加噪，第二個來自第五節的累積加噪。</p>
 ${formula`q(x_{t-1}\mid x_t,x_0)=\frac{q(x_t\mid x_{t-1})\,q(x_{t-1}\mid x_0)}{q(x_t\mid x_0)}`}
 <p>令 u = xₜ₋₁。忽略與 u 無關的常數，把兩個高斯的指數展開成二次式。</p>
 ${formula`\begin{aligned}-2\log q(u\mid x_t,x_0)&=\frac{\|x_t-\sqrt{\alpha_t}u\|^2}{\beta_t}\\[3pt]&\quad+\frac{\|u-\sqrt{\bar\alpha_{t-1}}x_0\|^2}{1-\bar\alpha_{t-1}}+C\\[4pt]&=A\|u\|^2-2b^\top u+C'\\&=A\|u-b/A\|^2+C''\end{aligned}`}
 ${formula`A=\frac{\alpha_t}{\beta_t}+\frac{1}{1-\bar\alpha_{t-1}},\qquad b=\frac{\sqrt{\alpha_t}}{\beta_t}x_t+\frac{\sqrt{\bar\alpha_{t-1}}}{1-\bar\alpha_{t-1}}x_0`}
 <p>從配方結果讀出均值 b/A 與變異數 1/A，整理後得到</p>
 ${formula`\begin{aligned}q(x_{t-1}\mid x_t,x_0)&=\mathcal N(\tilde\mu_t,\tilde\beta_t I)\\[4pt]\tilde\mu_t&=\frac{\sqrt{\bar\alpha_{t-1}}\beta_t}{1-\bar\alpha_t}x_0+\frac{\sqrt{\alpha_t}(1-\bar\alpha_{t-1})}{1-\bar\alpha_t}x_t\\[5pt]\tilde\beta_t&=\frac{1-\bar\alpha_{t-1}}{1-\bar\alpha_t}\beta_t\end{aligned}`}
 <h3>為什麼 Gaussian KL 會變成均值的平方誤差？</h3>
 <p>把兩個 D 維等向高斯代入 KL 公式。左邊用剛算出的後驗，右邊用模型的反向高斯。</p>
 ${formula`\begin{aligned}D_{\mathrm{KL}}(q\|p_\theta)={}&\frac{\|\tilde\mu_t-\mu_\theta(x_t,t)\|^2}{2\sigma_t^2}\\[4pt]&+\underbrace{\frac D2\!\left(\frac{\tilde\beta_t}{\sigma_t^2}-1+\log\frac{\sigma_t^2}{\tilde\beta_t}\right)}_{C_t\text{ independent of }\theta}\end{aligned}`}
 <p>兩個變異數都已固定，所以第二項對 θ 的梯度為零。即使兩個變異數不同，仍只需最佳化第一項。</p>
 ${result`\mathcal L_{t-1}=\frac{1}{2\sigma_t^2}\mathbb E_q\|\tilde\mu_t-\mu_\theta(x_t,t)\|^2+C_t`}
 <p class="takeaway">現在只剩一個問題。訓練用的後驗均值含有原圖 x₀，生成時看不到 x₀。能不能用模型對雜訊的預測來表示這個均值？</p>`},
 {id:'training',nav:'7　雜訊預測與演算法',label:'07 / 07　NOISE PREDICTION',title:'為什麼最後只需要預測雜訊？',html:`
 <p>從第五節的閉式加噪公式解出 x₀。給定 xₜ，只要知道加入的 ε，就能還原 x₀。</p>
 ${formula`x_0=\frac{x_t-\sqrt{1-\bar\alpha_t}\,\epsilon}{\sqrt{\bar\alpha_t}}`}
 <p>代回第六節的後驗均值，利用 α̅ₜ = αₜ α̅ₜ₋₁，把兩個 xₜ 的係數合併。</p>
 ${formula`\begin{aligned}\tilde\mu_t&=\frac{\beta_t(x_t-\sqrt{1-\bar\alpha_t}\,\epsilon)}{\sqrt{\alpha_t}(1-\bar\alpha_t)}+\frac{\sqrt{\alpha_t}(1-\bar\alpha_{t-1})}{1-\bar\alpha_t}x_t\\[6pt]&=\frac{1}{\sqrt{\alpha_t}}\left(x_t-\frac{\beta_t}{\sqrt{1-\bar\alpha_t}}\epsilon\right)\end{aligned}`}
 <p>用神經網路 ε<sub>θ</sub>(xₜ,t) 取代未知的 ε，得到反向均值的參數化。</p>
 ${result`\mu_\theta(x_t,t)=\frac{1}{\sqrt{\alpha_t}}\left(x_t-\frac{\beta_t}{\sqrt{1-\bar\alpha_t}}\epsilon_\theta(x_t,t)\right)`}
 <h3>兩個均值相減，xₜ 正好消掉</h3>
 ${formula`\tilde\mu_t-\mu_\theta=\frac{\beta_t}{\sqrt{\alpha_t}\sqrt{1-\bar\alpha_t}}\big(\epsilon_\theta(x_t,t)-\epsilon\big)`}
 <p>將差值平方，乘回上一節的 1/(2σₜ²)，就得到中間項的加權雜訊預測目標。</p>
 ${formula`\mathcal L_{t-1}=\underbrace{\frac{\beta_t^2}{2\sigma_t^2\alpha_t(1-\bar\alpha_t)}}_{w_t}\mathbb E_\epsilon\|\epsilon-\epsilon_\theta(x_t,t)\|^2+C_t,\quad t\geq 2`}
 <h3>從加權目標到 DDPM 的簡化 loss</h3>
 <p>到這一步，權重 wₜ 仍然隨時間改變。Ho 等人改成均勻抽取 t，省略 wₜ，並把原本獨立處理的第一步也放進相同的雜訊預測形式。</p>
 ${result`\mathcal L_{\mathrm{simple}}=\mathbb E_{x_0,\epsilon,t}\!\left[\|\epsilon-\epsilon_\theta(x_t,t)\|^2\right]`}
 ${note('<strong>這一步改變了訓練目標。</strong> 從高斯 KL 到加權 MSE 是代數推導。從加權 MSE 到簡化 loss 則是作者的設計選擇，各噪聲尺度對訓練的相對影響也隨之改變。')}
 <h3 id="ddpm-sampling">Training Algorithm 與 Sampling Algorithm</h3>
 <figure class="experiment-figure"><a class="figure-open" data-figure href="assets/images/ddpm-algorithms.png" aria-label="放大 DDPM 訓練與取樣演算法"><img width="2788" height="726" src="assets/images/ddpm-algorithms.png" alt="左圖為訓練流程。抽取影像、時間步與高斯雜訊，最小化雜訊預測的平方誤差。右圖為取樣流程。從標準高斯雜訊開始，從 T 到 1 逐步更新影像，最後一步令 z = 0，輸出 x₀。"><span class="figure-action">點圖放大檢視</span></a><figcaption>Ho et al.（2020）· Algorithm 1 Training 與 Algorithm 2 Sampling</figcaption></figure>
 <p>原始 DDPM 使用 1,000 個時間步。訓練一次只抽一個時間點。生成時若改用 DDIM 等取樣器，可用較疏的時間網格，例如用 50 步跨越完整噪聲範圍。</p>
 <p class="takeaway">從 MLE 出發，我們得到了一個預測 ε 的網路。下一頁從<a href="#score">機率密度的梯度</a>出發，說明如何反轉連續時間的加噪過程。</p>`},
 {id:'sources',nav:'原始論文',label:'READING LIST',title:'從變分推論到擴散模型',html:refs([
 ['Auto-Encoding Variational Bayes','https://arxiv.org/abs/1312.6114','Kingma & Welling · `2，變分下界與近似後驗。'],
 ['Denoising Diffusion Probabilistic Models','https://arxiv.org/abs/2006.11239','Ho et al. · `2–3、附錄 A，式 (4)–(14) 與演算法 1、2。'],
 ['Denoising Diffusion Implicit Models','https://arxiv.org/abs/2010.02502','Song et al. · `4，縮短取樣鏈。']])}
 ]};
const Score={
 id:'score',short:'Score Matching',eyebrow:'Song et al. · ICLR 2021',title:'從加噪到生成，<br>時間怎麼倒著走？',
 lead:'Score-Based Generative Modeling through Stochastic Differential Equations',
 tags:['Forward SDE','Reverse-time SDE','Probability Flow ODE'],
 thesis:'先用 SDE 描述資料如何逐漸變成雜訊。學到每個時間點的 score 後，就能從雜訊出發，選擇隨機或確定性的方式生成影像。',
 sections:[
 {id:'energy',nav:'能量與機率密度',label:'ENERGY-BASED MODELS',title:'為什麼用能量函數表示機率密度？',html:`
 <p>如果直接讓神經網路輸出機率密度，就得確保輸出非負，而且對所有可能的影像積分後恰好等於 1。</p>
 <p>Energy-Based Model 先讓網路為每張影像輸出一個實數 E<sub>θ</sub>(x)，稱為能量。取負指數讓數值為正，再除以正規化常數 Z<sub>θ</sub>，就得到機率密度。</p>
 ${formula`p_\theta(x)=\frac{\exp(-E_\theta(x))}{Z_\theta},\qquad Z_\theta=\int\exp(-E_\theta(u))\,du`}
 <p>同一個模型對每張影像都使用相同的 Z<sub>θ</sub>，所以只要比較能量，就能判斷哪張影像的機率密度較高。<strong>能量越低，機率密度越高。</strong></p>
 ${lab('energy','同一個雙峰分布的能量與密度曲面','右峰的機率權重',0.1,0.9,0.5,0.05)}
 <p>困難在於計算 Z<sub>θ</sub> 需要對整個高維影像空間積分。如果只想知道往哪個方向移動會讓密度上升，能不能省去這個積分？</p>`},
 {id:'score',nav:'推導 Score Function',label:'SCORE FUNCTION',title:'對輸入微分，正規化常數就消失了',html:`
 <p>先對機率密度取自然對數，把分母移到獨立的一項。</p>
 ${formula`\log p_\theta(x)=-E_\theta(x)-\log Z_\theta`}
 <p>接著固定模型參數 θ，對影像 x 微分。Z<sub>θ</sub> 會隨 θ 改變，但和當前輸入 x 無關，因此這一項的梯度為零。</p>
 ${formula`\nabla_x\log p_\theta(x)=-\nabla_x E_\theta(x)-\underbrace{\nabla_x\log Z_\theta}_{0}`}
 ${result`s_\theta(x)=\nabla_x\log p_\theta(x)=-\nabla_x E_\theta(x)`}
 <p>這個向量就是 <strong>score</strong>。梯度非零時，它指向對數密度局部上升最快的方向，也就是能量下降最快的方向。</p>
 ${lab('field','移動觀察點，讀取雙峰分布的 score','水平位置 x',-3.5,3.5,0.6,0.05,'<div class="controls"><label for="field-y">垂直位置 y</label><input id="field-y" type="range" min="-1.6" max="1.6" value="0.7" step="0.05"><output id="field-yo" for="field-y" class="value"></output></div>')}
 <p>能量函數幫助我們推導 score。實作時也能直接訓練網路，讓它在每個噪聲尺度輸出這個向量。</p>
 ${formula`\mathcal L=\frac12\mathbb E_{p_{\text{data}}}\!\left[\left\|s_\theta(x)-\nabla_x\log p_{\text{data}}(x)\right\|^2\right]`}
 <div class="score-history"><p><strong>2005　Score Matching · Hyvärinen</strong>當邊界項為零時，透過分部積分就能消去未知的資料 score，留下與 θ 無關的常數 C 和可計算的項目。</p></div>
 ${formula`\mathcal L=\mathbb E_{p_{\text{data}}}\!\left[\frac12\|s_\theta(x)\|^2+\nabla_x\cdot s_\theta(x)\right]+C`}`},
 {id:'dsm',nav:'Denoising Score Matching',history:true,title:'2011　Denoising Score Matching · Vincent',html:`
 <p>從資料分布抽出一張影像 x，再獨立抽取標準高斯雜訊 ε ∼ 𝒩(0, I)。用 σ &gt; 0 控制雜訊強度，得到加噪影像。</p>
 ${formula`\tilde x=x+\sigma\epsilon`}
 ${formula`q_\sigma(\tilde x\mid x)=\mathcal N(x,\sigma^2 I)`}
 <p>給定原圖 x，加噪後的條件分布已知。對加噪影像微分，就能算出訓練目標。</p>
 ${formula`\nabla_{\tilde x}\log q_\sigma(\tilde x\mid x)=-\frac{\tilde x-x}{\sigma^2}=-\frac{\epsilon}{\sigma}`}
 <p><strong>DSM objective</strong>　網路只看到加噪影像和噪聲尺度，學習預測上面的條件 score。</p>
 ${result`\mathcal L_{\mathrm{DSM}}=\mathbb E_{x,\epsilon}\!\left[\left\|s_\theta(\tilde x,\sigma)+\frac{\epsilon}{\sigma}\right\|^2\right]`}`},
 {id:'ncsn',nav:'NCSN',history:true,title:'2019　Noise Conditional Score Network（NCSN）',html:`
 <p><strong>為什麼需要多個噪聲尺度？</strong> 自然影像集中在流形附近，離得越遠，訓練樣本越少，score 就越難估計。大雜訊讓資料分布向外擴展，小雜訊則保留影像細節。</p>
 <p><strong>訓練</strong>　選定一組離散尺度 σ₁ &gt; σ₂ &gt; ⋯ &gt; σ<sub>L</sub>。每次抽一個 σᵢ，把加噪影像和 σᵢ 一起輸入同一個網路，用前面的 DSM 目標學習各尺度下的 score。</p>
 ${formula`s_\theta(\tilde x,\sigma_i)\approx\nabla_{\tilde x}\log q_{\sigma_i}(\tilde x)`}
 <p>這裡的 q<sub>σᵢ</sub> 是所有影像加噪後的分布。訓練時能用原圖算出條件 score，取樣時只需要目前的影像和噪聲尺度。</p>
 <p><strong>NCSN loss（未化簡）</strong>　把每個噪聲尺度的 DSM loss 乘上對應的權重，再對 L 個尺度取平均。這裡沿用原論文的 ½ 係數。</p>
 ${formula`\tilde x_i=x+\sigma_i\epsilon`}
 ${result`\mathcal L_{\mathrm{NCSN}}=\frac{1}{2L}\sum_{i=1}^{L}\lambda(\sigma_i)\,\mathbb E_{x,\epsilon}\!\left[\left\|s_\theta(\tilde x_i,\sigma_i)+\frac{\epsilon}{\sigma_i}\right\|^2\right]`}
 <p><strong>化簡後</strong>　原論文選用 λ(σᵢ) = σᵢ²，讓各尺度的貢獻接近。將 σᵢ² 移入平方範數，並代入加噪影像，就得到下式。</p>
 ${result`\mathcal L_{\mathrm{NCSN}}=\frac{1}{2L}\sum_{i=1}^{L}\mathbb E_{x,\epsilon}\!\left[\left\|\sigma_i s_\theta(x+\sigma_i\epsilon,\sigma_i)+\epsilon\right\|^2\right]`}
 <p><strong>Inference · Annealed Langevin Dynamics</strong>　從隨機雜訊開始，外圈依序從最大噪聲尺度 σ₁ 降到最小的 σ<sub>L</sub>。內圈在固定尺度下重複取樣 T 步，再把最後一張影像交給下一個尺度。總共更新 L × T 次。</p>
 <figure class="experiment-figure"><a class="figure-open" data-figure href="assets/images/ncsn-annealed-langevin.png" aria-label="放大 NCSN 退火 Langevin 取樣演算法"><img width="1146" height="852" src="assets/images/ncsn-annealed-langevin.png" alt="Algorithm 1。每個尺度的步長 αᵢ 等於 ϵ 乘以 σᵢ² 除以 σ_L²。每一步將目前影像加上 αᵢ 的一半乘以 score，再加上根號 αᵢ 乘以新抽的標準高斯雜訊。每個尺度走 T 步，將結果作為下一尺度的起點。"><span class="figure-action">點圖放大檢視</span></a><figcaption>Song &amp; Ermon（2019）· Algorithm 1。第 3 行的 ϵ 是最小噪聲尺度的步長。第 6 行同時沿著 score 移動並加入高斯雜訊，隨著 αᵢ 變小，兩項的係數都會降低。</figcaption></figure>
 ${methodDetails('補充互動圖 · 退火 Langevin 取樣',`${lab('langevin','觀察粒子如何隨退火逐漸分成兩群','退火進度',0,100,0,1,'<button class="btn" type="button" data-play="langevin">播放退火</button>')}`)}
 <p>Song 等人把離散的噪聲尺度換成連續時間 t。現在要問的是，知道每個時刻的 score，怎麼把整個加噪過程反轉？</p>`},
 {id:'sde',nav:'正向與反向 SDE',label:'Score-Based Generative Modeling through Stochastic Differential Equations · ICLR 2021',title:'訓練時怎麼加噪？生成時怎麼走回來？',html:`
 <h3>Forward SDE　資料 → 雜訊</h3>
 ${result`d x_t=f(x_t,t)\,dt+g(t)\,dW_t`}
 <p>從真實影像 x₀ 出發，讓時間從 0 走到 T。漂移 f 決定平均位移，擴散係數 g 控制隨機擾動。經過一小段時間 h，這兩項分別帶來約 f h 的位移與 g²h 的每維雜訊變異數。</p>
 <h3>Reverse-time SDE　雜訊 → 資料</h3>
 ${result`d x_t=\left[f(x_t,t)-g(t)^2\nabla_{x_t}\log p_t(x_t)\right]dt+g(t)\,d\bar W_t`}
 <p>從接近終點分布 p<sub>T</sub> 的雜訊出發，讓時間從 T 往 0 走，這時 dt &lt; 0。兩式中的 W 與 W̄ 分別是正向與反向時間的布朗運動。</p>
 <p>反向多出來的 <strong>score</strong> 指向當下影像分布 pₜ 的密度上升方向。生成時不知道 pₜ，所以用網路估計這一項。</p>
 ${formula`s_\theta(x_t,t)\approx\nabla_{x_t}\log p_t(x_t)`}`},
 {id:'vp-ve',nav:'VP 與 VE',label:'VP-SDE / VE-SDE',title:'VP 和 VE 只要換掉 f 和 g 嗎？',html:`
 <p>可以把兩組 f、g 分別代入上面的正向與反向方程。選定加噪方式後，訓練和取樣都要用同一套設定，因為不同的 pₜ 對應不同的 score。</p>
 <h3>VP · Variance Preserving</h3>
 <p>選擇正的加噪速率 β(t)。每一步縮小原有訊號，再補入雜訊。若輸入每一維的變異數為 1，就會維持在 1。</p>
 ${formula`f(x_t,t)=-\tfrac12\beta(t)x_t,\qquad g(t)=\sqrt{\beta(t)}`}
 <h3>VE · Variance Exploding</h3>
 <p>保留原始訊號，持續增加雜訊。用遞增的 σ²(t) 設定雜訊排程，瞬間增加的變異數由它的導數決定。</p>
 ${formula`f(x_t,t)=0,\qquad g(t)=\sqrt{\frac{d\,\sigma^2(t)}{dt}}`}
 <h3>訓練時，直接抽出時間 t 的影像</h3>
 <p>這兩種 SDE 都有高斯條件分布。令 aₜ 表示保留的訊號比例，bₜ 表示累積雜訊的標準差，就能跳到任意 t，省去逐步加噪。</p>
 ${result`x_t=a_t x_0+b_t\epsilon,\qquad \epsilon\sim\mathcal N(0,I)`}
 <h3>VP-SDE · 和 DDPM 相同的加噪形式</h3>
 <p>把時間正規化到 [0, 1]。VP 會逐漸減弱原圖的訊號，並補入高斯雜訊。</p>
 ${result`x_t=\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\epsilon`}
 <p>DDPM 把每一步的 α 連乘。連續時間下，改用加噪速率 β(t) 的積分來算累積係數。</p>
 ${formula`\bar\alpha_t=\exp\!\left(-\int_0^t\beta(s)\,ds\right)`}
 <p>採用線性排程時，積分可以直接算出來。</p>
 ${formula`\begin{aligned}\beta(t)&=\beta_{\min}+t(\beta_{\max}-\beta_{\min})\\ \bar\alpha_t&=e^{-\beta_{\min}t-\frac12(\beta_{\max}-\beta_{\min})t^2}\end{aligned}`}
 <h3>VE-SDE · 把 NCSN 的噪聲尺度連續化</h3>
 <p>VE 保留整張原圖。從乾淨的 x₀ 開始，累積雜訊的變異數等於 σ²(t) 減去起始值。</p>
 ${formula`x_t=x_0+\sqrt{\sigma^2(t)-\sigma^2(0)}\,\epsilon`}
 <p><a href="https://github.com/yang-song/score_sde_pytorch/blob/main/sde_lib.py">作者的實作</a>直接用 σ(t) 當作雜訊標準差。當 σ(t) 遠大於 σ(0) 時，兩種寫法非常接近。</p>
 ${result`x_t=x_0+\sigma(t)\epsilon`}
 <p>採用指數排程時，σ(t) 從 σ<sub>min</sub> 增加到 σ<sub>max</sub>。</p>
 ${formula`\sigma(t)=\sigma_{\min}\left(\frac{\sigma_{\max}}{\sigma_{\min}}\right)^t`}
 <h3>VP 與 VE 的訓練和取樣對照</h3>
 ${table(['比較項目','VP-SDE','VE-SDE（作者實作）'],[
 ['加噪公式',katex.renderToString(String.raw`x_t=\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\epsilon`),katex.renderToString(String.raw`x_t=x_0+\sigma(t)\epsilon`)],
 ['原始訊號','逐漸衰減','保持不變'],
 ['雜訊標準差','趨近 1','增加到 σ<sub>max</sub>'],
 ['取樣起點（近似）',katex.renderToString(String.raw`\mathcal N(0,I)`),katex.renderToString(String.raw`\mathcal N(0,\sigma_{\max}^2 I)`)],
 ['對應的離散模型','DDPM','NCSN']])}`},
 {id:'training',nav:'Loss 與訓練流程',label:'TRAINING · CONTINUOUS DENOISING SCORE MATCHING',title:'怎麼用已知的雜訊訓練 score 網路？',html:`
 <p>訓練時知道原圖 x₀，也知道加了哪一份雜訊 ε。因此可以直接算出條件 score，當作網路的預測目標。</p>
 ${formula`\begin{aligned}p_{0t}(x_t\mid x_0)&=\mathcal N(x_t;a_t x_0,b_t^2 I)\\ u_t&=\nabla_{x_t}\log p_{0t}(x_t\mid x_0)\\&=-\frac{x_t-a_t x_0}{b_t^2}=-\frac{\epsilon}{b_t}\end{aligned}`}
 <h3>Loss · 對連續時間的預測誤差加權</h3>
 ${result`\begin{aligned}\mathcal L(\theta)&=\mathbb E_{t,x_0,x_t}\!\left[\lambda(t)\|s_\theta(x_t,t)-u_t\|_2^2\right]\\&=\mathbb E_{t,x_0,\epsilon}\!\left[\lambda(t)\left\|s_\theta(x_t,t)+\frac{\epsilon}{b_t}\right\|_2^2\right]\end{aligned}`}
 <p>λ(t) 控制各時間點的權重。常見選擇是 λ(t) = bₜ²，這時單筆樣本的 loss 可以寫成</p>
 ${formula`\ell=\|b_t\,s_\theta(x_t,t)+\epsilon\|_2^2`}
 <p>網路只看到 xₜ 和 t。對同一個 xₜ，平方誤差的最佳預測會把各種可能原圖對應的條件 score 取平均，得到反向 SDE 需要的邊際 score。</p>
 ${formula`\mathbb E[u_t\mid x_t,t]=\nabla_{x_t}\log p_t(x_t)`}
 <h3>Training · 每次參數更新</h3>
 <ol class="steps"><li>從資料集抽一批 x₀，為每張影像獨立抽 t ∼ Uniform(δ, T) 和 ε ∼ 𝒩(0, I)。δ 是避開零雜訊的極小正數。</li><li>依 VP 或 VE 的排程算出 aₜ、bₜ，合成 xₜ = aₜ x₀ + bₜ ε。</li><li>輸入 xₜ 和 t，計算網路輸出與目標 −ε / bₜ 的加權平方誤差。</li><li>將整批 loss 取平均，反向傳播更新 θ。重複抽樣與更新直到收斂。</li></ol>`},
 {id:'reverse',nav:'推論與取樣流程',label:'INFERENCE · REVERSE-TIME SDE',title:'怎麼從一份雜訊生成影像？',html:`
 <p>推論時固定網路參數。選擇和訓練相同的 SDE，把反向方程中的 score 換成網路輸出。以 Euler–Maruyama 為例，從 t 走到 t − h，令 h &gt; 0，代入 dt = −h。</p>
 ${result`\begin{aligned}x_{t-h}\approx x_t&-f(x_t,t)h\\&+g(t)^2s_\theta(x_t,t)h\\&+g(t)\sqrt h\,z,\quad z\sim\mathcal N(0,I)\end{aligned}`}
 <p>時間往回走，所以 score 項變成正號。最後一項每步都重新抽雜訊，即使起點相同，也可能生成不同影像。</p>
 <h3>Sampling · 生成一張影像</h3>
 <ol class="steps"><li>從近似 p<sub>T</sub> 的先驗抽出 x<sub>T</sub>。VP 在原始訊號充分衰減時用 𝒩(0, I)，VE 在雜訊遠大於資料變化時用 𝒩(0, b<sub>T</sub>² I)。</li><li>選定從 T 遞減到 δ 的時間點。每一步以目前時間減去下一個時間，得到步長 h。</li><li>把當前影像與時間送入網路，得到 score。代入對應的 f、g，抽一份新的 z，按上式更新影像。</li><li>重複更新到 δ，輸出接近時間 0 的影像 x<sub>δ</sub>。</li></ol>`},
 {id:'ode',nav:'Probability Flow ODE',label:'PROBABILITY FLOW ODE',title:'固定起點後，能不能讓生成路徑也固定？',html:`
 <p>可以。Song 等人推導出另一個確定性速度場，讓機率密度隨時間的變化與 SDE 相同。從同一個 x<sub>T</sub> 出發，固定求解方式後，每一步都不需要再抽雜訊。</p>
 ${result`d x_t=\left[f(x_t,t)-\tfrac12 g(t)^2\nabla_{x_t}\log p_t(x_t)\right]dt`}
 <h3>為什麼 score 前面多了 ½？</h3>
 <p>前向 SDE 對應的 Fokker–Planck 方程描述整體密度如何變化。擴散項的係數就是 ½。</p>
 ${formula`\partial_t p_t=-\nabla\!\cdot(f p_t)+\tfrac12 g(t)^2\Delta p_t`}
 <p>利用 ∇pₜ = pₜ ∇ log pₜ，把擴散項寫成散度，再和漂移項合併。</p>
 ${formula`\begin{aligned}\partial_t p_t&=-\nabla\!\cdot(p_t v_t)\\ v_t(x)&=f(x,t)-\tfrac12 g(t)^2\nabla_x\log p_t(x)\end{aligned}`}
 <p>第一行是連續方程。第二行就是讓粒子沿確定性路徑移動、同時產生這個密度變化的速度場。</p>
 ${lab('paths','從相同的雜訊出發，比較兩種反向路徑','生成進度',0,100,0,1,'<button class="btn" type="button" data-play="paths">播放兩種路徑</button>')}
 ${table(['由 T 走回 0','Reverse SDE','Probability Flow ODE'],[['score 項的係數（以 dt 表示）','−g(t)²','−½g(t)²'],['額外隨機性','每一步抽取新雜訊','給定起點後，沿速度場積分'],['數值方法舉例','Euler–Maruyama','Euler、Runge–Kutta']])}
 <p class="takeaway">在起始分布相符、score 精確且滿足正則條件時，兩者在每個時刻有相同的邊際分布。若只把反向 SDE 的隨機項刪掉，保留原來的漂移，就會改變密度的演化。</p>
 <p>下一頁把 <a href="#compare">DDPM 和 Score-based SDE</a> 放在一起，看看預測雜訊的網路怎麼變成 score 網路。</p>`},
 {id:'sources',nav:'原始論文',label:'READING LIST',title:'從密度梯度到連續時間生成',html:refs([
 ['Estimation of Non-Normalized Statistical Models by Score Matching','https://www.jmlr.org/papers/v6/hyvarinen05a.html','Hyvärinen · 2005，分部積分與散度目標。'],
 ['A Connection Between Score Matching and Denoising Autoencoders','https://doi.org/10.1162/NECO_a_00142','Vincent · 2011，去噪與分數匹配的連結。'],
 ['Generative Modeling by Estimating Gradients of the Data Distribution','https://arxiv.org/abs/1907.05600','Song & Ermon · 2019，多尺度 score 與退火 Langevin。'],
 ['Score-Based Generative Modeling through Stochastic Differential Equations','https://arxiv.org/abs/2011.13456','Song et al. · 2021，第 3–4 節 與附錄 D，反向 SDE 和 probability flow ODE。']])}
 ]};
const Comparison={
 id:'compare',short:'DDPM vs. SDE',eyebrow:'Discrete vs. continuous',title:'DDPM 與 Score-based SDE',
 lead:'DDPM 預測加進影像的雜訊，Score-based SDE 估計帶噪分布的梯度。用同一套高斯加噪公式，就能把兩個輸出互相換算。',
 tags:[],thesis:'時間可以是離散或連續的，網路則可以預測雜訊或 score。這是兩個可以分開選擇的設計。',
 sections:[
 {id:'comparison',nav:'離散與連續',label:'DISCRETE VS. CONTINUOUS',title:'兩種方法在哪一步選定時間網格？',html:`
 <figure class="experiment-figure"><a class="figure-open" data-figure href="assets/images/ddpm-vs-sde.png" aria-label="放大 DDPM 與 Score-based SDE 比較圖"><img width="2436" height="1216" src="assets/images/ddpm-vs-sde.png" alt="左側 DDPM 在離散時間步上加噪與反向取樣，右側以連續時間 SDE 描述同一類過程，取樣時才選數值步長。下方對照雜訊 MSE 與去噪分數匹配。"><span class="figure-action">點圖放大檢視</span></a><figcaption>左圖以離散步驟定義過程，右圖使用連續時間。圖右下角的誤差說明過於簡化。數值誤差也受步長、時間網格與動態特性影響，生成品質還取決於 score 的估計準確度。</figcaption></figure>
 ${table(['比較項目','原始 DDPM','連續時間 Score-based SDE'],[['前向過程','指定每一步的 βᵢ，形成高斯馬可夫鏈','指定漂移 f 與擴散係數 g，可選 VP、VE 等過程'],['訓練時間','抽離散步 i ∈ {1,…,T}','可在連續區間抽 t，指定噪聲尺度的權重'],['常見網路輸出','標準化雜訊 ε','帶噪分布的 score'],['生成','依反向高斯轉移逐步取樣','選定時間網格，求解反向 SDE 或 Probability Flow ODE']])}
 <p>兩邊都能在訓練時直接抽一個時間點。原始 DDPM 的時間網格先固定，連續時間模型則可以在生成時選擇數值求解的步長。</p>`},
 {id:'vp',nav:'從 DDPM 到 VP-SDE',label:'CONTINUOUS LIMIT',title:'讓 DDPM 的時間步越來越小',html:`
 <p>用 i 表示離散步，h 表示時間間隔，令單步加噪變異數 βᵢ = β(t)h。把這個設定代入 <a href="#ddpm/intuition">DDPM 的前向過程</a>。</p>
 ${formula`x_{t+h}=\sqrt{1-\beta(t)h}\,x_t+\sqrt{\beta(t)h}\,z,\qquad z\sim\mathcal N(0,I)`}
 <p>當 h 很小，根號項可近似為 1 − β(t)h/2。把 xₜ 移到左邊，就得到一小步的改變量。</p>
 ${formula`x_{t+h}-x_t\approx-\tfrac12\beta(t)x_t h+\sqrt{\beta(t)}\,\sqrt h\,z`}
 <p>最後一項的 √h z 和 Wiener 增量同分布。令 h 趨近零，便得到上一頁的 VP-SDE。</p>
 ${result`d x_t=-\tfrac12\beta(t)x_t\,dt+\sqrt{\beta(t)}\,dW_t`}`},
 {id:'loss',nav:'雜訊 MSE 與 DSM',label:'DENOISING SCORE MATCHING',title:'為什麼 DDPM 也在做 Score Matching？',html:`
 <p>固定一個離散時間 i，把累積雜訊的標準差寫成 σᵢ。它和單步加噪變異數 βᵢ 是不同的量。</p>
 ${formula`x_i=\sqrt{\bar\alpha_i}x_0+\sigma_i\epsilon,\qquad \sigma_i=\sqrt{1-\bar\alpha_i}`}
 <h3>先算條件高斯的 score</h3>
 <p>對 xᵢ 微分時，和 xᵢ 無關的常數會消失。再代入加噪公式，分子就只剩 σᵢ ε。</p>
 ${formula`\begin{aligned}\log q(x_i\mid x_0)&=C_i-\frac{\|x_i-\sqrt{\bar\alpha_i}x_0\|^2}{2\sigma_i^2}\\[4pt]\nabla_{x_i}\log q(x_i\mid x_0)&=-\frac{x_i-\sqrt{\bar\alpha_i}x_0}{\sigma_i^2}=-\frac{\epsilon}{\sigma_i}\end{aligned}`}
 <h3>把雜訊預測器換成 score 網路</h3>
 ${result`s_\theta(x_i,i)=-\frac{\epsilon_\theta(x_i,i)}{\sigma_i}`}
 <p>單筆訓練標籤取決於原圖。模型只能看到 xᵢ 和 i，所以理想的平方誤差解會取條件平均，學到整體帶噪分布的 score。</p>
 ${formula`\mathbb E[-\epsilon/\sigma_i\mid x_i,i]=\nabla_{x_i}\log p_i(x_i)`}
 <h3>最後比較兩個 loss</h3>
 ${formula`\begin{aligned}\mathcal L_{\mathrm{DSM}}(i)&=\mathbb E_{x_0,\epsilon}\left\|s_\theta(x_i,i)+\frac{\epsilon}{\sigma_i}\right\|^2\\[4pt]&=\frac{1}{\sigma_i^2}\,\mathbb E_{x_0,\epsilon}\|\epsilon-\epsilon_\theta(x_i,i)\|^2\end{aligned}`}
 ${result`\mathcal L_{\mathrm{simple}}=\mathbb E_i\!\left[(1-\bar\alpha_i)\,\mathcal L_{\mathrm{DSM}}(i)\right]`}
 <p class="takeaway">在相同的高斯加噪和時間抽樣下，DDPM 的簡化雜訊 MSE 就是一種<strong>加權的 Denoising Score Matching</strong>。權重是累積雜訊變異數。這個等式在離散時間就成立。</p>
`},
 {id:'vp-ve',nav:'VP 與 VE 取樣',label:'REVERSE SDE',title:'VP 和 VE 如何從雜訊走到雙峰？',html:`
 <p>左欄是 VP，中欄和右欄是同一組 VE 軌跡。先比較左、中兩欄的原始座標，看看 VE 的起始分布有多寬。右欄在每個時間點調整顯示比例，方便觀察樣本如何逐漸分成兩群。</p>
 ${samplingFigure('sde-comparison','VP 與 VE 的反向取樣',1700,950,'上排由左至右為 VP 原始座標、VE 原始座標與 VE 正規化座標。下排放大雙峰附近的樣本。','下排使用相同的座標範圍。標題中的數字表示 500 個橘色樣本中有多少進入視窗。綠色是目標樣本。')}`},
 {id:'sde-ode',nav:'SDE 與 ODE 取樣',label:'REVERSE SDE / PROBABILITY FLOW ODE',title:'同一個 score 網路，兩種生成路徑',html:`
 <p>先沿同一欄往下看。上下兩排共用模型權重和起點，上排的 Reverse SDE 每步加入雜訊，下排的 Probability Flow ODE 沿確定的速度場移動。</p>
 ${samplingFigure('score-sde-ode','Reverse SDE 與 Probability Flow ODE',1300,1060,'左欄為 VP，右欄為 VE。上排隨機軌跡和下排平滑軌跡都走向雙峰。','左欄 VP 保留原座標。為了對齊起點，右欄 VE 的顯示比例隨時間調整，兩欄的移動速度與彎曲程度無法直接比較。')}
 <p>既然 score 能組成確定性的 ODE 速度場，能不能直接學速度？下一頁進入 <a href="#flow">Flow Matching</a>。</p>`},
 {id:'sources',nav:'原始論文',label:'READING LIST',title:'兩種推導的出處',html:refs([
 ['Denoising Diffusion Probabilistic Models','https://arxiv.org/abs/2006.11239','Ho et al. · 2020，第 3.2–3.4 節，雜訊預測與簡化目標。'],
 ['Score-Based Generative Modeling through Stochastic Differential Equations','https://arxiv.org/abs/2011.13456','Song et al. · ICLR 2021，第 3 節與附錄 B，離散加噪的連續極限。']])}
 ]};
const overview={
 id:'overview',short:'Diffusion 與 Flow 總覽',sections:[{id:'samples'}],
 overview:`<div class="map-layout">
 <div class="map-intro">
 <span class="eyebrow">Diffusion &amp; Flow</span>
 <h1>Diffusion 與 Flow 總覽</h1>
 <p>共同目標是讓模型分布逼近真實資料分布。左邊從 Maximum Likelihood 推導 DDPM，右邊用 Energy-Based Model 表示機率密度，再引出 Score Matching。</p>
 <nav aria-label="依流程圖跳至報告章節">
 <a href="#overview/samples">取樣動畫比較</a>
 <a href="#ddpm/mle">DDPM</a>
 <a href="#score/energy">Score Matching</a>
 <a href="#score/sde">Score-based SDE</a>
 <a href="#score/ode">Probability Flow ODE</a>
 <a href="#compare">DDPM vs. SDE</a>
 <a href="#flow">Flow Matching</a>
 <a href="#flow/rectified">Rectified Flow</a>
 <a href="#mean">MeanFlow</a>
 </nav></div>
 <figure class="experiment-figure"><a class="figure-open" data-figure href="assets/images/diffusion-flow-map.svg" aria-label="放大 Diffusion 與 Flow 關係圖"><img src="assets/images/diffusion-flow-map.svg" width="1056" height="1780" alt="讓模型分布逼近資料分布。左側從 Maximum Likelihood 出發，右側從 Energy-Based Model 出發。DDPM 和 NCSN 匯入 Score-based SDE，再分為 Reverse SDE 和 Probability Flow ODE。虛線連接共用 ODE 觀點的 CNF。下方並列 Flow Matching 到 MeanFlow、Rectified Flow 到 Reflow。"><span class="figure-action">點圖放大檢視</span></a><figcaption>虛線表示兩者都用 ODE 描述分布的演化。Probability Flow ODE 從 score 算出速度，Flow Matching 則直接學習速度場。箭頭表示概念關係，沒有按論文發表時間排序。</figcaption></figure>
 </div>
 <section class="report-section" id="overview-samples">
 <h2>從同一批起點出發，幾步能生成雙峰？</h2>
 <p>上排是 DDPM（1,000 步）和 Flow Matching（50 步）。下排是同一個 MeanFlow 模型，分別走 1 步和 10 步。觀察橘色樣本如何從左側的高斯分布移向右側的綠色雙峰。</p>
 ${samplingFigure('comparison','DDPM、Flow Matching 與 MeanFlow',1300,1060,'四種取樣設定從同一批起點出發，DDPM 的軌跡較曲折，Flow Matching 沿平滑路徑移動，MeanFlow 可一步到達雙峰附近。','動畫依取樣進度同步播放，實際運算時間各不相同。下排虛線只連接每次更新的端點。')}
 </section>`
};
reportPages.unshift(overview,DDPM,Score,Comparison);
