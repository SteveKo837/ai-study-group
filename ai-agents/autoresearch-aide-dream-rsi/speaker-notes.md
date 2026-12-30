# 讀書會講者筆記

預計分享：2026-10-19。Part I 約 15–18 分鐘，Part II 約 20 分鐘，另留討論時間。

操作：方向鍵翻頁；N 顯示筆記（投影時不要開啟）；O 總覽；F 全螢幕；閱讀版顯示全部內容與筆記；瀏覽器列印可輸出 PDF。開啟 `index.html` 即可離線使用；搬移或分享時，請保留同資料夾內的 `assets/`。來源連結需連線。

前半部以 AutoResearch、AIDE 與 MLE-bench 為主，接著進入 AutoResearch vs RSI。時間有限時，可略過評分公式數字例子與備用頁。

## 01｜讀書會 · 2026.10.19

### AutoResearch 與 RSI

開場先說本次分成兩部分。第一部分用 AutoResearch 泛指 LLM 協助自動實驗與研究工程的主題，Karpathy autoresearch 則是其中一個具體專案，不把所有自動研究方法都說成此專案。第二部分用 Dream-RSI 展開特定的搜尋策略自我改善。這是概念路線，AIDE 的發表早於 Karpathy 專案。

## 02｜分享路線

### Outline

依分享層級介紹：第一部分 AutoResearch，背景先介紹 AutoML（PyCaret / Optuna）與 Neural Architecture Search（EfficientNet），再介紹 Andrej Karpathy 的 AutoResearch 專案與 AIDE。第二部分 RSI，先比較 AutoResearch 與 RSI，再介紹 DREAM-RSI。 DREAM-RSI 內部依序為流程圖、元件與分工、Online rollout、Offline evaluation、Replay objective 概念、Policy improvement and selection，再補充實驗結果。詳細程式與公式放備用。

## 03｜AutoResearch · 背景

### 背景：自動化模型設計

開頭先從大家熟悉的調參經驗講起：我們會換模型、改 learning rate、嘗試 preprocessing。自動化這些選擇不是 LLM 出現後才有。這是 AutoML 與 NAS 的自然入口。不要把它們等同完整自主科學發現。

## 04｜AutoResearch · 背景 · AutoML

### AutoML：自動選擇 ML 流程中的設計

這張是範圍圖。AutoML 涵蓋 pipeline 選擇、超參數最佳化等自動化設計問題，NAS 常被放在這個廣義範圍下。不是每套 AutoML 系統都做表格裡所有事情。驗證集用於搜尋，最後仍需要獨立測試資料檢查泛化。表中候選為教學例子。

## 05｜AutoResearch · 背景 · AutoML

### PyCaret / Optuna：我用過的工具

這頁先用第一人稱說：我以前用過 PyCaret 和 Optuna。使用者只確認用過，沒有提供任務、成效或專案細節，因此不補寫個人案例。PyCaret 是整合工作流程的 low-code library；Optuna 是超參數最佳化框架，可作為 AutoML 系統的元件，不等同完整的端到端 AutoML 平台。是否啟用 pruning 取決於設定與 objective 的回報方式。可用一句話轉場：如果連架構也交給搜尋，就會進到 NAS。

## 06｜AutoResearch · 背景 · Neural Architecture Search (NAS)

### Neural Architecture Search (NAS)

依 NAS 的常見三元件拆法講解。策略可以是強化學習、演化或其他最佳化方法；不預設每個 NAS 都用 LLM 或 RL，也不預設每個候選都完整重訓。這裡可以連結到後面 AIDE 的搜尋空間、策略與評估，但不宣稱兩者的搜尋成本一樣。 圖片僅作 NAS 的例子：原始 LSTM 在左上，其餘兩個是搜尋得到的 recurrent cells。右上搜尋空間不含 max 與 sin，下方搜尋空間包含它們，但 controller 沒有採用 sin。用這張圖說明：搜尋可以深入到 cell 內部的連接與運算，不只是選層數。圖中的 controller 是提出架構的模型，被搜尋的 cell 才是候選解。可點圖放大，按 Esc 或關閉按鈕返回。

## 07｜AutoResearch · 背景 · NAS · EfficientNet

### EfficientNet：NAS 搜尋基底與模型縮放

