const base=new URL('./',import.meta.url);
async function createDetector(){
 const {FilesetResolver,PoseLandmarker}=await import('./vendor/vision/vision_bundle.mjs');
 const files=await FilesetResolver.forVisionTasks(new URL('vendor/vision/wasm/',base).href.replace(/\/$/,''));
 return PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:new URL('models/pose_landmarker_lite.task',base).href,delegate:'CPU'},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.45,minPosePresenceConfidence:.45,minTrackingConfidence:.45,outputSegmentationMasks:false});
}
export function cameraError(e){
 const messages={NotAllowedError:'未獲相機權限。請在 iPad「設定 → Safari → 相機」允許，然後重試。',NotFoundError:'找不到前置鏡頭，請使用觸控模式。',NotReadableError:'相機可能被其他 App 使用，請關閉其他視像 App 後重試。',OverconstrainedError:'相機不支援所要求的設定，請重試。',SecurityError:'相機需要 HTTPS；請在 Safari 直接開啟網站。',TimeoutError:'相機或模型載入逾時，請檢查網絡後重試。'};
 return messages[e?.name]??`體感啟動／辨識失敗：${e?.message??'未知錯誤'}。可重試或改用觸控。`;
}
export class PoseCamera{
 constructor({mediaDevices=globalThis.navigator?.mediaDevices,secure=globalThis.isSecureContext,detectorFactory=createDetector,waitMs=25000}={}){Object.assign(this,{mediaDevices,secure,detectorFactory,waitMs});this.generation=0;this.stream=null;this.detector=null;this.timer=null;this.video=null;this.fps=0;}
 stop(){this.generation++;clearTimeout(this.timer);this.timer=null;this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;this.detector?.close();this.detector=null;if(this.video){this.video.pause();this.video.srcObject=null;}this.video=null;}
 async start(video,{onFrame,onStatus=()=>{},enabled=()=>true,onError=()=>{}}={}){
 this.stop();const generation=this.generation;let stream=null,detector=null;const current=()=>generation===this.generation;
 const timed=promise=>{let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new DOMException('啟動逾時','TimeoutError')),this.waitMs);})]).finally(()=>clearTimeout(timer));};
 try{
  if(!this.secure||!this.mediaDevices?.getUserMedia)throw new DOMException('需要 HTTPS 及 Safari 相機支援','SecurityError');
  onStatus('正在請求前置鏡頭…');
  const request=this.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:20,max:30}}});
  request.then(s=>{if(!current())s.getTracks().forEach(t=>t.stop());},()=>{});
  stream=await timed(request);if(!current()){stream.getTracks().forEach(t=>t.stop());return false;}
  this.stream=stream;this.video=video;video.muted=true;video.playsInline=true;video.autoplay=true;video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');video.srcObject=stream;
  await timed(video.play());if(!current())return false;
  await timed(new Promise(resolve=>{const check=()=>{if(!current()||video.readyState>=2&&video.videoWidth>0)return resolve();setTimeout(check,80);};check();}));if(!current())return false;
  onStatus('相機已開啟，正在載入本機人體模型…');
  const task=this.detectorFactory();task.then(d=>{if(!current())d.close();},()=>{});
  detector=await timed(task);if(!current())return false;this.detector=detector;
  onStatus('模型就緒，請露出肩、髖及兩邊膝蓋');let lastTime=-1,errors=0;
  const tick=()=>{
   if(!current())return;
   if(enabled()&&!document.hidden&&video.readyState>=2&&video.currentTime!==lastTime){
    lastTime=video.currentTime;const started=performance.now();
    try{const result=detector.detectForVideo(video,started);this.fps=1000/Math.max(100,performance.now()-started);onFrame(result.landmarks?.[0]??null,performance.now());errors=0;}
    catch(e){errors++;onStatus(`辨識重試 ${errors}/3：${e.message}`);if(errors>=3){this.stop();onError(e);return;}}
   }
   this.timer=setTimeout(tick,100);
  };
  this.timer=setTimeout(tick,0);return true;
 }catch(e){
  if(!current())return false;
  this.stop();onError(e);return false;
 }
 }
}
