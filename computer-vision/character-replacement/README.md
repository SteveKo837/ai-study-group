# 舞蹈影片換角

**Author:** Steve<br>
**Date:** 2026-12-06<br>
**Domain:** Computer Vision

## 互動報告

**[開啟互動報告](https://steveko837.github.io/ai-study-group/computer-vision/character-replacement/)** · [查看 HTML 原始碼](./index.html)

以 Kiara 和 Mori 的舞段比較角色生成與舞台合成，再接續 Jason 的 Stable Diffusion 與 Flow Matching，追蹤 Wan-Animate-2 怎麼讀原舞、比對位置並估計影片特徵。

保留整個目錄，直接以 Chrome 開啟 `index.html` 即可。影片、公式、圖片與控制項可離線使用，外部參考教材需要網路。

- [同步對照](https://steveko837.github.io/ai-study-group/computer-vision/character-replacement/#demo) 可切換兩個舞段，暫停逐幀檢查。兩支本機實驗影片皆為無聲、24 fps，左側原舞，右側換角結果。
- [雙分支架構動畫](https://steveko837.github.io/ai-study-group/computer-vision/character-replacement/#dit/motion) 共 24 段，長 2 分 24 秒。可以切換 Kiara 首窗與續窗、逐段暫停、變速及全螢幕播放。左側為論文 Figure 1，右側以工作流尺寸示意特徵變化。按空白鍵播放或暫停，左右方向鍵切換步驟（先讓動畫取得焦點）。
- [逐層尺寸表](https://steveko837.github.io/ai-study-group/computer-vision/character-replacement/#dit/shapes) 可切換 Kiara 首窗與續窗，對照生成支和動作支的輸入、各層運算、快取及輸出。第 18、19 幕對應[速度預測頭與重排](https://steveko837.github.io/ai-study-group/computer-vision/character-replacement/#dit/head)。
- [Sparse-Ref](https://steveko837.github.io/ai-study-group/computer-vision/character-replacement/#attention/mask) 比較生成、立繪和原舞三種查詢的可見位置，逐步查看兩種注意力的矩陣尺寸與 softmax 的計算範圍。
- [3D RoPE](https://steveko837.github.io/ai-study-group/computer-vision/character-replacement/#rope) 用同一格比較兩支影片的時間與空間編號。可切換欄號偏移，展開查看旋轉頻率和內積公式。
- [六步採樣](https://steveko837.github.io/ai-study-group/computer-vision/character-replacement/#sampling/lab) 追蹤一個數值。第 20–23 幕解釋終點估計、時間排程與重新加噪。時間依 Kiara 首窗的 Simple 排程計算，其餘數值為教學假設。
- [續接與切鏡](https://steveko837.github.io/ai-study-group/computer-vision/character-replacement/#continue) 切換完整原舞與裁切檔，分辨 offset 和續接幀數。用[分組圖](https://steveko837.github.io/ai-study-group/computer-vision/character-replacement/#continue/padding)調整新幀數，查看補齊、遮罩和解碼裁切，再對照五個實際窗口。5 幀續接僅為推算。
- [實驗與限制](https://steveko837.github.io/ai-study-group/computer-vision/character-replacement/#results) 記錄模型選擇、解析度與步數比較和遮罩失敗案例。

## 來源

- [Jason 的《從去噪，到一次生成》](https://steveko837.github.io/ai-study-group/generative-models/diffusion-flow/)。版式和導覽參考此教材，沿用其基礎樣式及本地 [KaTeX](./assets/katex/LICENSE)。
- [Wan-Animate-2 論文](https://arxiv.org/abs/2608.06009)，含 Figure 1 架構圖。
- [ComfyUI 7c4390a6](https://github.com/Comfy-Org/ComfyUI/tree/7c4390a6f70cd8eb41014d6af52969397a752fc4) 的影片條件、模型與採樣實作。