回應大家熟悉的例子：EfficientNet 確實使用 NAS，但精確說法是搜尋基底 EfficientNet-B0，再以 compound scaling 擴展為模型家族。不能說 B0 到 B7 都是分別做一次 NAS 搜出來，也不能把整篇貢獻只歸於 NAS。作者使用 AutoML MNAS framework，目標兼顧 accuracy 與 FLOPs。

## 08｜AutoResearch · AutoResearch (Andrej Karpathy)

### AutoResearch：從設定搜尋到程式碼實驗

這是對常見設計的比較，不是 AutoML 全領域的嚴格分類或能力上限。傳統 AutoML 也能有可程式化搜尋空間，LLM agent 也仍受環境與評估限制。接下來的問題：把會寫程式的模型接到訓練與評估工具，能否讓它自行持續實驗？這就接 Karpathy autoresearch。

## 09｜AutoResearch · AutoResearch (Andrej Karpathy)

### AutoResearch：用 program.md 規範 LLM

這頁的重點是 prompt 層的設計：用單一 program.md 規範 coding agent，包含 loop、Git 版本追蹤、指標、保留／回退與檔案邊界。整個系統仍需要 coding agent、GPU、train.py、prepare.py 等執行環境，不應說只有一份 Markdown 就能完成訓練。官方指標是 val_bpb（validation bits per byte），不是 val_ppl。先跑 baseline，修改後 commit，再執行並把 commit、分數、記憶體、狀態和摘要寫入 results.tsv。keep 是保留這次修改接著做實驗；discard 是回退程式後仍繼續整個 loop。錯誤另外記為 crash，可先嘗試修復。除分數之外，原指令也考慮程式簡潔性，允許品質近似但更簡單的修改。此處只做概述，再接 AIDE 的顯式搜尋策略。 在 program.md 指定規則的句子下，加入使用者提供的實驗進度圖。灰點包含未保留的實驗，綠線只隨新最佳值下降。圖中數字為該次 run 的記錄，不視為跨 run 保證或本分享重現的結果。本頁可向下捲動，點圖可放大。

## 10｜AutoResearch · AIDE

### AIDE：如何管理多個探索方向？

轉到 AIDE。這裡是動機，不是證明 autoresearch 一定會卡住。若一個方向需要先退步後改善，或兩個方向各有潛力，多候選紀錄與選點規則就值得明確化。

## 11｜AutoResearch · AIDE

### AIDE：四個元件如何分工？

依 AIDE §3.2 的四個小節說明。Search Policy 是手寫程式，用已保存節點的狀態與分數決定起點；初始方案不夠時 Draft，符合條件時 Debug，其他情況通常 Improve 全樹最佳有效解，可選中間節點。論文描述規則骨架，現行官方實作另有 debug_prob 的機率判斷，不能簡化成只要有 bug 就優先 Debug。Coding Operator 是 LLM，Draft 從空解法開始，Debug 讀程式與錯誤紀錄，Improve 讀有效程式並提出一項 atomic change；每種操作各有 prompt，不能假設所有操作都使用完全相同的 context。Summarization Operator 從歷史樹挑選想法、分數、超參數與除錯資訊，提供精簡記憶；原文沒有要求它必須是另一個 LLM。Data Preview 是資料集概況，例如列數、欄位與分割，並非把完整 dataset 塞進 prompt，也不等於完整 EDA。它們不是四個依序執行的獨立 Agent：摘要與 preview 是 coding prompts 的資訊來源，policy 選點，LLM 生成，最後由執行評估流程測量結果並記錄回樹。 本頁依實際程式的 if 順序列出四步：先補 Draft；數量足夠後，抽中 Debug 才隨機選符合條件的 buggy 葉節點；若未選 Debug 且沒有有效解，回到 Draft；否則選最佳有效解 Improve。沒有候選符合 Debug 條件時也會往後走。Draft 次數包含失敗方案。num_drafts、debug_prob、max_debug_depth 都可設定，預設值不直接視為原論文所有實驗條件。

## 12｜AutoResearch · AIDE · Algorithm 1

### AIDE：一輪探索如何執行？

