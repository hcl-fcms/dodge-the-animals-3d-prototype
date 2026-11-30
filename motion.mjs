export class MotionTracker {
 constructor(options={}) {this.options={calibrationMs:1600,minSamples:12,freshMs:650,runMs:1400,minStepMs:180,maxStepMs:1800,lift:.11,lane:.42,...options};this.reset();}
 reset(){this.calibrated=false;this.samples=[];this.base=null;this.filtered=null;this.lastPose=-Infinity;this.lastValid=-Infinity;this.lastStep=-Infinity;this.lastLift=-Infinity;this.previous='';this.steps=0;this.lane=1;this.knees=false;this.latches={left:false,right:false};this.progress=0;this.reason='請站入鏡頭，露出肩、髖及膝';}
 clearSteps(){this.lastStep=-Infinity;this.lastLift=-Infinity;this.previous='';this.steps=0;this.latches={left:false,right:false};}
 status(now){const tracked=now-this.lastPose<=this.options.freshMs;return {tracked,calibrated:this.calibrated,progress:this.progress,lane:this.lane,steps:this.steps,running:this.calibrated&&tracked&&this.knees&&now-this.lastStep<this.options.runMs,reason:this.reason,knees:this.knees};}
 update(p,now){
 const good=i=>p?.[i]&&Number.isFinite(p[i].x)&&Number.isFinite(p[i].y)&&(p[i].visibility??0)>=.45&&p[i].x>=0&&p[i].x<=1&&p[i].y>=0&&p[i].y<=1;
 if(![11,12,23,24].every(good)){this.samples=[];this.progress=0;this.clearSteps();this.knees=false;this.lastPose=-Infinity;this.reason='請露出肩膀及髖部';return this.status(now);}
 if(this.calibrated&&now-this.lastValid>2200){this.reset();}
 const hip=(p[23].x+p[24].x)/2,hy=(p[23].y+p[24].y)/2,sy=(p[11].y+p[12].y)/2;
 const scale=Math.hypot((p[11].x+p[12].x)/2-hip,sy-hy);
 if(scale<.065){this.clearSteps();this.lastPose=-Infinity;this.reason='請稍為靠近鏡頭';return this.status(now);}
 this.lastPose=now;this.lastValid=now;this.knees=[25,26].every(good);
 if(!this.knees){this.clearSteps();this.samples=[];this.progress=0;this.reason='再退後少許，讓兩邊膝蓋入鏡';return this.status(now);}
 const left=(p[23].y-p[25].y)/scale,right=(p[24].y-p[26].y)/scale;
 if(!this.calibrated){
  const s={hip,scale,left,right,now};this.samples.push(s);
  if(this.samples.length>100)this.samples.shift();
  const hips=this.samples.map(v=>v.hip),ls=this.samples.map(v=>v.left),rs=this.samples.map(v=>v.right);
  if(Math.max(...hips)-Math.min(...hips)>scale*.18||Math.max(...ls)-Math.min(...ls)>.18||Math.max(...rs)-Math.min(...rs)>.18)this.samples=[s];
  this.progress=Math.min(1,(now-this.samples[0].now)/this.options.calibrationMs);
  this.reason='站在中間，放鬆企定校準';
  if(this.progress>=1&&this.samples.length>=this.options.minSamples){const mean=k=>this.samples.reduce((a,v)=>a+v[k],0)/this.samples.length;this.base={hip:mean('hip'),scale:mean('scale'),left:mean('left'),right:mean('right')};this.filtered=hip;this.calibrated=true;this.clearSteps();}
  return this.status(now);
 }
 this.filtered+=(hip-this.filtered)*.4;
 const shift=(this.base.hip-this.filtered)/this.base.scale,threshold=this.options.lane;
 this.lane=shift < -threshold?0:shift>threshold?2:Math.abs(shift)<threshold*.62?1:this.lane;
 const lifts={left:left-this.base.left,right:right-this.base.right};
 for(const side of ['left','right']){
  if(lifts[side]<this.options.lift*.45)this.latches[side]=false;
  if(lifts[side]<this.options.lift||this.latches[side])continue;
  this.latches[side]=true;const gap=now-this.lastLift;
  if(gap<this.options.minStepMs||side===this.previous)continue;
  this.steps=gap<=this.options.maxStepMs?this.steps+1:1;this.previous=side;this.lastLift=now;
  if(this.steps>=2)this.lastStep=now;
 }
 this.reason=now-this.lastStep<this.options.runMs?'已偵測踏步':'左右交替提膝／原地踏步';
 return this.status(now);
 }
}
