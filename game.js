'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
ctx.imageSmoothingEnabled=false;
let W=960,H=540,GROUND=462,SCALE=1;const WORLD_W=2760,keys=Object.create(null),$=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ASSET_ROOT='https://raw.githubusercontent.com/7gamedan-rgb/gamedangyo-shards-of-dimension-/main/assets/';
const bossImg=new Image(),breathGif=new Image();bossImg.src=ASSET_ROOT+'boss.png';breathGif.src=ASSET_ROOT+'breath.gif';
const anim={};
for(const [state,count] of Object.entries({idle:7,walk:8,run:8,jump:8,attack:8})) anim[state]=Array.from({length:count},(_,i)=>{const im=new Image();im.src=`assets/sprites/${state}_${i}.png`;return im;});
// 월드 좌표 기준 발판. elevation은 지면에서 위로 올라간 높이(px).
const platforms=[
 {x:270,w:210,elevation:92},{x:585,w:210,elevation:166},
 {x:900,w:220,elevation:88},{x:1225,w:220,elevation:164},
 {x:1550,w:220,elevation:92},{x:1875,w:220,elevation:168},
 {x:2200,w:210,elevation:96}
];
let running=false,last=0,clock=0,shake=0,particles=[],texts=[],p,b,attackFX=[],cameraX=0;
function resizeGame(){
 const rect=canvas.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
 const cw=Math.max(320,Math.round(rect.width*dpr)),ch=Math.max(220,Math.round(rect.height*dpr));
 if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
 SCALE=Math.min(cw/960,ch/540);W=cw/SCALE;H=ch/SCALE;GROUND=H-78;
 ctx.setTransform(SCALE,0,0,SCALE,0,0);ctx.imageSmoothingEnabled=false;
}
window.addEventListener('resize',resizeGame);
if('ResizeObserver' in window)new ResizeObserver(resizeGame).observe(canvas);
function reset(){
 p={x:105,y:0,vy:0,vx:0,hp:100,max:100,face:1,state:'idle',frame:0,frameT:0,attackT:0,attackCD:0,inv:0,grounded:true,crouch:false,landT:0,airT:0,coyote:.12,jumpBuffer:0,platform:-1};
 b={x:2540,hp:500,max:500,state:'idle',timer:2.1,breathT:0,flash:0,phase:0};
 particles=[];texts=[];attackFX=[];clock=0;shake=0;cameraX=0;
 $('overlay').classList.add('hidden');$('result').classList.add('hidden');running=true;last=performance.now();hud();requestAnimationFrame(loop);
}
$('start').addEventListener('click',reset);
function hud(){$('php').textContent=`${Math.ceil(p.hp)} / 100`;$('bhp').textContent=`${Math.ceil(b.hp)} / 500`;$('pbar').style.width=clamp(p.hp,0,100)+'%';$('bbar').style.width=clamp(b.hp/5,0,100)+'%';}
function jump(){if(!running||!p.grounded||p.crouch||p.attackT>0)return;p.grounded=false;p.vy=650;p.state='jump';p.frame=0;p.frameT=0;p.landT=0;p.airT=0;p.coyote=0;p.jumpBuffer=0;p.platform=-1;}
function slash(){if(!running||p.attackCD>0)return;p.attackT=.48;p.attackCD=.54;p.state='attack';p.frame=0;p.frameT=0;const hitX=p.x+p.face*92;if(Math.abs(hitX-b.x)<150&&Math.abs(p.y)<55){const damage=18;b.hp=Math.max(0,b.hp-damage);b.flash=.2;texts.push({x:b.x,y:GROUND-245,text:'-'+damage,color:'#fff1bd',life:.75});for(let i=0;i<14;i++)particles.push({x:b.x-25,y:GROUND-90,vx:(Math.random()-.5)*280,vy:(Math.random()-.5)*240,life:.45,color:'#e6d7ff'});shake=6;hud();}}
addEventListener('keydown',e=>{const k=e.key.toLowerCase(),jumpKey=(k==='w'||k===' '||k==='arrowup'||e.code==='Space');if(jumpKey||['arrowleft','arrowright','arrowdown'].includes(k))e.preventDefault();if(!keys[k])keys[k]=true;if(jumpKey&&running){p.jumpBuffer=.2;jump();}if(!e.repeat&&(k==='j'||k==='k'))slash();});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;if(e.code==='Space')keys[' ']=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
canvas.addEventListener('pointerdown',e=>{if(e.button===0||e.pointerType==='touch')slash();});
document.querySelectorAll('[data-key]').forEach(el=>{const k=el.dataset.key;el.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true;if(k==='w'&&running){p.jumpBuffer=.2;jump();}if(k==='attack')slash();});['pointerup','pointercancel','pointerleave'].forEach(ev=>el.addEventListener(ev,()=>keys[k]=false));});
function hurt(amount,label){if(p.inv>0||!running)return;p.hp=Math.max(0,p.hp-amount);p.inv=.62;p.state='hurt';p.attackT=0;shake=8;texts.push({x:p.x,y:GROUND-p.y-145,text:`-${Math.ceil(amount)} ${label}`,color:'#ff9eae',life:.8});hud();if(p.hp<=0)finish(false);}
function bossUpdate(dt){b.timer-=dt;b.phase+=dt;if(b.state==='breath'){b.breathT-=dt;if(p.x>b.x-560&&p.x<b.x-25&&p.y<150&&!p.crouch){p.hp=Math.max(0,p.hp-30*dt);if(Math.random()<.16)particles.push({x:p.x+10,y:GROUND-p.y-75,vx:-35+Math.random()*70,vy:-60+Math.random()*80,life:.25,color:'#ff91b4'});hud();if(p.hp<=0)finish(false);}if(b.breathT<=0){b.state='idle';b.timer=1.35;$('notice').textContent='브레스 종료! 공격할 기회다.';}}else if(b.state==='punch'&&b.timer<=0){if(Math.abs(p.x-b.x)<185&&p.y<35)hurt(13,'주먹');b.state='idle';b.timer=1.05;}else if(b.state==='slam'&&b.timer<=0){if(Math.abs(p.x-b.x)<230&&p.y<100)hurt(18,'충격파');b.state='idle';b.timer=1.45;}else if(b.state==='idle'&&b.timer<=0&&Math.abs(p.x-b.x)<650){const r=Math.random();if(r<.38){b.state='breath';b.breathT=4.6;b.timer=4.6;$('notice').textContent='브레스! W 또는 Space로 뛰어넘거나 S로 숙여 피하세요.';}else if(r<.7){b.state='punch';b.timer=.68;$('notice').textContent='보스가 주먹을 준비한다!';}else{b.state='slam';b.timer=1.18;$('notice').textContent='공중 내려찍기! 거리를 벌리세요.';}}}
function update(dt){clock+=dt;const left=keys.a||keys.arrowleft,right=keys.d||keys.arrowright,move=(right?1:0)-(left?1:0);p.crouch=!!keys.s&&p.grounded&&p.attackT<=0;const maxSpeed=(keys.shift?330:205)*(p.crouch?.35:1);if(move&&p.attackT<=0){p.face=move;p.vx+=move*1450*dt;p.vx=clamp(p.vx,-maxSpeed,maxSpeed);}else p.vx*=Math.pow(.0008,dt);p.x=clamp(p.x+p.vx*dt,35,WORLD_W-40);
 if(p.grounded&&p.platform>=0){const q=platforms[p.platform];if(!(p.x+17>q.x&&p.x-17<q.x+q.w)){p.grounded=false;p.platform=-1;p.vy=0;}}if(p.grounded)p.coyote=.12;else p.coyote=Math.max(0,p.coyote-dt);if(p.jumpBuffer>0)p.jumpBuffer-=dt;if(p.jumpBuffer>0&&p.coyote>0&&!p.crouch&&p.attackT<=0)jump();
 if(!p.grounded){const oldY=p.y;p.airT+=dt;p.vy-=1580*dt;p.y+=p.vy*dt;let landed=false;if(p.vy<=0){for(let i=0;i<platforms.length;i++){const q=platforms[i],e=q.elevation;if(p.x+17>q.x&&p.x-17<q.x+q.w&&oldY>=e&&p.y<=e){p.y=e;p.vy=0;p.grounded=true;p.platform=i;p.landT=.16;p.state='land';p.airT=0;landed=true;break;}}}if(!landed&&p.y<=0){p.y=0;p.vy=0;p.grounded=true;p.platform=-1;p.landT=.16;p.state='land';p.airT=0;}}
 if(p.attackT>0)p.attackT-=dt;if(p.attackCD>0)p.attackCD-=dt;if(p.inv>0)p.inv-=dt;if(p.landT>0)p.landT-=dt;
 if(p.state==='attack'&&p.attackT<=0)p.state='idle';else if(p.state==='hurt'&&p.inv<=0)p.state='idle';else if(p.grounded&&p.state==='land'&&p.landT<=0)p.state='idle';else if(p.grounded&&p.state!=='attack'&&p.state!=='hurt'&&p.state!=='land')p.state=p.crouch?'crouch':Math.abs(p.vx)>15?(keys.shift?'run':'walk'):'idle';
 const animState=p.state==='crouch'?'idle':p.state==='hurt'?'attack':p.state;const fps={idle:7,walk:10,run:15,jump:10,attack:16}[animState]||7;p.frameT+=dt*fps;if(p.frameT>=1){p.frameT=0;p.frame=(p.frame+1)%((anim[animState]||anim.idle).length);}bossUpdate(dt);if(b.flash>0)b.flash-=dt;particles.forEach(q=>{q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=220*dt;q.life-=dt;});particles=particles.filter(q=>q.life>0);texts.forEach(q=>{q.y-=34*dt;q.life-=dt;});texts=texts.filter(q=>q.life>0);if(shake>0)shake*=Math.pow(.02,dt);cameraX=clamp(p.x-W*.42,0,WORLD_W-W);if(b.hp<=0)finish(true);}