將前一頁四個元件對照原論文 Algorithm 1。開始時 T 為空，base solution 為空解法 s0。第 4 行 LLM 依選定程式與摘要提出新程式，第 5 行執行評估，第 6 行保存程式、結果與父子關係，第 7 行由 policy 選下一個 base。Data Preview 作為額外資料背景進入 coding prompt，未單獨寫在這個抽象公式。重複 N 次後回傳找到的最佳解，不一定是最新節點。此演算法骨架沒有展開 Draft、Debug、Improve 的條件，下一頁再拆開。

## 13｜AutoResearch · AIDE

### AIDE：Draft / Debug / Improve

原論文的概念規則是先達到目標初始解數，再在允許條件下 debug，否則 improve 最佳非 buggy 解。現行 agent.py 的除錯具有機率設定，不能說每次有 bug 都優先修。一次 atomic change 提升可歸因性，但不等於因果保證。 原論文 Figure 1。s0 是空解法，Draft 產生 s1、s2、s3。s1 和 s3 執行有問題，Fix（也就是 Debug）嘗試修復；s2 有效，Improve 產生 s6。灰色是 buggy，米色是有效，粉紅是圖中標示的最佳候選。圖例原文寫 Optimal Solution，但不表示演算法證明找到全域最優。圖中 s1 有兩個 Fix 孩子，是概念示意；現行官方 search_policy 的 Debug 選點限制為 buggy 葉節點，因此不能直接把此圖當成該實作的逐輪精確執行紀錄。Improve 則可再次選中間的最佳有效節點。摘要仍以節點的方案、分數與必要錯誤線索提供 context，避免塞入全部 logs。

## 14｜AutoResearch · AIDE · MLE-bench

### MLE-bench：評估 Agent 的 ML 工程能力

這是 2024 年提出的 MLE-bench，原論文 75 個 Kaggle 競賽。它把公開訓練資料重新分割，為 agent 準備資料與任務說明，最後依保留測試標籤評分。得牌率表示達到 bronze、silver 或 gold 門檻的任務比例，不是模型 accuracy，也不是平均超越多少參賽者。AIDE 是此 benchmark 使用的 agent scaffold 之一。原論文 AIDE + o1-preview 的 16.9% 得牌率是特定模型與預算設定，若口頭提及應一起說明。這套評測是 ML engineering，不能涵蓋所有開放式科學研究能力。下一頁 Weco-Kaggle 是另一套評測，不與 MLE-bench 混用。

## 15｜AutoResearch · AIDE · Weco-Kaggle

### AIDE：Weco-Kaggle 的實驗結果

讀法：在每個任務計算超越多少比例的人類參賽者，再跨任務平均，得到 51.38%。另有一半任務超過中位數。測試集與原 Kaggle 私有測試集可能不同、資料污染也可能存在。這些結果不能與 Dream-RSI 的 call 數做直接排名。原論文表 2 的逐列布林有可疑不一致，因此這裡只用表 1 彙總。

## 16｜AutoResearch · AIDE · Additional Reading

### Additional Reading

參考文獻依指定順序排列：AIDE、AIRA、AIDE2、AIRA2。採首位作者 et al.、年份、完整論文標題與 arXiv 編號，標題連結至核對版本。第 2、4 篇為 FAIR at Meta 系列，第 1、3 篇為 Weco 系列。AIDE2 的正式標題是 Recursive self-improvement of AI research agents，標題本身沒有 AIDE2 字樣。本頁不以編號暗示發表時間排序。

## 17｜RSI · AutoResearch vs RSI

### AutoResearch vs RSI

這張是 RSI 部分的起點。左欄依前半部 autoresearch 與 AIDE 說明候選解法改善，右欄限定本次 Dream-RSI 的具體機制。AutoResearch 與 RSI 並非互斥分類：系統可以同時自動做研究，也改善自己的控制器。RSI 更廣泛的定義可以涵蓋其他元件；本次不宣稱所有 RSI 都只改搜尋策略，也不宣稱改策略就證明無限遞迴加速。接下來才進入 Dream-RSI 方法。

## 18｜RSI · DREAM-RSI · 1. 流程圖

### DREAM-RSI流程圖

先用論文 Figure 1 看完整循環：Online exploration 產生探索樹；將歷史建立成回放環境；Policy-development agent 在固定 simulator pool 中逐版改寫並評估策略，選出的策略再用於下一輪線上探索。接下來先介紹各個角色，再分別展開 Online 與 Offline 流程。

## 19｜RSI · DREAM-RSI · 2. 元件與分工

