import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MotionTracker} from '../motion.mjs';
function body({hip=.5,left=0,right=0,ankles=false}={}) {
 const p=Array.from({length:33},()=>({x:.5,y:.5,visibility:0}));
 for(const [i,x,y] of [[11,hip-.08,.22],[12,hip+.08,.22],[23,hip-.06,.5],[24,hip+.06,.5],[25,hip-.06,.73-left],[26,hip+.06,.73-right]])p[i]={x,y,visibility:.95};
 if(ankles)for(const i of [27,28])p[i]={x:hip,y:.95,visibility:.95};return p;
}
function calibrated(){const m=new MotionTracker();for(let t=0;t<=2200;t+=100)m.update(body(),t);assert.equal(m.calibrated,true);return m;}
test('calibrates and steps with ankles out of frame',()=>{const m=calibrated();m.update(body({left:.08}),2400);m.update(body(),2600);const s=m.update(body({right:.08}),2800);assert.equal(s.running,true);assert.equal(s.steps,2);});
test('static body and lateral leaning cannot start running',()=>{const m=calibrated();for(let t=2400;t<6000;t+=100)m.update(body({hip:t%400?.35:.65}),t);assert.equal(m.status(6000).running,false);});
test('same knee held up cannot produce repeated steps',()=>{const m=calibrated();for(let t=2400;t<5000;t+=100)m.update(body({left:.1}),t);assert.equal(m.status(5000).running,false);assert.equal(m.steps,1);});
test('tracking loss and stale frames stop progression',()=>{const m=calibrated();m.update(body({left:.08}),2400);m.update(body({right:.08}),2800);assert.equal(m.status(2800).running,true);assert.equal(m.status(3500).running,false);m.update(null,3600);assert.equal(m.status(3600).tracked,false);});
test('mirrored camera shifts player in same visible direction',()=>{const m=calibrated();for(let t=2400;t<=2900;t+=100)m.update(body({hip:.65}),t);assert.equal(m.lane,0);for(let t=3000;t<=3600;t+=100)m.update(body(),t);assert.equal(m.lane,1);for(let t=3700;t<=4200;t+=100)m.update(body({hip:.35}),t);assert.equal(m.lane,2);});
test('missing torso does not pass calibration',()=>{const m=new MotionTracker();const p=body();p[11].visibility=.1;for(let t=0;t<5000;t+=100)m.update(p,t);assert.equal(m.calibrated,false);});
test('new person after prolonged loss requires calibration',()=>{const m=calibrated();m.update(null,2500);m.update(body(),5000);assert.equal(m.calibrated,false);});
test('neutral knees between alternating lifts are required',()=>{const m=calibrated();m.update(body({left:.1}),2400);m.update(body({right:.1}),2800);assert.equal(m.status(2800).running,true);for(let t=3000;t<6000;t+=100)m.update(body(),t);assert.equal(m.status(6000).running,false);});

test('brief torso dropout preserves calibration but stops running',()=>{const m=calibrated();m.update(null,2500);m.update(body(),2700);assert.equal(m.calibrated,true);assert.equal(m.status(2700).running,false);});
