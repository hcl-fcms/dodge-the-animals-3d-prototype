# Dodge the Animals · iPad 體感 v2

保留 Group A 學生的 Three.js 三線閃避、收集星星、三種難度與 60 秒有效活動時間。重寫相機啟動、人體模型、校準及動作解讀；不是重新設計學生的遊戲規則。

## 使用

以 HTTPS 靜態網站開啟 `index.html`，建議用 iPad Safari 直接開啟，避免 App 內嵌瀏覽器。電腦開發可用 `python3 -m http.server 5196 --bind 127.0.0.1`；其他裝置不能透過普通 HTTP IP 網址使用相機。

1. 選難度，按「開啟體感」，允許前置鏡頭。首次載入約需 16 MB（瀏覽器按 SIMD 支援選擇其中一個 WASM），整個可部署目錄約 26 MB。
2. 把 iPad 放穩，保持 2 米安全活動空間，讓肩、髖與兩膝入鏡，腳踝可在鏡頭外。
3. 企定約 1.6 秒校準；倒數後左右交替提膝／原地踏步前進，身體向左／右移動控制閃避。
4. 看綠色骨架、校準進度與提示確認感測狀態。停止踏步或離鏡時遊戲停止前進。
5. STOP 會關閉鏡頭；繼續會重開並重新校準，保留本回合分數和時間。返回設定會清除本回合並關閉相機。
6. 若無法啟動，可重試或按「改用觸控」。觸控需按住 Run，再按左右；鍵盤使用 Space + 方向鍵／A、D。

需要 WebGL 2、WebAssembly、ES modules 及相機權限。未承諾所有舊 iPad 均可支援；實際最低裝置版本須用校內 iPad 驗證。無 import map 依賴。

## 改動

- three.js r170、MediaPipe Tasks Vision 0.10.18、Pose Landmarker Lite 模型均從同站載入，不依賴 CDN 即時可達。
- 以 CPU 推論，每次僅處理一人與最新相機 frame，至少相隔 100 ms，與 3D 繪圖更新分開。
- 相機預覽先顯示，明確 playsinline／muted／autoplay，等待可用影片尺寸才開始辨識。
- 以肩髖比例校準移線和提膝；不要求腳踝可見；交替踏步與時間閾值減少抖動誤判。
- 相機 session 世代識別防止舊啟動復活；三次辨識例外即停止，權限／逾時／HTTPS 錯誤有提示。
- 暫停、背景及離開會釋放鏡頭與模型；長時間失去追蹤、轉向後重新校準。
- 降低相機模式像素比，停用抗鋸齒，並釋放舊動物的幾何及材質，減少持續遊戲的資源累積。

影像不錄影、不上傳。保留的「Voice stop」為明確選擇加入功能，瀏覽器語音辨識可能使用網上服務；不需語音也可隨時 STOP。

## 學生改動與驗收

教師／AI 負責相機及工程修正，學生繼續擁有玩法與參數的判斷。

- WHY：學生解釋為何要校準、為何抖動不能算踏步。
- HOW：每人試站定、提同一隻膝、交替提膝、左右閃避各 10 次，記錄成功／誤判次數；由教師觀察安全及動作。
- TRANSFER：換一部 iPad 或改直向擺放，學生自行重新校準，選一個參數比較前後結果。

可調參數在 `index.html` 的 CONFIG：難度數量、速度、活動時間、碰撞規則、motion 的 lane／lift／freshMs／runMs。這些仍屬試驗設定，不是已驗證的體能評量指標。

## 工程測試

`node --test tests/*.test.mjs`：15 項動作及相機 session 回歸測試。

瀏覽器測試需 playwright-core 及 Chromium。啟動 5196 靜態伺服器；設定 PLAYWRIGHT_MODULE（未安裝在專案時）及 CHROMIUM_EXECUTABLE；依次執行 `node tests/dodge-qa.cjs`、`node tests/dodge-model-qa.cjs`、`node tests/lifecycle-browser.cjs`。

後兩項需先下載 Google 公開測試人物圖至 artifacts/pose-fixture.jpg：來源 https://storage.googleapis.com/mediapipe-assets/pose.jpg 。此圖不納入交付壓縮包。

詳見 `artifacts/final-evidence.md`。瀏覽器尺寸模擬與靜態測試人物只證明相應程式路徑，不等同真實 iPad 或學生踏步測試。

## 第三方來源

- 原學生版本：https://github.com/hcl-fcms/dodge-the-animals-3d-prototype
- Three.js r170，MIT：vendor/THREE-LICENSE
- MediaPipe，Apache 2.0：vendor/vision/LICENSE；固定包版本 0.10.18。
- 模型：https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task
- 模型／API：https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js
- Safari 影片政策：https://webkit.org/blog/6784/