function background(){
 let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#9187ad');g.addColorStop(.55,'#625879');g.addColorStop(1,'#252039');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.save();ctx.translate(-cameraX*.22,0);
 // distant arches, windows and layered ruins fill the expanded view
 for(let x=0;x<WORLD_W;x+=190){ctx.fillStyle='#504866';ctx.fillRect(x+22,42,48,Math.max(100,GROUND-145));ctx.fillStyle='#716687';ctx.fillRect(x+28,42,7,Math.max(100,GROUND-145));ctx.fillStyle='#3c3553';ctx.fillRect(x+12,GROUND-150,68,12);ctx.fillStyle='#a99bc2';ctx.fillRect(x+17,GROUND-154,58,4);}
 for(let y=150;y<GROUND-35;y+=112){ctx.fillStyle='#39334e';ctx.fillRect(cameraX*.22,y,WORLD_W,15);ctx.fillStyle='#746987';ctx.fillRect(cameraX*.22,y+15,WORLD_W,4);}
 // distant violet crystal lights
 for(let x=120;x<WORLD_W;x+=380){ctx.fillStyle='#c4aaff';ctx.globalAlpha=.5;ctx.beginPath();ctx.moveTo(x,GROUND-205);ctx.lineTo(x+10,GROUND-225);ctx.lineTo(x+20,GROUND-205);ctx.lineTo(x+10,GROUND-185);ctx.closePath();ctx.fill();ctx.globalAlpha=1;}
 ctx.restore();
 ctx.fillStyle='#242036';ctx.fillRect(0,GROUND,W,H-GROUND);ctx.fillStyle='#c4b4e3';ctx.fillRect(0,GROUND,W,7);ctx.fillStyle='#625777';ctx.fillRect(0,GROUND+7,W,10);
 // floor tiles create visual detail without hiding collision platforms
 for(let x=-((cameraX*.7)%120);x<W+120;x+=120){ctx.fillStyle='#39324f';ctx.fillRect(x,GROUND+22,112,Math.max(10,H-GROUND-22));ctx.fillStyle='#76688f';ctx.fillRect(x+8,GROUND+30,96,4);ctx.fillStyle='#4a4263';ctx.fillRect(x+8,GROUND+42,96,Math.max(6,H-GROUND-50));}
}
function drawPlatforms(){
 for(let i=0;i<platforms.length;i++){const q=platforms[i],x=q.x,y=GROUND-q.elevation,w=q.w;
  // shadow and chunky stone body
  ctx.fillStyle='rgba(9,7,20,.48)';ctx.fillRect(x-8,y+12,w+16,28);
  ctx.fillStyle='#29223f';ctx.fillRect(x,y+7,w,27);
  ctx.fillStyle='#514568';ctx.fillRect(x+5,y+12,w-10,17);
  ctx.fillStyle='#a18bc7';ctx.fillRect(x-5,y,w+10,9);
  ctx.fillStyle='#e0d1ff';ctx.fillRect(x+3,y,w-6,3);
  ctx.fillStyle='#7b68a4';ctx.fillRect(x+10,y+10,w-20,4);
  // visible support columns and hanging crystal details
  ctx.fillStyle='#39304f';ctx.fillRect(x+22,y+34,18,Math.max(10,GROUND-y-34));ctx.fillRect(x+w-40,y+34,18,Math.max(10,GROUND-y-34));
  ctx.fillStyle='#75618f';ctx.fillRect(x+26,y+36,5,Math.max(8,GROUND-y-36));ctx.fillRect(x+w-36,y+36,5,Math.max(8,GROUND-y-36));
  ctx.fillStyle='#d7c2ff';ctx.fillRect(x+18,y-5,22,3);ctx.fillRect(x+w-40,y-5,22,3);
  ctx.fillStyle='#bda4f0';ctx.beginPath();ctx.moveTo(x+w/2-7,y+27);ctx.lineTo(x+w/2,y+39);ctx.lineTo(x+w/2+7,y+27);ctx.closePath();ctx.fill();
  ctx.fillStyle='#d7c8f7';ctx.font='bold 11px sans-serif';ctx.fillText('✦',x+w/2-4,y-10);
 }
}
function drawPlayer(){let st=p.state,arr=st==='land'?anim.jump:st==='hurt'?anim.attack:st==='crouch'?anim.jump:(anim[st]||anim.idle);let idx=st==='idle'?Math.floor(clock*7)%arr.length:st==='attack'?Math.min(7,Math.floor((.48-p.attackT)/.06)):st==='jump'?(p.vy>=0?Math.min(3,Math.floor(p.airT*10)):4+Math.min(3,Math.floor(Math.max(0,p.airT-.3)*10))):st==='land'?7:st==='hurt'?0:st==='crouch'?0:Math.min(arr.length-1,p.frame);let im=arr[idx]||arr[0],base=GROUND-p.y;const scale=.58,bob=st==='idle'?Math.sin(clock*4)*1.5:st==='walk'?Math.abs(Math.sin(clock*12))*1.5:st==='run'?Math.abs(Math.sin(clock*16))*2.5:0;const iw=im.naturalWidth||200,ih=im.naturalHeight||190;ctx.save();ctx.translate(p.x-cameraX,base+bob);ctx.scale(p.face,1);if(p.inv>0&&Math.floor(clock*22)%2===0)ctx.globalAlpha=.42;if(im.complete&&im.naturalWidth){const dw=iw*scale,dh=ih*scale;if(p.crouch)ctx.drawImage(im,-dw*.5,-dh*.78,dw,dh*.8);else ctx.drawImage(im,-dw*.5,-dh,dw,dh);}else{ctx.fillStyle='#242033';ctx.fillRect(-14,-62,28,58);}ctx.restore();}
function drawBoss(){const x=b.x-cameraX,y=GROUND,bob=b.state==='idle'?Math.sin(clock*2.3)*4:0,lift=b.state==='slam'?Math.max(0,Math.sin((1.18-b.timer)*Math.PI/1.18)*115):0;ctx.save();ctx.translate(x,y+bob-lift);if(b.flash>0)ctx.globalAlpha=.5;if(bossImg.complete&&bossImg.naturalWidth){const sx=b.state==='punch'?1.12:1,sy=b.state==='slam'?.94:1;ctx.scale(-sx,sy);ctx.drawImage(bossImg,-84,-200,168,200);}else{ctx.fillStyle='#171521';ctx.fillRect(-30,-175,60,155);ctx.fillStyle='#e6e1ec';ctx.fillRect(-21,-196,42,38);ctx.fillStyle='#d85b83';ctx.fillRect(-15,-182,7,4);ctx.fillRect(8,-182,7,4);}ctx.restore();if(b.state==='punch'){ctx.strokeStyle='#ffadbb';ctx.lineWidth=15;ctx.beginPath();ctx.moveTo(x-25,GROUND-120);ctx.lineTo(x-125,GROUND-105);ctx.stroke();}if(b.state==='slam'){let t=1-b.timer/1.18;ctx.strokeStyle='#ffc1a2';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(x,GROUND,80+t*120,10,0,0,Math.PI*2);ctx.stroke();}if(b.state==='breath'){if(breathGif.complete&&breathGif.naturalWidth){ctx.save();ctx.globalAlpha=.92;ctx.translate(x-70,GROUND-5);ctx.scale(-1,1);ctx.drawImage(breathGif,-80,-145,160,145);ctx.restore();}let pulse=Math.sin(clock*17)*12,grad=ctx.createLinearGradient(x-35,0,p.x-cameraX+25,0);grad.addColorStop(0,'#ffb66d');grad.addColorStop(.45,'#ff718c');grad.addColorStop(1,'#e7baff');ctx.save();ctx.globalAlpha=.78;ctx.fillStyle=grad;ctx.shadowColor='#ff9cba';ctx.shadowBlur=24;ctx.beginPath();ctx.moveTo(x-30,GROUND-145);ctx.lineTo(p.x-cameraX+25,GROUND-125-pulse);ctx.lineTo(p.x-cameraX+25,GROUND-65+pulse);ctx.closePath();ctx.fill();ctx.restore();ctx.fillStyle='#ffe0b1';ctx.font='bold 14px sans-serif';ctx.fillText('BREATH · DPS 30',x-92,GROUND-240);}}
function draw(){ctx.setTransform(SCALE,0,0,SCALE,0,0);ctx.save();if(shake>1)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);background();ctx.save();ctx.translate(-cameraX,0);drawPlatforms();ctx.restore();drawBoss();drawPlayer();particles.forEach(q=>{ctx.globalAlpha=Math.max(0,q.life/.45);ctx.fillStyle=q.color;ctx.fillRect(q.x-cameraX,q.y,5,5);});ctx.globalAlpha=1;texts.forEach(q=>{ctx.globalAlpha=Math.min(1,q.life*2);ctx.fillStyle=q.color;ctx.font='bold 17px sans-serif';ctx.textAlign='center';ctx.fillText(q.text,q.x-cameraX,q.y);});ctx.globalAlpha=1;ctx.textAlign='left';ctx.fillStyle='#e8ddff';ctx.font='bold 12px sans-serif';ctx.fillText(`STAGE 01  ·  ${Math.min(100,Math.floor(p.x/WORLD_W*100))}%`,18,24);ctx.restore();}
function finish(win){if(!running)return;running=false;const el=$('result');el.classList.remove('hidden');el.innerHTML=`<div>${win?'VICTORY!':'DEFEAT'}</div><div style="font-size:14px;font-weight:500;color:#d2c5eb">${win?'보스를 쓰러뜨렸다!':'다시 도전해 보자.'}</div><button id="retry">다시 하기</button>`;$('retry').onclick=reset;}
function loop(now){if(!running)return;const dt=Math.min(.033,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(loop);}resizeGame();background();draw();
