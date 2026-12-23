/* The six monitors, live. They share one texture (3 x 2 cells of 768 x 432). The still artwork
   is the base, and only the parts that move are painted over it, 15 times a second. */
import * as THREE from 'three';

const CW=768,CH=432,S=.5,FPS=15;
const BG='#0b131e',CARD='#101e2b',INK='#e2f0fd',ORANGE='#ff8a57',GREEN='#6adeae',CYAN='#71e6ed',VIOLET='#b49fff';
const mono=px=>`600 ${px}px ui-monospace,Consolas,Menlo,monospace`;
const pick=a=>a[Math.random()*a.length|0],rnd=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

export function screens(mesh){
 const old=mesh.material.emissiveMap,art=old.image;
 const canvas=document.createElement('canvas');canvas.width=CW*3*S;canvas.height=CH*2*S;
 // willReadFrequently keeps the canvas in memory: uploading it is far cheaper than reading it back from the GPU
 const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
 g.imageSmoothingQuality='high';g.drawImage(art,0,0,canvas.width,canvas.height);
 g.textBaseline='middle';g.lineJoin='round';
 // paint inside one cell, in the artwork's own pixels
 const cell=(cx,cy,x,y,w,h,fn)=>{g.save();g.setTransform(S,0,0,S,cx*CW*S,cy*CH*S);g.beginPath();g.rect(x,y,w,h);g.clip();fn();g.restore()};
 const still=(cx,cy,x,y,w,h)=>g.drawImage(art,cx*CW+x,cy*CH+y,w,h,x,y,w,h);
 const make=()=>[map(),rain(),knot(),code(),terminal(),metrics()];
 let parts=make(),rush=false;

 const tex=new THREE.CanvasTexture(canvas);
 tex.colorSpace=THREE.SRGBColorSpace;tex.flipY=old.flipY;tex.channel=old.channel;tex.wrapS=old.wrapS;tex.wrapT=old.wrapT;tex.anisotropy=old.anisotropy;
 mesh.material.emissiveMap=tex;old.dispose();
 let wait=0,tick=0,t=0,built=null,page=null,shown=-1;
 const run=dt=>{
  t+=dt;wait+=dt;
  if(wait<1/FPS)return;
  wait%=1/FPS;tick++;
  // once the finished site is up there is nothing left to redraw
  if(built===1&&shown===1)return;
  if(built!==1)for(const p of parts)p(t,tick);
  if(built){page??=site();page(built,t)}
  shown=built;tex.needsUpdate=true;
 };
 // progress of the website from 0 to 1, or null to go back to the everyday screens
 run.site=p=>{
  if(p===null&&built!==null){g.drawImage(art,0,0,canvas.width,canvas.height);parts=make();tick=0;shown=-1;tex.needsUpdate=true}
  if(p!==null)page??=site();
  rush=p>0&&p<1;built=p;
 };
 return run;

 // 01: traffic leaves the hub along each route and the city it reaches lights up
 function map(){
  const hub=[367,139],routes=[[108,157],[202,156],[230,267],[623,171],[579,245],[657,323]].map((to,i)=>({to,mid:[(hub[0]+to[0])/2,(hub[1]+to[1])/2-132],at:i*.19,speed:rnd(.3,.46),ping:1}));
  let hits=2.4;
  const on=(r,k)=>[0,1].map(i=>(1-k)**2*hub[i]+2*k*(1-k)*r.mid[i]+k*k*r.to[i]);
  return()=>cell(0,0,0,36,CW,396,()=>{
   still(0,0,0,36,CW,396);
   g.lineCap='round';
   for(const r of routes){
    r.at+=r.speed/FPS;r.ping+=1.1/FPS;
    if(r.at>=1.12){r.at=0;r.ping=0;r.speed=rnd(.3,.46);hits+=.01;if(hits>9.9)hits=2.4}
    for(let i=0;i<7;i++){
     const a=clamp(r.at-i*.026,0,1),b=clamp(r.at-(i+1)*.026,0,1);
     if(a===b)continue;
     const p=on(r,a),q=on(r,b);
     g.globalAlpha=1-i/7;g.strokeStyle=i<2?'#fff3ea':'#ffc09c';g.lineWidth=7-i*.6;
     g.beginPath();g.moveTo(...p);g.lineTo(...q);g.stroke();
    }
    if(r.ping<1){g.globalAlpha=1-r.ping;g.strokeStyle=ORANGE;g.lineWidth=4;g.beginPath();g.arc(...r.to,12+r.ping*30,0,7);g.stroke()}
   }
   g.globalAlpha=1;g.fillStyle=BG;g.fillRect(438,374,74,30);
   g.fillStyle=INK;g.font=mono(20);g.fillText(hits.toFixed(2)+' M',442,389);
  });
 }

 // 02: each step fades the last one, so the falling heads leave tails
 function rain(){
  const chars='0137AFX<>+:',W=15,H=17,drops=Array.from({length:51},()=>({y:rnd(-24,24)|0,gap:pick([1,1,2]),c:'0'}));
  const step=n=>cell(1,0,0,36,CW,396,()=>{
   g.fillStyle='rgba(11,19,30,.13)';g.fillRect(0,36,CW,396);
   g.font=mono(15);
   drops.forEach((d,i)=>{
    if(n%d.gap)return;
    const x=8+i*W;
    g.fillStyle='#35b98a';g.fillText(d.c,x,46+d.y*H);
    d.y++;d.c=pick(chars);
    g.fillStyle='#e9fff6';g.fillText(d.c,x,46+d.y*H);
    if(d.y>23){d.y=rnd(-14,-1)|0;d.gap=pick([1,1,2])}
   });
  });
  cell(1,0,0,36,CW,396,()=>{g.fillStyle=BG;g.fillRect(0,36,CW,396)});
  for(let n=0;n<60;n++)step(n);
  return(t,n)=>{if(n%2)step(n>>1)};
 }

 // 03: the knot turns in the viewport while the rotation sliders follow it
 function knot(){
  const N=120,M=8,R=96,r=25,rings=[];
  const at=u=>{const a=u*Math.PI*4,b=1.5*a,k=R*(2+Math.cos(b))*.5;return new THREE.Vector3(k*Math.cos(a),k*Math.sin(a),R*Math.sin(b)*.5)};
  for(let i=0;i<N;i++){
   const p=at(i/N),q=at(i/N+.001),T=q.clone().sub(p),B=T.clone().cross(q.clone().add(p)).normalize(),n=B.clone().cross(T).normalize();
   rings.push(Array.from({length:M},(_,j)=>{const a=j/M*Math.PI*2;return p.clone().addScaledVector(n,-r*Math.cos(a)).addScaledVector(B,r*Math.sin(a))}));
  }
  const spin=new THREE.Euler(),v=new THREE.Vector3(),flat=rings.map(k=>k.map(()=>[0,0,0]));
  return t=>{
   spin.set(-.35+.25*Math.sin(t*.4),t*.7,.3*Math.sin(t*.23));
   rings.forEach((k,i)=>k.forEach((p,j)=>{v.copy(p).applyEuler(spin);const s=620/(620-v.z),f=flat[i][j];f[0]=400+v.x*s;f[1]=226-v.y*s;f[2]=v.z}));
   cell(2,0,214,36,370,396,()=>{
    g.fillStyle='#09111c';g.fillRect(214,36,370,396);
    g.strokeStyle='#1c2c3d';g.lineWidth=2;g.beginPath();
    for(let i=-9;i<=9;i++){g.moveTo(400+i*16,236);g.lineTo(400+i*62,432)}
    for(let i=0;i<7;i++){const y=236+196*(i/6)**1.7;g.moveTo(214,y);g.lineTo(584,y)}
    g.stroke();
    // far strands first, so the near ones sit on top
    for(const [lo,hi,colour] of [[-999,-22,'#1f5f70'],[-22,26,'#3aa3b4'],[26,999,'#8af4fc']]){
     g.strokeStyle=colour;g.lineWidth=2;g.beginPath();
     for(let i=0;i<N;i++)for(let j=0;j<M;j++){
      const p=flat[i][j];if(p[2]<lo||p[2]>=hi)continue;
      const a=flat[(i+1)%N][j],b=flat[i][(j+1)%M];
      g.moveTo(a[0],a[1]);g.lineTo(p[0],p[1]);if(i%2)g.lineTo(b[0],b[1]);
     }
     g.stroke();
    }
   });
   cell(2,0,590,256,170,52,()=>{g.fillStyle=CARD;g.fillRect(590,256,170,52);[spin.x+.6,t*.7%(Math.PI*2)/6.4,spin.z+.5].forEach((k,i)=>{
    const y=262+i*15;g.fillStyle='#283a4e';g.fillRect(600,y,143,10);g.fillStyle='#7594a9';g.fillRect(600,y,143*clamp(k,.04,1),10);
   })});
  };
 }

 // 04: the file is typed out, held for a moment, then written again below the imports
 function code(){
  const ends=[455,620,0,563,479,628,563,530,240,496,356,455,405,489,488,240,323,209],from=[203,203,203,203,220,220,220,236,220,220,220,220,220,220,236,220,220,203];
  let row=9,x=from[9],hold=0;
  return(t,n)=>{
   if(hold>0){if(--hold===0){row=3;x=from[3]}}
   else if(x<ends[row])x+=8.2*pick(rush?[4,6,7]:[1,1,2]);
   else if(row<17){row++;x=from[row]}
   else hold=rush?4:FPS*4;
   const y=55+row*19,end=Math.min(x,ends[row]||from[row]);
   cell(0,1,200,50,476,358,()=>{
    still(0,1,200,50,476,358);
    g.fillStyle='#0b131e';g.fillRect(end+2,y,480,19);g.fillRect(200,y+19,480,400);
    if(!hold||n%14<7){g.fillStyle=CYAN;g.fillRect(end+4,y+1,8,16)}
   });
  };
 }

 // 05: a new deployment line pushes the log up
 function terminal(){
  const TOP=38,BOT=400,ROW=18;let clock=3*3600+12*60,next=0;
  const say={running:['changes detected','bundle generated','connection ready'],success:['build completed','ready for requests','bundle generated'],publish:['connection ready','build completed']};
  const line=()=>{
   clock+=rnd(8,70)|0;
   const k=CH*S,X=CW*S,h=(BOT-TOP-ROW)*S;
   g.drawImage(canvas,X,k+(TOP+ROW)*S,CW*S,h,X,k+TOP*S,CW*S,h);
   cell(1,1,0,BOT-ROW,CW,ROW,()=>{
    g.fillStyle=BG;g.fillRect(0,BOT-ROW,CW,ROW);
    const s=pick(Object.keys(say)),y=BOT-ROW/2;
    g.fillStyle=Math.random()<.25?INK:GREEN;g.font=mono(13);
    g.fillText([clock/3600%24,clock/60%60,clock%60].map(v=>String(v|0).padStart(2,'0')).join(':'),12,y);
    g.fillText(`[${s}]`,110,y);g.fillText(pick(['client','routes','worker','assets','server']),212,y);
    g.fillText(pick(say[s]),293,y);g.fillText('/',476,y);g.fillText((rnd(2,75)|0)+' ms',508,y);
   });
  };
  cell(1,1,0,TOP,CW,BOT-TOP,()=>{g.fillStyle=BG;g.fillRect(0,TOP,CW,BOT-TOP)});
  for(let i=0;i<20;i++)line();
  return(t,n)=>{
   if(n>=next){next=n+(rush?pick([1,2,2,4]):pick([3,4,6,9,14]));line()}
   cell(1,1,304,404,24,26,()=>{g.fillStyle=CARD;g.fillRect(304,404,24,26);if(n%16<9){g.fillStyle=GREEN;g.fillRect(310,408,9,17)}});
  };
 }

 // 06: four charts that keep moving left, each with its current reading
 function metrics(){
  const N=56,charts=[[26,129,GREEN,v=>Math.round(8+v*58)+' %'],[400,129,CYAN,v=>(2.6+v*3.4).toFixed(1)+' GB'],[26,317,ORANGE,v=>Math.round(48+v*28)+' %'],[400,317,VIOLET,v=>Math.round(9+v*22)+' ms']].map(([x,y,c,say])=>{
   const o={x,y,c,say,d:[],v:.5,to:.5};for(let i=0;i<N;i++)grow(o);return o});
  function grow(o){if(Math.random()<.12)o.to=rnd(.12,.9);o.v=clamp(o.v+(o.to-o.v)*.22+rnd(-.09,.09),.03,.97);o.d.push(o.v);if(o.d.length>N)o.d.shift()}
  return(t,n)=>cell(2,1,0,36,CW,396,()=>{
   for(const o of charts){
    if(n%2)grow(o);
    g.fillStyle=CARD;g.fillRect(o.x-3,o.y-6,334,92);
    g.fillStyle='#25394b';for(let i=0;i<5;i++)g.fillRect(o.x,o.y-1+i*20,327,2);
    g.strokeStyle=o.c;g.lineWidth=4;g.beginPath();
    o.d.forEach((v,i)=>g.lineTo(o.x+i*327/(N-1),o.y+78-v*76));g.stroke();
    if(n%6===0){g.fillStyle=CARD;g.fillRect(o.x-3,o.y-53,150,34);g.fillStyle=INK;g.font=mono(26);g.fillText(o.say(o.v),o.x,o.y-36)}
   }
  });
 }

 // The website: one page across all six monitors. Boxes are sketched first, then filled in.
 function site(){
  const W=CW*3,H=CH*2,PAPER='#f6f4ef',BLACK='#0b0b0c',HOT='#ff4a10',font=(w,px)=>`${w} ${px}px Geist,system-ui,sans-serif`;
  const pic=n=>{const i=new Image();i.onload=()=>{shown=-1};i.src=new URL(`../img/${n}.jpg`,import.meta.url).href;return i};
  const art=pic('hppygtm-art'),cards=[['tile-hppy','#f3b7ee'],['tile-ethos','#17352b'],['tile-cebubeach','#79c8f0']].map(([n,c])=>[pic(n),c]);
  const cover=(i,c,x,y,w,h,r)=>{
   g.save();g.beginPath();g.roundRect(x,y,w,h,r);g.clip();g.fillStyle=c;g.fillRect(x,y,w,h);
   if(i.complete&&i.naturalWidth){const k=Math.max(w/i.naturalWidth,h/i.naturalHeight),a=i.naturalWidth*k,b=i.naturalHeight*k;g.drawImage(i,x+(w-a)/2,y+(h-b)/2,a,b)}
   g.restore()};
  const text=(s,x,y,f,c)=>{g.font=f;g.fillStyle=c;g.fillText(s,x,y)};
  // box, when it is sketched, when it is finished, how it looks
  const blocks=[
   [48,34,560,64,.08,.36,()=>{g.fillStyle=HOT;g.beginPath();g.arc(80,66,30,0,7);g.fill();text('Your brand',130,68,font(600,48),BLACK)}],
   [1580,34,676,64,.12,.40,()=>{text('Work',1590,68,font(500,42),BLACK);text('About',1760,68,font(500,42),BLACK);g.fillStyle=BLACK;g.beginPath();g.roundRect(1990,30,266,74,37);g.fill();text('Say hello',2032,68,font(500,42),'#fff')}],
   [48,128,980,276,.17,.48,()=>{text('Your website,',42,198,font(600,150),BLACK);text('built.',42,340,font(600,150),BLACK)}],
   [1076,150,420,120,.22,.55,()=>{text('Designed, coded',1080,182,font(500,46),'#55524c');text('and launched.',1080,238,font(500,46),'#55524c')}],
   [1076,310,300,88,.26,.60,()=>{g.fillStyle=HOT;g.beginPath();g.roundRect(1076,310,330,88,44);g.fill();text('Get started',1120,355,font(600,46),'#fff')}],
   [1580,128,676,276,.30,.66,()=>cover(art,'#3b34e8',1580,128,676,276,28)],
   ...[0,1,2].map(i=>[48+i*768,468,672,350,[.75,.79,.34][i],[.86,.90,.72][i],()=>cover(cards[i][0],cards[i][1],48+i*768,468,672,350,28)]),
  ];
  const wipe=(x,y,w,h,k)=>{if(k<=0)return;g.fillStyle=PAPER;g.fillRect(x,y,w*clamp(k,0,1),h)};
  const out=k=>1-(1-clamp(k,0,1))**3;
  let cx=W*.7,cy=H*.5;
  return(p,t)=>{
   g.save();g.setTransform(S,0,0,S,0,0);g.textBaseline='middle';
   // the page opens on four monitors, the code and terminal give way at the end
   wipe(0,0,W,CH,out(p/.06));wipe(CW*2,CH,CW,CH,out((p-.03)/.06));
   wipe(0,CH,CW,CH,out((p-.70)/.05));wipe(CW,CH,CW,CH,out((p-.74)/.05));
   let to=null;
   for(const [x,y,w,h,a,b,paint] of blocks){
    if(p<a)continue;
    const draw=out((p-a)/.05),fill=out((p-b)/.05);
    if(p>a&&p<a+.05)to=[x+w*draw,y+h*draw];
    if(p>b&&p<b+.05)to=[x+w*.6,y+h*.6];
    if(fill<1){
     g.globalAlpha=1-fill;g.fillStyle='#e7e3da';g.fillRect(x,y,w*draw,h*draw);
     g.strokeStyle='#2f6bff';g.lineWidth=5;g.strokeRect(x,y,w*draw,h*draw);
     if(draw>.98){g.strokeStyle='#bdb7aa';g.lineWidth=4;g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y+h);g.moveTo(x+w,y);g.lineTo(x,y+h);g.stroke();g.fillStyle='#fff';g.strokeStyle='#2f6bff';for(const [u,v] of [[x,y],[x+w,y],[x,y+h],[x+w,y+h]]){g.fillRect(u-8,v-8,16,16);g.strokeRect(u-8,v-8,16,16)}}
    }
    if(fill>0){g.globalAlpha=fill;g.save();g.translate(0,(1-fill)*26);paint();g.restore()}
    g.globalAlpha=1;
   }
   // his cursor, with a name tag
   if(p<.95){
    if(to){cx+=(to[0]-cx)*.55;cy+=(to[1]-cy)*.55}
    g.fillStyle=HOT;g.strokeStyle='#fff';g.lineWidth=5;
    g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+14,cy+58);g.lineTo(cx+28,cy+36);g.lineTo(cx+54,cy+32);g.closePath();g.stroke();g.fill();
    g.beginPath();g.roundRect(cx+40,cy+46,208,60,30);g.fill();text('Franklin',cx+64,cy+78,font(600,40),'#fff');
   }
   const live=out((p-.94)/.05);
   if(live>0){g.globalAlpha=live;g.fillStyle='#0f7a45';g.beginPath();g.roundRect(1076,34,190,66,33);g.fill();g.fillStyle='#8dffc0';g.beginPath();g.arc(1112,67,12,0,7);g.fill();text('Live',1140,69,font(600,42),'#fff');g.globalAlpha=1}
   g.restore();
  };
 }
}