### 元件與分工

這頁只介紹角色分工：Python exploration policy 決定下一批工作與停止；LLM discovery agent 產生候選程式；Evaluator 依固定協定評估；LLM policy-development agent 讀取回放回饋並改寫策略。下一頁開始說明 Online rollout。

## 20｜RSI · DREAM-RSI · 3. Online rollout

### DREAM-RSI：Online rollout 流程

依 §3 Online rollout。t 是外層迭代，k 是本次 rollout 內的批次輪數。本次 πt 固定，不表示每輪行動相同，控制器仍依已觀察結果調整選擇。歷史 Ht-1 可以作 context，但不直接併入正在建立的當前樹。每個被選的父節點產生一個新 child，保存自己的 workspace 與評估結果。正文用根加葉節點的可選集合；附錄 grid 實作則提供多個 legal roots，可同批開新分支。線上轉移有隨機性，即使同起點也可能產生不同解法。完成後新增的真實結果才成為 offline 的資料。

## 21｜RSI · DREAM-RSI · 3. Online rollout

### DREAM-RSI：Online rollout 互動示範

從只有r開始建構當前探索樹，不顯示未生成節點或預先存在的完整樹。這是教學模擬：固定手寫控制排程，預設生成與評估結果，沒有真的呼叫LLM或Evaluator；真實online的狀態轉移有隨機性，同一起點可能產生不同結果。本輪πt固定，動作仍隨當前樹逐批改變。批次依序為{r}、{r,A1}、{r,B1}、{A2,C1}、{B2,C2}，每個批次都只選當前root或leaf，W=2；兩次下一步完成一輪，先選批次，再模擬worker恢復工作區、產生候選與評估，每個被選父節點新增一個child。教學K1=5輪，共9個calls，得到完整τ₂。分數及父子關係與後方Offline互動的τ₂完全相同：A=.30/.42/.98，B=.45/.61/.70，C=.60/.66/.75。完成後示意將τ₂及工作區快照、觀察、分數等記錄加入H；之後Offline從這棵已記錄的樹逐步揭露，不生成新候選。上一步僅供教學回看，可完整還原每個選點與生成階段；不表示真實線上成本能撤回。

## 22｜RSI · DREAM-RSI · 4. Offline evaluation

### DREAM-RSI：Offline evaluation 流程

依 §3 Offline evaluation。這頁只說明固定一個候選策略時怎麼評估，候選如何產生在 Policy improvement 頁再說。每個版本 m、每棵歷史樹 i、每個 rho 都重新由根開始回放；rho 為 0、0.25、0.5、0.75、1，表達不同預算偏好。每輪可見子樹擴大，但完整歷史樹不變。非根節點取唯一尚未揭露的歷史後繼；正文選根時開啟最早建立且尚未開啟的分支。空 batch、達 K2 輪或已揭露全樹時停止。回放不生成歷史以外的新結果，也不重跑 evaluator。calls 是所揭露非根節點代表的線上生成成本，不等於 offline 當下實際新增的 LLM 生成呼叫。

## 23｜RSI · DREAM-RSI · 5. Replay objective

### DREAM-RSI：Replay objective 的概念

依 Eq.(1) 解釋概念，主線不推導公式。每個 rho 的完整回放產生一個 calls 與正規化品質點，保留非支配點形成 frontier；面積獎勵少 calls、高品質。品質以歷史最佳 Si 正規化，成本以歷史節點數 Bi 作尺度。平行懲罰是各 rho 下 k/n 的平均，比值越低，平均批次越大；零 calls 貢獻零，權重 lambda 控制取捨。這只是一個代理指標，不涵蓋完整離線開發成本，也不是實測 wall-clock。數字算例移到備用頁。 主線僅保留 V = H − λP，以文字概述計算方式，不展示 H、P 的展開公式與數值例子。

## 24｜RSI · DREAM-RSI · 6. Policy improvement and selection

### DREAM-RSI：Policy improvement and selection

依正文 Policy improvement and selection，策略版本按順序生成。從 incumbent π0 開始，完成 replay 後，policy-development agent 根據該版本軌跡、分數與先前修訂回饋改寫 π1，再評估 π1，接著改寫 π2，以此類推。不是先獨立生成多個版本後才統一評估。每個版本都在同一個固定歷史池上、不同預算偏好下回放，以便比較。實驗 M=4，包含目前版加三次改寫。版本生成是 sequential，不代表版本分數單調提高；最後從所有版本選最佳，可能選回較早版本或原版。保證僅適用固定歷史池的平均分數，不保證下一輪 online 結果。已移除原有合成樹的互動示範。

