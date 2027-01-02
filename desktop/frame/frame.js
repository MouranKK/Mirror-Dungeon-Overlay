'use strict';
// R236 食指外框的画面。照第八版（食指外框动效第八版.html）移植：坐标以 690×720 为准，靠右 / 靠下的零件跟着窗口大小走。
// 性能：不动的零件只在改大小时画一次；光点用预先画好的小图；待机时限帧；窗口看不见时完全停。
(()=>{
const F=window.FRAME,$=id=>document.getElementById(id),sin=Math.sin,cos=Math.cos,pi=Math.PI,cl=x=>Math.min(1,Math.max(0,x));
const S=$('still'),D=$('live'),s=S.getContext('2d');let a=D.getContext('2d');
const NAMES={colL:'col-l.png',colR:'col-r.png',beam:'beam.png',chainTop:'chain-top.png',side:'side.png',gearL:'gear-l.png',gearR:'gear-r.png',chain:'chain.png',end:'chain-end.png',fly:'butterfly.png',paper:'paper.png',ice:'ice.png',pendant:'pendant.png',strip:'strip.webp'};
const P={};
// 三档：still 不动；light 默认；full 接近第八版。fps＝[待机, 拖动或联动]
const LEVEL={light:{fps:[20,30],step:28,stars:5,trail:5},full:{fps:[30,45],step:12,stars:8,trail:8}};
let st={on:false,kind:'big',pad:{l:68,t:62,r:62,b:92},fx:'light'},W=690,H=720,R=1;
let t=0,start=-10,dir=1,origin=null,v=0,vy=0,r=0,ry=0,motion=0,dragging=false,movedAt=-9;
const rx=x=>x+W-690,by=y=>y+H-720; // 靠右、靠下
const ease=()=>LEVEL[st.fx]||LEVEL.light;

// ---------- 光点小图 ----------
const glows={};
function glowPic(col){if(glows[col])return glows[col];const c=glows[col]=document.createElement('canvas');c.width=c.height=48;const x=c.getContext('2d'),g=x.createRadialGradient(24,24,0,24,24,24);g.addColorStop(0,col);g.addColorStop(1,col+'00');x.fillStyle=g;x.fillRect(0,0,48,48);return c}
function glow(x,y,q,col,k){if(k<.012)return;a.globalAlpha=k>1?1:k;a.drawImage(glowPic(col),x-q,y-q,2*q,2*q)}
let starPic=null;
function star(x,y,q,k){
  if(k<.03)return;
  if(!starPic){starPic=document.createElement('canvas');starPic.width=starPic.height=64;const c=starPic.getContext('2d');c.translate(32,32);c.fillStyle='#ddfbff';c.shadowColor='#3bbcff';c.shadowBlur=14;c.beginPath();for(let i=0;i<8;i++){const l=i%2?2.6:14;c.lineTo(l*cos(i*pi/4),l*sin(i*pi/4)*1.35)}c.fill();c.fill()}
  const z=q*32/14;a.globalAlpha=cl(k);a.drawImage(starPic,x-z,y-z,2*z,2*z);
}
// 零件外圈的光：提前把带光的轮廓画好，不用每帧算阴影
const halos={};
function halo(key,img,w,h,col,blur){
  const id=key+'@'+R;if(halos[id])return halos[id];
  const m=26,c=document.createElement('canvas');c.width=Math.ceil((w+2*m)*R);c.height=Math.ceil((h+2*m)*R);
  const x=c.getContext('2d');x.scale(R,R);x.shadowColor=col;x.shadowBlur=blur*R;x.drawImage(img,m,m,w,h);x.shadowColor='transparent';x.globalCompositeOperation='destination-out';x.drawImage(img,m,m,w,h);
  return halos[id]={c,m,w:w+2*m,h:h+2*m};
}

// ---------- 不动的部分 ----------
function rounded(c,x,y,w,h,q,col){c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,q);c.fill()}
function hole(c){ // 任何东西都不画进攻略窗口
  c.beginPath();c.rect(0,0,W,H);c.rect(st.pad.l,st.pad.t,W-st.pad.l-st.pad.r,H-st.pad.t-st.pad.b);c.clip('evenodd');
}
// 一条：边框按 k 缩放，只拉长中间；洞的大小正好等于攻略条。原图（690×150）里洞是 x47–604.5、y56.5–113.5
function drawStrip(c){
  const k=st.k||1,g=P.strip,s=2,l=47*k,r=85.5*k,tp=56.5*k,b=36.5*k,X=W-r,B=H-b,cut=102*k;
  const d=(x,y,w,h,X,Y,V,U)=>c.drawImage(g,x*s,y*s,w*s,h*s,X,Y,V,U);
  for(const [x,w,X0,V] of [[0,47,0,l],[47,557.5,l,X-l]]){d(x,0,w,56.5,X0,0,V,tp);d(x,56.5,w,57,X0,tp,V,B-tp);d(x,113.5,w,36.5,X0,B,V,b)}
  d(604.5,0,85.5,102,X,0,r,cut);d(604.5,102,85.5,11.5,X,cut,r,B-cut);d(604.5,113.5,85.5,36.5,X,B,r,b); // 右上折角整块缩放，不变形
}
function paintStill(){
  s.setTransform(R,0,0,R,0,0);s.clearRect(0,0,W,H);
  if(st.kind==='strip'){drawStrip(s);return}
  s.save();hole(s);
  rounded(s,42,33,W-88,H-104,4,'#5098bf');
  mat();
  s.drawImage(P.colL,43,45,15,H-126);s.drawImage(P.colR,rx(628),45,14,H-126);
  rounded(s,38,23,W-76,24,7,'#489dcb');s.drawImage(P.beam,42,26,W-84,18);
  s.drawImage(P.chainTop,68,7,140,52);
  s.drawImage(P.side,rx(641),94,18,51);
  s.drawImage(P.beam,47,by(631),W-97,17);
  s.drawImage(P.gearL,5,by(612),72,91);s.drawImage(P.gearR,rx(609),by(612),76,91);
  s.restore();
}
/* 内侧底色：先铺满再画框，最里面一圈细线 */
function mat(){const c=st.tint||{fill:'#2b2f38',line:'#8a8f9c'},p=st.pad;s.fillStyle=c.fill;s.fillRect(57,46,W-116,H-133);s.strokeStyle=c.line;s.lineWidth=1.5;s.strokeRect(p.l-1.75,p.t-1.75,W-p.l-p.r+3.5,H-p.t-p.b+3.5)}

// ---------- 可以点的装饰 ----------
const chainEnd=()=>by(573);
function chains(){const L=chainEnd()-54,n=Math.max(1,Math.round(L/173));return {n,h:L/n}}
const midFly=()=>{const c=chains();return c.n>1?54+c.h*(c.n-1)+15.5:0};
function nodes(){const a=[[51,38,32,26,'蝴蝶'],[130,34,65,26,'短银链'],[rx(632),33,26,26,'冰花'],[rx(650),88,24,34,'指令纸条'],[rx(651),137,14,14,'侧齿轮'],[rx(634),by(642),32,30,'右齿轮'],[W/2+3,by(655),34,14,'中央吊饰'],[53,by(642),32,30,'左齿轮'],[50,by(602),20,20,'下蝴蝶']];const m=midFly();if(m)a.push([50,m,20,20,'中蝴蝶']);return a}
let N=nodes();
function hit(x,y){
  if(x<0||y<0||x>W||y>H||x>st.pad.l&&x<W-st.pad.r&&y>st.pad.t&&y<H-st.pad.b)return null;
  if(st.kind==='strip')return y>3&&y<H-3&&x>5&&x<W-5?[x,y,'横条']:null;
  if(st.fx!=='still'&&Math.hypot(x-bx,y-byy)<21)return [x,y,'飞行蝴蝶'];
  const n=N.find(([u,w,p,q])=>Math.abs(x-u)<p&&Math.abs(y-w)<q);if(n)return [n[0],n[1],n[4]];
  if(x>33&&x<62&&y>48&&y<by(612))return [x,y,'长银链'];
  if(y>22&&y<48&&x>38&&x<W-38||x>rx(627)&&x<rx(645)&&y>45&&y<by(640)||y>by(630)&&y<by(650)&&x>47&&x<W-47)return [x,y,'银框'];
  return null;
}
function pulse(from,d){origin=from;start=t;dir=d||1;if(st.fx==='still')paintStill();wake()}

// ---------- 联动 ----------
function wave(x,y){if(!origin)return 0;return Math.max(0,1-Math.abs(t-start-.13-Math.hypot(x-origin[0],y-origin[1])/1190)/.32)}
const busy=()=>t-start<1.9||dragging||t-movedAt<.5||Math.abs(r)>.25||Math.abs(ry)>.25;

function part(key,img,x,y,w,h,ax,ay,ang,col,i){
  const f=wave(x,y),q=halo(key,img,w,h,col,16);
  a.save();a.translate(ax,ay);a.rotate(ang+f*.13);
  a.globalAlpha=cl(.42+.3*sin(t*3+i)+f*.9+motion*.3);a.drawImage(q.c,x-ax-q.m,y-ay-q.m,q.w,q.h);
  a.globalAlpha=1;a.drawImage(img,x-ax,y-ay,w,h);a.restore();
}
function ornaments(E){
  part('paper',P.paper,rx(630),53,42,64,rx(647),58,.055*sin(t*2.6)+r*.019,'#ff632e',6);
  part('ice',P.ice,rx(612),13,41,41,rx(632),33,.14*sin(t*1.9)+r*.022,'#33cfff',7);
  part('pendant',P.pendant,W/2-27,by(647),60,18,W/2+3,by(648),.066*sin(t*2.3)+r*.02,'#ffa229',8);
  a.save();a.globalCompositeOperation='lighter';
  if(t-start<1.7){for(const [x,y] of N)glow(x,y,32,'#ffc054',wave(x,y)*.64);if(origin)glow(origin[0],origin[1],28,'#7fefff',wave(origin[0],origin[1])*.8)}
  for(const [x,y,w,h,main] of [[68,31,124,13,.045],[37,60,12,H-180,.18],[rx(634),146,9,H-266,.18],[208,36,W-296,8,.18],[89,by(642),W-190,8,.18]]){
    const f=(t*.36+x*.013)%1,n=Math.max(12,Math.round(Math.max(w,h)/ease().step)),d=Math.min(2,64/n);
    const lit=t-start<1.7;
    for(let k=0;k<n;k++){const z=k/n,X=x+z*w,Y=y+z*h,l=Math.max(0,1-Math.abs(f-z)*10);
      if(l||lit)glow(X,Y,st.fx==='full'?10:15,'#6ecfff',(main*l*(1+motion)+(main<.1?.08:.28)*(lit?wave(X,Y):0))*d)}
  }
  const span=H-201;
  for(let j=0;j<3;j++){const y=70+j*span/3+((t*.38+j*.31)%1)*span/3.3;glow(50+sin(y*.08)*9,y,13,'#99dfff',.72)}
  glow(rx(650),126,14,'#ffa033',.35+.26*sin(t*3)+motion*.3);
  a.restore();
}

// ---------- 随机飞行的蝴蝶（第八版的算法，边界跟着窗口大小算）----------
let bx=-99,byy=-99,flight=0,routes=null;
function flyPath(now){
  const w=W-144,h=H-156,L=20*pi,PP=2*(w+h+2*L);
  if(!routes)routes=[{s:flight,x:Math.random()*PP,d:Math.random()<.5?-1:1,len:380+Math.random()*400,dur:4}];
  let q0=routes[routes.length-1];
  while(now>q0.s+q0.dur){const len=130+Math.random()*690;q0={s:q0.s+q0.dur+Math.random()**2*2.2,x:q0.x+q0.d*q0.len,d:q0.d*(Math.random()<.34?-1:1),len,dur:len/(125+Math.random()*115)};routes.push(q0);if(routes.length>5)routes.shift()}
  const m=routes.find(o=>now<=o.s+o.dur)||q0,z=cl((now-m.s)/m.dur);
  let q=((m.x+m.d*m.len*(z-sin(2*pi*z)/(2*pi)))%PP+PP)%PP;
  const Q=44+3*sin(now*4.3)+2*sin(now*7.5),arc=(x,y,f)=>[x+Q*cos(f),y+Q*sin(f)],X=W-72,Y=H-86;
  if(q<w)return [72+q,70-Q];q-=w;if(q<L)return arc(X,70,q/40-pi/2);q-=L;
  if(q<h)return [X+Q,70+q];q-=h;if(q<L)return arc(X,Y,q/40);q-=L;
  if(q<w)return [X-q,Y+Q];q-=w;if(q<L)return arc(72,Y,pi/2+q/40);q-=L;
  if(q<h)return [72-Q,Y-q];q-=h;return arc(72,70,pi+q/40);
}
function wings(E,dt){
  flight+=dt*(1+motion*.35+wave(rx(632),33)*1.4);
  for(let i=0;i<E.stars;i++){const z=(t*.139+i/E.stars)%1,x=rx(650)+7*sin(i*8+z*11),y=143+(H-256)*z,k=sin(z*pi)*(.6+.4*sin(t*3+i*9));glow(x,y,14,'#49bdff',k*.64);star(x,y,2.9+motion,k)}
  const z=(t*.23)%1;for(let i=0;i<20;i+=st.fx==='full'?1:3)glow(rx(635),145+(H-264)*z-i*3,8,'#4bbfff',sin(z*pi)*.38*(1-i/20)*(st.fx==='full'?1:1.8));
  for(let i=0;i<6;i++){const q=(t*.48+i*.167)%1;star(rx(634)+23*sin(i*13+q),36-26*q,3,sin(q*pi))}
  [bx,byy]=flyPath(flight);
  for(let i=1;i<=E.trail;i++){const g=i*8/E.trail,[x,y]=flyPath(Math.max(routes[0].s,flight-g*.041));star(x+4*sin(g*9),y+5*sin(g*4+t*4),2-g*.15,(1-g/9)*.83)}
  const p=sin((st.fx==='full'?25:17)*t+1.2*sin(t*4)),k=1+.18*wave(bx,byy),pic=P.fly;
  a.save();a.translate(bx,byy);a.rotate(.27*sin(t*4)+r*.023);glow(0,0,22,'#a572ff',.55);a.globalAlpha=1;
  for(const d of [-1,1]){const w=15*k*(.68+.31*p+.045*d*sin(24*t));a.drawImage(pic,d<0?0:pic.width/2,0,pic.width/2,pic.height,d<0?-w:0,-13*k,w+.3,26*k)}
  a.restore();
}
function chainsAndFlies(E){
  a.globalAlpha=1;const c=chains(),im=P.chain,m=!E?c.h:(Math.abs(r)>1||Math.abs(ry)>2?1:2)*(st.fx==='full'?3:4);
  for(let j=0;j<c.n;j++){
    const flip=j%2===1;a.save();a.translate(34,54+c.h*(flip?j+1:j));if(flip)a.scale(1,-1);
    const rows=Math.ceil(c.h/m);
    for(let k=0;k<rows;k++){const z=k/rows,w=sin(pi*z),o=E?w*(r*(.82+.18*sin(j+z*4))+3.1*sin(t*1.65+j+z*3)+ry*.25):0;
      a.drawImage(im,0,z*im.height,im.width,im.height/rows,Math.min(1.5,o),k*c.h/rows,36,c.h/rows+.15)}
    a.restore();
  }
  a.drawImage(P.end,30,by(570),36,37);
  const mid=midFly(),spots=[[38.5,37,0,0]];if(mid)spots.push([mid,37,1,c.n%2===1]);spots.push([by(602),30,2,0]);
  for(const [y,z,j,flip] of spots){
    const f=t*1.8+j*2.7,beat=E?Math.pow(Math.max(0,sin(f*.85)),2)*sin(f*6):0,q=halo('fly'+z,P.fly,z,z*.94,'#b79bff',18);
    a.save();a.translate(50,y);if(flip)a.scale(1,-1);
    if(E){a.rotate(.095*sin(f)+r*.018+ry*.012);a.scale(1-.26*Math.abs(beat)-.018*Math.abs(r),1+.1*beat)}
    a.globalAlpha=cl(.55+.3*(E?sin(f):0)+.9*wave(50,y));a.drawImage(q.c,-z/2-q.m,-z*.47-q.m,q.w,q.h);
    a.globalAlpha=1;a.drawImage(P.fly,-z/2,-z*.47,z,z*.94);a.restore();
  }
}
const FN=48,FS=92;let flames=[{},{}],flameR=0;
function flame(lv,k){
  if(flameR!==R){flames=[{},{}];flameR=R}
  if(flames[lv][k])return flames[lv][k];
  const c=flames[lv][k]=document.createElement('canvas');c.width=c.height=Math.ceil(FS*R);const keep=a;a=c.getContext('2d',{willReadFrequently:true});a.scale(R,R);a.translate(FS/2-53,FS/2+8);a.globalCompositeOperation='lighter';
  const T=k/FN*2*pi,F1=lv?1:.1,n=70,D=190/n*.75,fat=1.15,L=6;
  for(let j=0;j<n;j++){
    const w=j*2*pi/n,dx=cos(w),dy=sin(w),q=19.7+1.2*sin(9*w),V=.48+.22*sin(7*w+T*5)+.19*sin(w*13-T*7)+.11*sin(w*23+T*16),p=V*(.24+F1*.48)*(1-.24*dy)*D,x=53+q*dx,y=q*dy;
    glow(x,y,5*fat,'#f43903',p*.28);glow(x,y,1.9*fat,'#ff9b34',p*.65);
    if(dy<.4)for(let l=1;l<=L;l++){const f=l/(L+1),h=(4+F1*11)*V;glow(x+dx*f*h*.55+f*2*sin(6*w+f*5-T*9),y-f*h,(2.7-f*1.8)*fat,'#fc4509',p*(1-f)*.23*10/L)}
  }
  a=keep;return c;
}
function gears(E){
  const u=t-start,o=origin||[53,by(642)],T=t,Ly=by(642),Rx=rx(634);
  let q=Math.max(0,u-Math.hypot(o[0]-53,o[1]-Ly)/1190),F1=Math.max(cl(q/.12)*Math.exp(-Math.max(0,q-.27)*2.8),.09+.08*sin(t*3)+motion*.28);
  const q2=Math.max(0,u-Math.hypot(o[0]-Rx,o[1]-Ly)/1190),F2=wave(Rx,Ly);
  a.save();a.translate(Rx,Ly);a.beginPath();a.arc(0,0,15,0,7);a.clip();
  a.rotate(dir*(.11*sin(t*2)+motion*.3+1.35*sin(pi*cl(q2/.84))**2+.07*sin(q2*25)*F2));a.drawImage(P.gearR,-25,-30,76,91);a.restore();
  a.save();a.globalCompositeOperation='lighter';
  glow(Rx,Ly,24,'#fd3508',F2*.59);glow(53,Ly,36,'#f32d03',.21+F1*.49);
  const k0=T/(2*pi)*FN%FN,i0=Math.floor(k0),z0=k0-i0,hot=cl((F1-.1)/.9);
  for(const [lv,p] of [[0,1-hot],[1,hot]])if(p>.02)for(const [k,z] of [[i0,1-z0],[(i0+1)%FN,z0]])if(z*p>.02){const c=flame(lv,k);a.globalAlpha=z*p;a.drawImage(c,53-FS/2,Ly-FS/2-8,FS,FS)}
  a.fillStyle='#ff8a37';for(let j=0;j<24;j+=st.fx==='full'?1:2){const f=(T*(.59+(j%7)*.1)+.618*j)%1;a.globalAlpha=sin(pi*f)*(.2+F1*.8);a.fillRect(53+sin(j*32)*19+sin(f*5+j)*4-f*7,Ly-11-f*(26+j%6*5),1,1.7)}
  if(u<2){const m=Math.floor((W-120)/15);for(let j=0;j<m;j++){const x=81+j*15,d=u-.12-(dir>0?j:m-1-j)*.532/m,k=d>0?Math.exp(-d*9):0;glow(x,by(650),10,'#ff5906',k*.18);if(k>.02){a.globalAlpha=k;a.fillStyle='#ffaf50';a.fillRect(x-5,by(649),11,1.1)}}}
  a.restore();
}
function sweep(){ // 一条模式：换层时一道淡蓝流光扫过原框
  const q=cl((t-start)/1.2);if(q>=1||t<start)return false;
  const x=12+(W-24)*(dir>0?q:1-q);a.save();drawStrip(a);a.globalCompositeOperation='source-in';
  const g=a.createLinearGradient(x-85,0,x+85,0);g.addColorStop(0,'#59caff00');g.addColorStop(.5,'#e1ffff');g.addColorStop(1,'#59caff00');
  a.globalAlpha=sin(q*pi);a.fillStyle=g;a.fillRect(0,0,W,H);a.globalCompositeOperation='destination-in';a.globalAlpha=1;
  a.fillStyle='#000';a.beginPath();a.rect(0,4*(st.k||1),W,9*(st.k||1));a.rect(0,H-19*(st.k||1),W,12*(st.k||1));a.fill();a.restore();return true;
}

// ---------- 循环 ----------
let raf=0,timer=0,due=0,lastT=0,frames=0;
function draw(dt){
  a.setTransform(R,0,0,R,0,0);a.clearRect(0,0,W,H);
  if(st.kind==='strip')return st.fx==='still'?false:sweep();
  a.save();hole(a);
  if(st.fx==='still'){a.drawImage(P.paper,rx(630),53,42,64);a.drawImage(P.ice,rx(612),13,41,41);a.drawImage(P.pendant,W/2-27,by(647),60,18);chainsAndFlies(null);a.restore();return false}
  const E=ease();
  v+=(-104*r-8*v)*dt;vy+=(-123*ry-9*vy)*dt;r=Math.max(-10,Math.min(10,r+dt*v));ry=Math.max(-7,Math.min(7,ry+dt*vy));
  motion=Math.min(1,Math.abs(r)/7+Math.abs(ry)/8+(t-movedAt<.15?.45:0));
  ornaments(E);wings(E,dt);chainsAndFlies(E);gears(E);a.restore();return true;
}
function tick(now){
  raf=0;if(!st.on||document.hidden)return;
  const dt=Math.min(.05,Math.max(0,(now-lastT)/1000));lastT=now;t+=dt;frames++;
  const go=draw(dt);probe();
  if(go){const step=1000/ease().fps[busy()?1:0];due=Math.max(due+step,now+step*.6);const gap=due-performance.now()-8;if(gap>3)timer=setTimeout(()=>{timer=0;raf=requestAnimationFrame(tick)},gap);else raf=requestAnimationFrame(tick)}
}
function wake(){if(raf||!st.on||document.hidden)return;if(timer){clearTimeout(timer);timer=0}lastT=performance.now()-16;raf=requestAnimationFrame(tick)}
function stop(){if(raf)cancelAnimationFrame(raf);if(timer)clearTimeout(timer);raf=timer=0}
function layout(){
  const w=innerWidth,h=innerHeight,d=Math.min(1.5,devicePixelRatio||1);
  if(!w||!h)return;
  if(w!==W||h!==H||d!==R||S.width!==Math.round(w*d)){W=w;H=h;if(R!==d)for(const k in halos)delete halos[k];R=d;for(const c of [S,D]){c.width=Math.round(w*d);c.height=Math.round(h*d)}}
  N=nodes();paintStill();draw(0);wake();
}
document.addEventListener('visibilitychange',()=>document.hidden?stop():wake());
let sized=0;addEventListener('resize',()=>{if(!sized)sized=requestAnimationFrame(()=>{sized=0;layout()})});

// ---------- 鼠标：只有指着看得见的外框才接，其余地方点得到后面的游戏 ----------
let mx=-1,my=-1,isHot=false,down=null;
function setHot(q){if(q!==isHot){isHot=q;F.hot(q)}document.body.style.cursor=q?'pointer':'default'}
function probe(){if(!down&&mx>=0)setHot(!!hit(mx,my))}
addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;
  if(down){if(!down.moved&&Math.hypot(e.screenX-down.x,e.screenY-down.y)<5)return;down.moved=true;dragging=true;F.drag('move');return}
  probe()});
