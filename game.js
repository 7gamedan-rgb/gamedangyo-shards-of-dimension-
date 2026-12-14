const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
ctx.imageSmoothingEnabled=false;
const bossImg=new Image(),breathGif=new Image();
const RAW='https://raw.githubusercontent.com/7gamedan-rgb/gamedangyo-shards-of-dimension-/main/assets/';
bossImg.src=RAW+'boss.png';breathGif.src='assets/breath.gif';
// All character frames are bundled in one local atlas.
const playerAtlas=new Image();
playerAtlas.src='assets/player_atlas.png';
const FRAME_W=112, FRAME_H=132;
const ANIM_ROW={idle:0,walk:1,run:2,jump:3,attack:4};
const ANIM_COUNT={idle:7,walk:8,run:8,jump:8,attack:8};
function drawPlayerAnimation(x,y,w,h,alpha,flip,sx=1,sy=1){
 let state=p.anim || 'idle', frameIndex=0;
 if(state==='idle') frameIndex=Math.floor(time*7)%7;
 else if(state==='walk') frameIndex=Math.floor(p.step*1.15)%8;
 else if(state==='run') frameIndex=Math.floor(p.step*1.55)%8;
 else if(state==='jump') frameIndex=Math.min(7,Math.floor(p.jumpElapsed*9));
 else if(state==='attack') frameIndex=Math.min(7,Math.floor((0.34-p.animT)/0.0425));
 else if(state==='land'){state='jump';frameIndex=7;}
 else if(state==='crouch'){state='idle';frameIndex=2;}
 else if(state==='hurt'){state='attack';frameIndex=0;}
 const row=ANIM_ROW[state] ?? 0;
 const maxFrame=ANIM_COUNT[state] || 6;
 frameIndex=Math.max(0,Math.min(maxFrame-1,frameIndex));
 ctx.save();
 ctx.globalAlpha=alpha;
 ctx.translate(x+w/2,y);
 ctx.scale(flip?-1:1,1);
 if(playerAtlas.complete && playerAtlas.naturalWidth){
   ctx.imageSmoothingEnabled=false;
   ctx.drawImage(playerAtlas,frameIndex*FRAME_W,row*FRAME_H,FRAME_W,FRAME_H,-w/2,-h,w,h);
 } else {
   ctx.fillStyle='#d8d1e8';
   ctx.fillRect(-w*.18,-h*.75,w*.36,h*.7);
 }
 ctx.restore();
}