## 25｜RSI · DREAM-RSI · 4. Offline evaluation

### DREAM-RSI：Offline replay 互動示範

提供τ₁與τ₂兩棵固定歷史樹，拓樸相同但分數不同，全部分數為教學假資料。切換歷史樹會保留目前策略，並清空回放進度及上一步紀錄。τ₂中A分支為.30/.42/.98、B為.45/.61/.70、C為.60/.66/.75，歷史最佳.98；M1與M2可找到.98，M3先開三分支再延伸C，最後延伸B1，找到.75，正規化品質.75/.98約.765。以下原單樹路徑數字是τ₁的結果。三種策略亦為手寫教學規則，不是作者的策略。下拉標籤對照：M1=逐步深入、M2=交錯平行、M3=優先Propose；這些是教學標籤，不表示論文實際策略或逐版改寫結果。本次互動視為第5種rho=1；前4種rho=0/.25/.5/.75的結果以教學快取預填，分別使用0/1/3/5 calls，分數及輪數與各策略可達前綴相符。完成本次後以全部5組結果計算Eq.(1)的H、P與V_i^m。H先去除重複及被支配點，使用B=9正規化；P對5組k/n取平均，n=0貢獻0；lambda=.10為教學選值。前4rho數據只供計分，不提供給策略。可開啟計分視窗檢視5列，尚未完成或退回最後一步前不顯示V。W=2，上限6 calls由教學策略決定，預先設定三條根分支、每分支最多 refine 三步。逐步深入每輪只選一點，依序揭露 A1、A2、A3、B1、B2、B3，6 calls用6輪。M2交錯平行 batch 為 {r}、{r,A1}、{A2,B1}、{B2}；第2與第3輪各同批代表2 calls，畫面明確標示平行且每批只增加一輪，同樣6 calls用4輪，均找到.91；歷史最佳為未揭露的C3=.95，a=.91/.95。優先 Propose 先連續三輪選r，依序開出A1、B1、C1，再依已揭露分數選最高分可延伸葉節點；接著揭露C2、C3、A2，6 calls用6輪，最佳.95，a=1。新策略不讀取未揭露分數，三條根分支上限是教學設定。每按兩次完成一輪：先選batch，此時未揭露、成本不增；再由simulator deterministic查記錄並揭露。上一步按鈕可回到前一個選點或揭露狀態，同時還原可見節點、分數、calls、輪數與回放紀錄；這是教學回看，不是探索策略撤銷歷史結果。選r依歷史建立順序開分支，非根每次取唯一child，不能跳到孫節點。策略函式僅接收已揭露觀察；完整答案開關只改教師視角，不改策略輸入。灰色樹形是教學底圖，亦不提供給策略。分數與calls代表原先線上生成成本，此處沒有重新生成或評估程式。停止後本次(n,a,k)與前4rho的教學結果合併，計算此策略在當前歷史樹的V_i^m；此頁尚未跨歷史樹取平均V^m。

## 26｜RSI · DREAM-RSI · 實驗結果

### DREAM-RSI：實驗結果與解讀

主要 controlled baseline 固定 discovery agent、evaluator、起始 policy 和每輪預算，差別是後續是否改善 policy。call 數不含所有 meta 成本。162 倍的標題結果涉及不同模型，因此不當作純策略因果增益。所有數據均為作者報告，非我們重現。

## 27｜總結 · AutoResearch 與 RSI

### AutoResearch 與 RSI：三個系統的比較

這是講者綜合比較。三者都會使用程式執行和 LLM，但 LLM 扮演的決策層級不同。autoresearch 的受訓模型權重會在每次實驗更新，而不是 coding agent 自己的基礎模型權重被更新。不要把三者說成相同條件下的優劣排名。

## 28｜總結 · 討論

### AutoResearch 與 RSI：討論問題

可讓聽眾先選任務：GPU kernel、資料清洗 pipeline、模型訓練。討論 evaluator 是否穩定、歷史 coverage 是否足夠、環境與上下文是否改變結果。可提出保留未參與策略修改的歷史世界與多次線上 rollout 作為評估建議，明確說是我們的建議。