addEventListener('mouseout',e=>{if(!e.relatedTarget&&!down){mx=my=-1;setHot(false)}});
addEventListener('pointerdown',e=>{if(e.button!==0)return;const h=hit(e.clientX,e.clientY);if(!h)return;down={x:e.screenX,y:e.screenY,h,moved:false};document.body.setPointerCapture(e.pointerId);F.drag('start')});
function up(e){if(!down)return;const d=down;down=null;dragging=false;F.drag('end');if(!d.moved&&e.type==='pointerup'){pulse(d.h,1);lastClick=d.h[2]}}
let lastClick='';
addEventListener('pointerup',up);addEventListener('pointercancel',up);addEventListener('lostpointercapture',up);addEventListener('contextmenu',e=>e.preventDefault());

const ready=Promise.all(Object.entries(NAMES).map(([k,f])=>{const i=P[k]=new Image;i.src='art/'+f;return i.decode()}));
F.onState(n=>ready.then(()=>{const turn=n.kind&&st.kind!==n.kind,same=st.on===n.on&&!turn&&JSON.stringify(st.tint)===JSON.stringify(n.tint||st.tint)&&JSON.stringify(st.pad)===JSON.stringify(n.pad||st.pad)&&st.fx===(n.fx||st.fx);st={...st,...n};if(!st.on){stop();mx=my=-1;isHot=false;return}if(!same||!frames){if(turn){routes=null;start=-10}layout()}}));
F.onMove(([dx,dy])=>{if(st.fx==='still'||st.kind==='strip')return;movedAt=t;v-=Math.max(-15,Math.min(15,dx))*2;vy-=Math.max(-15,Math.min(15,dy))*2;wake()});
F.onPulse(d=>pulse(st.kind==='strip'?[W/2,H/2]:d<0?[53,by(642)]:[rx(634),by(642)],d));
window.FRAME_TEST=()=>({W,H,R,t,st,frames,bx,by:byy,r,ry,motion,lastClick,pulse:t-start,busy:busy(),nodes:N,running:!!(raf||timer),hit:(x,y)=>hit(x,y)?.[2]||'',hot:isHot});
window.FRAME_FLY=n=>{let bad=0;for(let i=0;i<n;i++){const [x,y]=flyPath(flight+=.1);if(x>st.pad.l-14&&x<W-st.pad.r+14&&y>st.pad.t-14&&y<H-st.pad.b+14)bad++}return bad};
})();
