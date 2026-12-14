'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
ctx.imageSmoothingEnabled=false;
const W=960,H=540,GROUND=462,keys=Object.create(null),$=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ASSET_ROOT='https://raw.githubusercontent.com/7gamedan-rgb/gamedangyo-shards-of-dimension-/main/assets/';
const bossImg=new Image(),breathGif=new Image();bossImg.src=ASSET_ROOT+'boss.png';breathGif.src=ASSET_ROOT+'breath.gif';
const anim={};
for(const [state,count] of Object.entries({idle:7,walk:8,run:8,jump:8,attack:8})){
 anim[state]=Array.from({length:count},(_,i)=>{const im=new Image();im.src=`assets/sprites/${state}_${i}.png`;return im;});
}
let running=false,last=0,clock=0,shake=0,particles=[],texts=[],p,b,attackFX=[];
function reset(){
 p={x:170,y:0,vy:0,vx:0,hp:100,max:100,face:1,state:'idle',frame:0,frameT:0,attackT:0,attackCD:0,inv:0,grounded:true,crouch:false,landT:0,step:0,airT:0,coyote:.12,jumpBuffer:0};
 b={x:755,hp:500,max:500,state:'idle',timer:2.1,breathT:0,flash:0,phase:0};
 particles=[];texts=[];attackFX=[];clock=0;shake=0;
 $('overlay').classList.add('hidden');$('result').classList.add('hidden');
 running=true;last=performance.now();hud();requestAnimationFrame(loop);
}
$('start').addEventListener('click',reset);
function hud(){$('php').textContent=`${Math.ceil(p.hp)} / 100`;$('bhp').textContent=`${Math.ceil(b.hp)} / 500`;$('pbar').style.width=clamp(p.hp,0,100)+'%';$('bbar').style.width=clamp(b.hp/5,0,100)+'%';}
function jump(){
 if(!running||!p.grounded||p.crouch||p.attackT>0)return;
 p.grounded=false;p.vy=565;p.state='jump';p.frame=0;p.frameT=0;p.landT=0;p.airT=0;p.coyote=0;p.jumpBuffer=0;
}
function slash(){
 if(!running||p.attackCD>0)return;
 p.attackT=.48;p.attackCD=.54;p.state='attack';p.frame=0;p.frameT=0;
 const hitX=p.x+p.face*92;
 if(Math.abs(hitX-b.x)<142&&Math.abs(p.y)<48){
  const damage=18;b.hp=Math.max(0,b.hp-damage);b.flash=.2;
  texts.push({x:b.x,y:245,text:'-'+damage,color:'#fff1bd',life:.75});
  for(let i=0;i<14;i++)particles.push({x:b.x-25,y:GROUND-100,vx:(Math.random()-.5)*280,vy:(Math.random()-.5)*240,life:.45,color:'#e6d7ff'});
  shake=6;hud();
 }
}
addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();
 const jumpKey=(k==='w'||k===' '||k==='arrowup'||e.code==='Space');
 if(jumpKey||['arrowleft','arrowright','arrowdown'].includes(k))e.preventDefault();
 if(!keys[k]) keys[k]=true;
 // W와 Space는 서로 독립된 점프 입력이다. 둘 중 하나만 눌러도 즉시 점프한다.
 if(jumpKey && running){p.jumpBuffer=.18;jump();}
 if(!e.repeat&&(k==='j'||k==='k'))slash();
});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;if(e.code==='Space')keys[' ']=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
canvas.addEventListener('pointerdown',e=>{if(e.button===0||e.pointerType==='touch')slash();});
document.querySelectorAll('[data-key]').forEach(el=>{
 const k=el.dataset.key;
 el.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true;if(k==='w'&&running){p.jumpBuffer=.18;jump();}if(k==='attack')slash();});
 ['pointerup','pointercancel','pointerleave'].forEach(ev=>el.addEventListener(ev,()=>keys[k]=false));
});
function hurt(amount,label){if(p.inv>0||!running)return;p.hp=Math.max(0,p.hp-amount);p.inv=.62;p.state='hurt';p.attackT=0;shake=8;texts.push({x:p.x,y:GROUND-145,text:`-${Math.ceil(amount)} ${label}`,color:'#ff9eae',life:.8});hud();if(p.hp<=0)finish(false);}
function bossUpdate(dt){
 b.timer-=dt;b.phase+=dt;
 if(b.state==='breath'){
  b.breathT-=dt;
  if(p.x>300&&p.x<b.x-20&&p.y>-34&&!p.crouch){
   p.hp=Math.max(0,p.hp-30*dt);
   if(Math.random()<.16)particles.push({x:p.x+10,y:GROUND-p.y-75,vx:-35+Math.random()*70,vy:-60+Math.random()*80,life:.25,color:'#ff91b4'});
   hud();if(p.hp<=0)finish(false);
  }
  if(b.breathT<=0){b.state='idle';b.timer=1.35;$('notice').textContent='브레스 종료! 공격할 기회다.';}
 }else if(b.state==='punch'&&b.timer<=0){
  if(Math.abs(p.x-b.x)<175&&p.y<35)hurt(13,'주먹');
  b.state='idle';b.timer=1.05;
 }else if(b.state==='slam'&&b.timer<=0){
  if(Math.abs(p.x-b.x)<220&&p.y<100)hurt(18,'충격파');
  b.state='idle';b.timer=1.45;
 }else if(b.state==='idle'&&b.timer<=0){
  const r=Math.random();
  if(r<.38){b.state='breath';b.breathT=4.6;b.timer=4.6;$('notice').textContent='브레스! W/Space로 뛰어넘거나 S로 숙여 피하세요.';}
  else if(r<.7){b.state='punch';b.timer=.68;$('notice').textContent='보스가 주먹을 준비한다!';}
  else{b.state='slam';b.timer=1.18;$('notice').textContent='공중 내려찍기! 거리를 벌리세요.';}
 }
}
function update(dt){
 clock+=dt;
 const left=keys.a||keys.arrowleft,right=keys.d||keys.arrowright,move=(right?1:0)-(left?1:0);
 p.crouch=!!keys.s&&p.grounded&&p.attackT<=0;
 const maxSpeed=(keys.shift?280:178)*(p.crouch?.35:1);
 if(move&&p.attackT<=0){p.face=move;p.vx+=move*1250*dt;p.vx=clamp(p.vx,-maxSpeed,maxSpeed);}
 else p.vx*=Math.pow(.0008,dt);
 p.x=clamp(p.x+p.vx*dt,42,610);
 if(p.grounded)p.coyote=.11;else p.coyote=Math.max(0,p.coyote-dt);
 if(p.jumpBuffer>0)p.jumpBuffer-=dt;
 if(p.jumpBuffer>0&&p.coyote>0&&!p.crouch&&p.attackT<=0)jump();
 if(!p.grounded){p.airT+=dt;p.vy-=1480*dt;p.y+=p.vy*dt;if((!keys.w&&!keys[' ']&&!keys.arrowup)&&p.vy>120)p.vy-=1750*dt;if(p.y<=0){p.y=0;p.vy=0;p.grounded=true;p.landT=.16;p.state='land';p.airT=0;}}
 if(p.attackT>0)p.attackT-=dt;if(p.attackCD>0)p.attackCD-=dt;if(p.inv>0)p.inv-=dt;
 if(p.landT>0)p.landT-=dt;
 if(p.state==='attack'&&p.attackT<=0)p.state='idle';
 else if(p.state==='hurt'&&p.inv<=0)p.state='idle';
 else if(p.grounded&&p.state==='land'&&p.landT<=0)p.state='idle';
 else if(p.grounded&&p.state!=='attack'&&p.state!=='hurt'&&p.state!=='land')p.state=p.crouch?'crouch':Math.abs(p.vx)>15?(keys.shift?'run':'walk'):'idle';
 const animState=p.state==='crouch'?'idle':p.state==='hurt'?'attack':p.state;
 const fps={idle:7,walk:10,run:15,jump:10,attack:16}[animState]||7;
 p.frameT+=dt*fps;if(p.frameT>=1){p.frameT=0;p.frame=(p.frame+1)%((anim[animState]||anim.idle).length);}
 bossUpdate(dt);
 if(b.flash>0)b.flash-=dt;
 particles.forEach(q=>{q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=220*dt;q.life-=dt;});particles=particles.filter(q=>q.life>0);
 texts.forEach(q=>{q.y-=34*dt;q.life-=dt;});texts=texts.filter(q=>q.life>0);
 if(shake>0)shake*=Math.pow(.02,dt);
 if(b.hp<=0)finish(true);
}
function background(){
 let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#82799e');g.addColorStop(.62,'#4b4569');g.addColorStop(1,'#201d32');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 for(let x=0;x<W;x+=160){ctx.fillStyle='#514a6d';ctx.fillRect(x+20,45,36,350);ctx.fillStyle='#625a80';ctx.fillRect(x+24,45,5,350);}
 for(let y=170;y<430;y+=100){ctx.fillStyle='#37314f';ctx.fillRect(0,y,W,18);ctx.fillStyle='#48405f';ctx.fillRect(0,y+18,W,42);}
 ctx.fillStyle='#242036';ctx.fillRect(0,GROUND,W,H-GROUND);ctx.fillStyle='#b6a9d0';ctx.fillRect(0,GROUND,W,6);
 for(let x=0;x<W;x+=220){ctx.fillStyle='#403956';ctx.fillRect(x+8,GROUND+15,205,55);ctx.fillStyle='#74678d';ctx.fillRect(x+15,GROUND+18,190,4);}
}
function drawPlayer(){
 let st=p.state;
 let arr=st==='land'?anim.jump:st==='hurt'?anim.attack:st==='crouch'?anim.jump:(anim[st]||anim.idle);
 let idx=st==='idle'?Math.floor(clock*7)%arr.length:
   st==='attack'?Math.min(7,Math.floor((.48-p.attackT)/.06)):
   st==='jump'?(p.vy>=0?Math.min(3,Math.floor(p.airT*10)):4+Math.min(3,Math.floor(Math.max(0,p.airT-.3)*10))):
   st==='land'?7:st==='hurt'?0:st==='crouch'?0:Math.min(arr.length-1,p.frame);
 let im=arr[idx]||arr[0],base=GROUND-p.y;
 const scale=.88, bob=st==='idle'?Math.sin(clock*4)*2:st==='walk'?Math.abs(Math.sin(clock*12))*2:st==='run'?Math.abs(Math.sin(clock*16))*4:0;
 const w=im.naturalWidth||100,h=im.naturalHeight||120;
 ctx.save();ctx.translate(p.x,base+bob);ctx.scale(p.face,1);
 if(p.inv>0&&Math.floor(clock*22)%2===0)ctx.globalAlpha=.42;
 if(im.complete&&im.naturalWidth){
  const dw=Math.max(70,w*scale),dh=Math.max(90,h*scale);
  if(p.crouch)ctx.drawImage(im,-dw*.55,-dh*.72,dw,dh*.8);
  else ctx.drawImage(im,-dw*.5,-dh,dw,dh);
 }else{ctx.fillStyle='#242033';ctx.fillRect(-18,-95,36,90);}
 if(st==='attack'&&p.attackT>.08){ctx.globalAlpha=.35;ctx.fillStyle='#e8d8ff';ctx.fillRect(30,-4,2,2);}
 ctx.restore();
}
function drawBoss(){
 const x=b.x,y=GROUND;
 const bob=b.state==='idle'?Math.sin(clock*2.3)*4:0;
 const lift=b.state==='slam'?Math.max(0,Math.sin((1.18-b.timer)*Math.PI/1.18)*115):0;
 ctx.save();ctx.translate(x,y+bob-lift);
 if(b.flash>0)ctx.globalAlpha=.5;
 if(bossImg.complete&&bossImg.naturalWidth){
  const sx=b.state==='punch'?1.12:1,sy=b.state==='slam'?.94:1;
  ctx.scale(-sx,sy);ctx.drawImage(bossImg,-105,-250,210,250);
 }else{
  ctx.fillStyle='#171521';ctx.fillRect(-38,-218,76,196);
  ctx.fillStyle='#e6e1ec';ctx.fillRect(-25,-245,50,48);ctx.fillStyle='#b8b1c8';ctx.fillRect(-33,-253,16,18);ctx.fillRect(17,-253,16,18);
  ctx.fillStyle='#292438';ctx.fillRect(-29,-199,58,93);ctx.fillRect(-48,-186,19,65);ctx.fillRect(29,-186,19,65);
  ctx.fillStyle='#ddd6e7';ctx.fillRect(-24,-112,18,17);ctx.fillRect(8,-112,18,17);
  ctx.fillStyle='#d85b83';ctx.fillRect(-17,-227,8,4);ctx.fillRect(9,-227,8,4);
 }
 ctx.restore();
 if(b.state==='punch'){ctx.strokeStyle='#ffadbb';ctx.lineWidth=15;ctx.beginPath();ctx.moveTo(x-25,GROUND-150);ctx.lineTo(x-125,GROUND-130);ctx.stroke();ctx.fillStyle='#ffb5c4';ctx.fillText('PUNCH!',x-75,GROUND-275);}
 if(b.state==='slam'){let t=1-b.timer/1.18;ctx.strokeStyle='#ffc1a2';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(x,GROUND,80+t*120,10,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#ffd39b';ctx.fillText('AERIAL SLAM!',x-60,GROUND-290);}
 if(b.state==='breath'){
  if(breathGif.complete&&breathGif.naturalWidth){ctx.save();ctx.globalAlpha=.92;ctx.translate(x-82,GROUND-5);ctx.scale(-1,1);ctx.drawImage(breathGif,-95,-170,190,170);ctx.restore();}
  let pulse=Math.sin(clock*17)*12,grad=ctx.createLinearGradient(x-35,0,p.x+25,0);grad.addColorStop(0,'#ffb66d');grad.addColorStop(.45,'#ff718c');grad.addColorStop(1,'#e7baff');
  ctx.save();ctx.globalAlpha=.78;ctx.fillStyle=grad;ctx.shadowColor='#ff9cba';ctx.shadowBlur=24;ctx.beginPath();ctx.moveTo(x-40,GROUND-185);ctx.lineTo(p.x+28,GROUND-160-pulse);ctx.lineTo(p.x+28,GROUND-82+pulse);ctx.closePath();ctx.fill();ctx.restore();
  ctx.fillStyle='#ffe0b1';ctx.font='bold 16px sans-serif';ctx.fillText('BREATH · DPS 30',x-100,GROUND-300);
 }
}
function draw(){
 ctx.save();if(shake>1)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
 background();drawBoss();drawPlayer();
 particles.forEach(q=>{ctx.globalAlpha=Math.max(0,q.life/.45);ctx.fillStyle=q.color;ctx.fillRect(q.x,q.y,5,5);});
 ctx.globalAlpha=1;texts.forEach(q=>{ctx.globalAlpha=Math.min(1,q.life*2);ctx.fillStyle=q.color;ctx.font='bold 17px sans-serif';ctx.textAlign='center';ctx.fillText(q.text,q.x,q.y);});
 ctx.globalAlpha=1;ctx.textAlign='left';ctx.restore();
}
function finish(win){if(!running)return;running=false;const el=$('result');el.classList.remove('hidden');el.innerHTML=`<div>${win?'VICTORY!':'DEFEAT'}</div><div style="font-size:14px;font-weight:500;color:#d2c5eb">${win?'보스를 쓰러뜨렸다!':'다시 도전해 보자.'}</div><button id="retry">다시 하기</button>`;$('retry').onclick=reset;}
function loop(now){if(!running)return;const dt=Math.min(.033,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(loop);}
background();draw();
