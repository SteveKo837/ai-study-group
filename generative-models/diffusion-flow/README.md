# AI 讀書會｜從 Diffusion 到 MeanFlow

**Author:** JasonLuo<br>
**Date:** 2026-12-20（更新於 2026-12-19）<br>
**Domain:** [Generative Models](../)

## Overview

這份靜態網頁包含八個分頁，從 Diffusion 與 Flow 總覽開始，依序介紹 DDPM、Score Matching、DDPM 與 SDE 的關係、Flow Matching 與 Rectified Flow、MeanFlow、Stable Diffusion，最後附上自然影像與流形實驗。

## 開啟報告

[開啟互動報告](./index.html)

離線閱讀時，請保留整個資料夾，用瀏覽器開啟 `index.html`。網頁、公式、圖片與影片皆可離線使用。外部論文連結需要網路。點選動畫可放大、暫停或拖曳播放進度。

## GitHub Pages

把這個資料夾內的檔案與子目錄放在 GitHub Pages 發布目錄，讓 index.html 位於該目錄的第一層。所有本地資源都使用相對路徑，無需建置。請先確認網站可見範圍和圖像分享權限。

## 檔案結構

- `index.html` 為入口，含頁首與分頁導覽。
- `assets/styles.css` 管理桌機和手機版面。
- `assets/js/content.js` 包含共用元件、Flow Matching、MeanFlow 與 Stable Diffusion。
- `assets/js/diffusion.js` 包含總覽、DDPM、Score Matching 和 DDPM vs. SDE。
- `assets/js/manifold.js` 包含流形實驗。
- `assets/js/report.js` 和 `assets/js/experiments.js` 控制分頁、放大檢視與互動實驗。
- `assets/images/` 存放圖表與實驗圖片。
- `assets/videos/` 存放四支 H.264 MP4 動畫，每輪 7 秒。
- `assets/katex/` 包含公式排版程式、字型與 [KaTeX 授權](./assets/katex/LICENSE)。

## References

- [Auto-Encoding Variational Bayes](https://arxiv.org/abs/1312.6114)
- [Denoising Diffusion Probabilistic Models](https://arxiv.org/abs/2006.11239)
- [Denoising Diffusion Implicit Models](https://arxiv.org/abs/2010.02502)
- [Estimation of Non-Normalized Statistical Models by Score Matching](https://www.jmlr.org/papers/v6/hyvarinen05a.html)
- [A Connection Between Score Matching and Denoising Autoencoders](https://doi.org/10.1162/NECO_a_00142)
- [Generative Modeling by Estimating Gradients of the Data Distribution](https://arxiv.org/abs/1907.05600)
- [Score-Based Generative Modeling through Stochastic Differential Equations](https://arxiv.org/abs/2011.13456)
- [High-Resolution Image Synthesis with Latent Diffusion Models](https://arxiv.org/abs/2112.10752)
- [SDXL: Improving Latent Diffusion Models](https://arxiv.org/abs/2307.01952)
- [SDXL Refiner 1.0 官方 Model Card](https://huggingface.co/stabilityai/stable-diffusion-xl-refiner-1.0)
- [Scaling Rectified Flow Transformers for High-Resolution Image Synthesis](https://arxiv.org/abs/2403.03206)
- [Flow Matching for Generative Modeling](https://arxiv.org/abs/2210.02747)
- [Flow Straight and Fast: Learning to Generate and Transfer Data with Rectified Flow](https://arxiv.org/abs/2209.03003)
- [Mean Flows for One-step Generative Modeling](https://arxiv.org/abs/2505.13447v1)
- [MeanFlow 官方程式碼](https://github.com/Gsunshine/meanflow)
- [What Regularized Auto-Encoders Learn from the Data-Generating Distribution](https://arxiv.org/abs/1211.4246)
- [google/ddpm-ema-celebahq-256](https://huggingface.co/google/ddpm-ema-celebahq-256)