## 29｜總結

### AutoResearch 與 RSI：本次分享重點

收束到本次主線：當候選生成變便宜，探索管理本身也值得成為優化對象。但 evaluator 品質與泛化證據決定我們能相信多少。此路線為概念比較，不是歷史或血緣關係。

## 30｜來源 · 前言

### AutoML、NAS 與 EfficientNet 的來源

前言的 AutoML 與 NAS 採用原領域教材作為概念來源，EfficientNet 的方法由原論文與作者文章交叉核對。整體敘事是講者安排，沒有聲稱 autoresearch 直接繼承 EfficientNet 或 AIDE。

## 31｜來源

### 來源、版本與閱讀入口

本簡報以本地兩篇論文 PDF 與官方 repository 為來源，未宣稱核對最新 arXiv 修訂。全部實驗數字是作者報告。所有示意例子的數據另有標示。報告重點可在這頁結束，後面三頁是問題備用。

## 32｜備用 · AIDE / DREAM-RSI

### AIDE 與 DREAM-RSI：搜尋結構的差異

每個節點一個 parent 並不足以推出它只有一個 child。Dream-RSI 的唯一 child 來自 leaf-only selection 加每次一個 child 的規則。不要在 AIDE 上套用這個限制。

## 33｜備用 · RSI · DREAM-RSI

### DREAM-RSI：正文與附錄的 Root 介面

這是先前逐段閱讀發現的重要修正。不能因正文 r 只有一個，就宣稱實作第一輪一定只有一個 worker。附錄 line 103–105 允許 several roots，line 190 以後還要求 plan_grid。論文沒有在此完整解釋兩種描述如何一一對應，不自行補成已證明等價。

## 34｜備用 · RSI · DREAM-RSI

### DREAM-RSI：泛化評估的討論建議

這些是讀書會可提出的評估建議，不是作者已完成的實驗，也不是知識庫已確立的結論。可討論是否要跨 task holdout，以及同 task 新 seed 能檢查什麼、不能檢查什麼。

## 35｜備用 · DREAM-RSI · Python 策略

### DREAM-RSI：Python 策略如何執行？

此為附錄 D.2 骨架節錄，省略初始化與結果記錄。控制器重建成功 anchor、完整趨勢、失敗與修復序列，將 exploitation、exploration、最多一個 recovery 組成 batch。prompt 指示 deterministic queues 並不隨機抽樣。這些是作者對開發 agent 的約束，不等於所有最終策略細節已公開。 本頁程式碼下方逐行解釋 observed、update_closed、select_batch、停止條件與 probe_batch。這是執行骨架，沒有展示完整的排序或停止門檻。條列說明與程式碼在同一頁，可向下捲動閱讀。

## 36｜備用 · DREAM-RSI · Offline replay

### DREAM-RSI：回放的能力與限制

Replay 是有支持範圍的經驗環境。假如新 policy 想產生一條歷史上不存在的 refinement，它沒有新結果可以揭露。可以把它類比離線資料 coverage 問題，但本論文並未做一般反事實估計。

## 37｜備用 · DREAM-RSI · Replay objective

### DREAM-RSI：品質與成本的評分例子

教學例子。每個點代表某個 rho 下的一次完整 replay 結果，不必是同一條軌跡的中間截點。被支配點如 (5,0.6) 先移除。a=1 只代表找到此歷史樹的最佳結果。此 H 不能理解為模型 56% 正確率。若時間有限跳過此頁。

## 38｜備用 · DREAM-RSI · Policy selection

### DREAM-RSI：策略改寫與選擇

數字為示意。policy-development agent 讀取當前版本和先前修改的 feedback，接著改 code。每個版本都在同一歷史池跑。不是只接受改善再前進，也不是最後版本一定部署。保留原版所以固定歷史平均不下降。

## 39｜備用 · DREAM-RSI · Policy selection

### DREAM-RSI：歷史分數不下降的保證

這個保證由取最大值直接得到，不是證明 LLM 每次修改有效，也不是證明遞迴能力無限提升。跨 t 歷史池改變，不能拿各輪不同資料集分數宣稱全程單調。這是本次讀書會最值得強調的邊界。