const $=id=>document.getElementById(id),W=960,H=540,keys={};
let running=false,last=0,time=0,particles=[],floating=[],shake=0,p,b,notice='';
const clamp=(v,a,c)=>Math.max(a,Math.min(c,v));
function reset(){
 p={x:205,z:0,vz:0,jumpElapsed:0,hp:100,max:100,crouch:false,slash:0,slashCd:0,inv:0,anim:'idle',animT:0,face:1,step:0};
 b={x:720,hp:500,max:500,attack:'idle',timer:2.2,breath:0,flash:0,anim:'idle',animT:0};
 particles=[];floating=[];time=0;shake=0;notice='A/D 이동 · Space 또는 W 점프 · 클릭/터치 공격';
 updateHud();$('result').classList.add('hidden');$('overlay').classList.add('hidden');
 running=true;last=performance.now();requestAnimationFrame(loop);
}
$('start').onclick=reset;
function updateHud(){
 $('php').textContent=`${Math.ceil(p.hp)} / 100`;$('bhp').textContent=`${Math.ceil(b.hp)} / 500`;
 $('pbar').style.width=clamp(p.hp,0,100)+'%';$('bbar').style.width=clamp(b.hp/5,0,100)+'%';$('notice').textContent=notice;
}
addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();
 keys[k]=true;
 if(e.code==='Space'||e.code==='ArrowLeft'||e.code==='ArrowRight'||e.code==='ArrowUp'||e.code==='ArrowDown')e.preventDefault();
 // Space and W are independent jump inputs. Either key alone starts the jump.
 if((e.code==='Space'||e.code==='KeyW'||e.code==='ArrowUp')&&!e.repeat&&running)jump();
});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;});
function jump(){
 if(!running||!p||p.z>0.5||p.vz>0)return false;
 p.vz=570;p.jumpElapsed=0;p.anim='jump';p.animT=0;
 return true;
}
function attack(){
 if(!running||p.slashCd>0)return;p.slash=.34;p.slashCd=.46;p.anim='attack';p.animT=.34;
 if(Math.abs((p.x+45)-b.x)<185&&p.z<34){
  const crit=Math.random()<.28,dmg=crit?18:9;b.hp=Math.max(0,b.hp-dmg);b.flash=.16;
  floating.push({x:b.x,y:250,text:crit?'CRITICAL! -18':'-'+dmg,color:crit?'#ffe08b':'#fff',life:.8});
  for(let i=0;i<12;i++)particles.push({x:b.x-25,y:300,vx:(Math.random()-.5)*240,vy:(Math.random()-.5)*200,life:.4,color:'#e4d5ff'});
  updateHud();
 }
}
canvas.addEventListener('pointerdown',e=>{if(e.button===0||e.pointerType==='touch')attack()});
document.querySelectorAll('[data-key]').forEach(el=>{
 const k=el.dataset.key;
 el.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true;if(k==='w')jump();if(k==='attack')attack()});
 ['pointerup','pointercancel','pointerleave'].forEach(ev=>el.addEventListener(ev,()=>keys[k]=false));
});
function hurtPlayer(dmg,label=''){
 if(p.inv>0||!running)return;p.hp=Math.max(0,p.hp-dmg);p.inv=.55;p.anim='hurt';p.animT=.55;shake=8;
 floating.push({x:p.x+25,y:275,text:`-${Math.ceil(dmg)} ${label}`,color:'#ff9eae',life:.8});
 updateHud();if(p.hp<=0)finish(false);
}
function bossAI(dt){
 b.timer-=dt;
 if(b.attack==='breath'){
  b.breath-=dt;
  // Continuous beam damage: exactly 30 HP per second while the player is in its path.
  if(p.x>300&&p.z<28&&!p.crouch){p.hp=Math.max(0,p.hp-30*dt);if(p.anim!=='hurt'){p.anim='hurt';p.animT=.16;}if(p.hp<=0)finish(false);updateHud();}
  if(b.breath<=0){b.attack='idle';b.anim='idle';b.timer=1.25;notice='브레스 종료! 접근할 기회다.'}
 }else if(b.attack==='punch'&&b.timer<=0){
  if(Math.abs(p.x-b.x)<185&&p.z<35)hurtPlayer(12,'주먹');
  b.attack='idle';b.anim='idle';b.timer=1.1;notice='보스의 주먹 공격이 끝났다!';
 }else if(b.attack==='slam'&&b.timer<=0){
  if(Math.abs(p.x-b.x)<235&&p.z<95)hurtPlayer(18,'내려찍기');
  b.attack='idle';b.anim='idle';b.timer=1.5;notice='충격파가 지나갔다.';
 }else if(b.attack==='idle'&&b.timer<=0){
  const r=Math.random();
  if(r<.34){b.attack='breath';b.anim='breath';b.breath=5;b.timer=5;notice='위험! 브레스 공격! 점프하거나 숙여서 피하자!'}
  else if(r<.68){b.attack='punch';b.anim='punch';b.timer=.72;notice='보스가 주먹 공격을 준비한다!'}
  else{b.attack='slam';b.anim='slam';b.timer=1.25;notice='위험! 보스가 공중으로 뛰어오른다!'}
 }
}
function update(dt){
 time+=dt;
 const moving=!!(keys.a||keys.arrowleft||keys.d||keys.arrowright),sprinting=!!keys.shift;
 const moveSpeed=sprinting?270:155;
 if(keys.a||keys.arrowleft){p.x-=moveSpeed*dt;p.face=-1}
 if(keys.d||keys.arrowright){p.x+=moveSpeed*dt;p.face=1}
 p.x=clamp(p.x,35,540);p.crouch=!!keys.s;
 if(p.z>0||p.vz>0){p.jumpElapsed+=dt;p.z+=p.vz*dt;p.vz-=1450*dt;if(p.z<=0){p.z=0;p.vz=0;if(p.anim==='jump'){p.anim='land';p.animT=.2;}}}
 if(p.slash>0)p.slash-=dt;if(p.slashCd>0)p.slashCd-=dt;if(p.inv>0)p.inv-=dt;
 if(p.animT>0)p.animT-=dt;
 if(p.anim==='hurt'&&p.animT<=0)p.anim='idle';
 else if(p.anim==='attack'&&p.animT<=0)p.anim='idle';
 else if(p.anim==='land'&&p.animT<=0)p.anim='idle';
 else if(!['hurt','attack','jump','land'].includes(p.anim))p.anim=p.crouch?'crouch':moving?(sprinting?'run':'walk'):'idle';
 if(moving&&(p.anim==='run'||p.anim==='walk'))p.step+=dt*(p.anim==='run'?13:9);
 b.animT+=dt*4;if(b.flash>0)b.flash-=dt;
 bossAI(dt);
 particles.forEach(q=>{q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt});particles=particles.filter(q=>q.life>0);
 floating.forEach(q=>{q.y-=35*dt;q.life-=dt});floating=floating.filter(q=>q.life>0);
 if(shake>0)shake*=.82;if(b.hp<=0)finish(true);
}
function drawBackground(){
 let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#82799e');g.addColorStop(.55,'#5d557d');g.addColorStop(1,'#302b49');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.fillStyle='#48415f';for(let x=20;x<W;x+=150)ctx.fillRect(x,0,35,420);
 [165,245,345,445].forEach((y,i)=>{ctx.fillStyle='#302b49';ctx.fillRect(0,y,W,18);ctx.fillStyle=i%2?'#37314f':'#423b5c';ctx.fillRect(0,y+18,W,48)});
 ctx.fillStyle='#252138';ctx.fillRect(0,470,W,70);ctx.fillStyle='#b6a9d0';ctx.fillRect(0,470,W,7);
 ctx.fillStyle='#6c6289';for(let x=0;x<W;x+=240){ctx.fillRect(x+8,480,210,50);ctx.fillStyle='#9386ae';ctx.fillRect(x+12,483,200,4);ctx.fillStyle='#6c6289'}
}
function drawSprite(img,x,baseY,w,h,alpha=1,flip=false,sx=1,sy=1){
 ctx.save();ctx.globalAlpha=alpha;
 if(img.complete&&img.naturalWidth){ctx.translate(x+w/2,baseY);ctx.scale((flip?-1:1)*sx,sy);ctx.drawImage(img,-w/2,-h,w,h);}
 else {ctx.fillStyle='#ddd4f4';ctx.translate(x+w/2,baseY);ctx.scale(flip?-1:1,1);ctx.fillRect(-w*.25,-h*.8,w*.5,h*.8);ctx.fillStyle='#242033';ctx.fillRect(-w*.2,-h*.72,w*.4,h*.15);ctx.fillStyle='#ffb36d';ctx.fillRect(w*.12,-h*.72,7,5);}
 ctx.restore();
}
function draw(){
 ctx.save();if(shake>1)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);drawBackground();
 const bob=p.anim==='run'?Math.abs(Math.sin(p.step))*3:p.anim==='walk'?Math.abs(Math.sin(p.step))*1.5:p.anim==='idle'?Math.sin(time*3)*1.5:0;
 const crouch=p.anim==='crouch',px=p.x-60,py=468-p.z+bob,pw=crouch?132:150,ph=crouch?125:178;
 let sx=p.anim==='attack'?1.12:p.anim==='hurt'?.92:p.anim==='land'?1.1:1;
 let sy=p.anim==='jump'?1.08:p.anim==='land'?.88:1;
 const pa=p.inv>0&&Math.floor(time*18)%2===0?.45:1;
 drawPlayerAnimation(px,py,pw,ph,pa,p.face<0,sx,sy);
 const lift=b.attack==='slam'?Math.max(0,Math.sin((1.25-b.timer)*Math.PI/1.25)*115):0;
 const bbob=b.attack==='idle'?Math.sin(time*2.2)*4:Math.sin(b.animT*2)*2;
 drawSprite(bossImg,b.x-85,468-lift+bbob,210,250,b.flash>0?.55:1,true,b.attack==='punch'?1.12:1,b.attack==='slam'?.94:1);
 if(b.attack==='breath'){
  if(breathGif.complete&&breathGif.naturalWidth)drawSprite(breathGif,b.x-82,455,190,170,.92,true,1+Math.sin(time*8)*.025,1);
  const pulse=Math.sin(time*18)*9;ctx.save();ctx.globalAlpha=.78;
  let grad=ctx.createLinearGradient(b.x-80,0,p.x+70,0);grad.addColorStop(0,'#ffb66d');grad.addColorStop(.4,'#ff718c');grad.addColorStop(1,'#e7baff');
  ctx.fillStyle=grad;ctx.shadowColor='#ff9c9c';ctx.shadowBlur=25;ctx.beginPath();ctx.moveTo(b.x-85,295);ctx.lineTo(p.x+55,275-pulse);ctx.lineTo(p.x+55,355+pulse);ctx.closePath();ctx.fill();ctx.restore();
  ctx.fillStyle='#ffe0b1';ctx.font='bold 16px sans-serif';ctx.fillText('BREATH · DPS 30',b.x-115,165);
 }
 if(p.slash>0){ctx.save();ctx.strokeStyle='#e4d5ff';ctx.lineWidth=13;ctx.shadowColor='#b69aff';ctx.shadowBlur=18;ctx.beginPath();ctx.arc(p.x+110,py-100,82,-1.05,.9);ctx.stroke();ctx.restore();}
 if(b.attack==='punch'){ctx.fillStyle='#ffadbb';ctx.font='bold 18px sans-serif';ctx.fillText('PUNCH!',b.x-70,185);ctx.strokeStyle='#ffb0c2';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(b.x-90,315);ctx.lineTo(b.x-175,335);ctx.stroke();}
 if(b.attack==='slam'){ctx.fillStyle='#ffd39b';ctx.font='bold 18px sans-serif';ctx.fillText('AERIAL SLAM!',b.x-105,155);ctx.strokeStyle='#ffc1a2';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(b.x-10,470,110+(1.25-b.timer)*60,12,0,0,Math.PI*2);ctx.stroke();}
 particles.forEach(q=>{ctx.globalAlpha=Math.max(0,q.life/.4);ctx.fillStyle=q.color;ctx.fillRect(q.x,q.y,5,5)});
 ctx.globalAlpha=1;floating.forEach(q=>{ctx.globalAlpha=Math.min(1,q.life*2);ctx.fillStyle=q.color;ctx.font='bold 17px sans-serif';ctx.textAlign='center';ctx.fillText(q.text,q.x,q.y)});
 ctx.globalAlpha=1;ctx.textAlign='left';ctx.restore();
}
function finish(win){if(!running)return;running=false;const el=$('result');el.classList.remove('hidden');el.innerHTML=`<div>${win?'VICTORY!':'DEFEAT'}</div><div style="font-size:14px;font-weight:500;color:#d2c5eb">${win?'보스를 쓰러뜨렸다!':'다시 도전해 보자.'}</div><button id="retry">다시 하기</button>`;$('retry').onclick=reset;}
function loop(now){if(!running)return;const dt=Math.min(.033,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(loop);}
drawBackground();draw();
