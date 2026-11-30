const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:5196/');
 await page.evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('denied','NotAllowedError');};});
 await page.click('#cameraStart');await page.waitForFunction(()=>window.__dodge?.s.state==='paused');assert.match(await page.locator('#status').textContent(),/相機權限/);
 await page.evaluate(async()=>{const i=new Image();i.src='./artifacts/pose-fixture.jpg';await i.decode();const c=document.createElement('canvas');c.width=640;c.height=480;const ctx=c.getContext('2d');setInterval(()=>ctx.drawImage(i,0,0,640,480),50);navigator.mediaDevices.getUserMedia=async()=>c.captureStream(20);});
 await page.click('#resume');await page.waitForFunction(()=>window.__dodge.s.state==='playing'&&window.__dodge.s.motion.calibrated,{},{timeout:45000});assert.equal(await page.locator('#hud').isVisible(),true);assert.equal(await page.evaluate(()=>window.__dodge.s.activeObjs),7);console.log('PASS first camera permission failure → Resume initializes round');
 await page.click('#backSetup');await page.evaluate(()=>{navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>window.finishPermission=resolve);});await page.click('#cameraStart');await page.waitForFunction(()=>!!window.finishPermission);await page.click('#stop');await page.evaluate(()=>{window.stoppedTracks=0;window.finishPermission({getTracks:()=>[{stop(){window.stoppedTracks++;}}]});});await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>window.__dodge.s.state),'paused');assert.equal(await page.evaluate(()=>document.querySelector('#camera').srcObject),null);assert.ok(await page.evaluate(()=>window.stoppedTracks)>0);console.log('PASS STOP while camera permission pending prevents late activation');
 assert.deepEqual(errors,[]);await browser.close();
})().catch(e=>{console.error(e);process.exitCode=1;});
