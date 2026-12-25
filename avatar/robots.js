/* Three robots that look after the servers while Franklin idles. They come into view now and then, do a job and leave:
   Bolt, a small rover that carries things, Mast, a taller one with a lift and an arm that swaps drives in the racks,
   and Pip, a drone that checks on everything from above.
   They live on the live layer only, so the baked backdrop never has to be redrawn for them. */
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const V=(x,z)=>new THREE.Vector3(x,0,z),{clamp,smootherstep:ss}=THREE.MathUtils,TAU=Math.PI*2;
const turnTo=(from,to)=>from+((to-from)%TAU+TAU*1.5)%TAU-Math.PI;

/* ---------- parts ---------- */
const mat={
 shell:new THREE.MeshStandardMaterial({color:0xe6e1d8,roughness:.5,envMapIntensity:.55}),
 dark:new THREE.MeshStandardMaterial({color:0x17191d,roughness:.5,envMapIntensity:.7}),
 rubber:new THREE.MeshStandardMaterial({color:0x101113,roughness:.92,envMapIntensity:.3}),
 orange:new THREE.MeshStandardMaterial({color:0xff4a10,roughness:.55,envMapIntensity:.35}),
 steel:new THREE.MeshStandardMaterial({color:0x9aa0a6,metalness:.85,roughness:.36})
};
const box=(w,h,d,r,x=0,y=0,z=0)=>new RoundedBoxGeometry(w,h,d,3,r).translate(x,y,z);
const rod=(r,h,x=0,y=0,z=0,axis='y',r2=r)=>{const g=new THREE.CylinderGeometry(r,r2,h,28);if(axis==='x')g.rotateZ(Math.PI/2);if(axis==='z')g.rotateX(Math.PI/2);return g.translate(x,y,z)};
// everything of one material in one rigid part becomes a single mesh
const put=(to,m,...geos)=>{const g=mergeGeometries(geos.map(g=>g.index?g.toNonIndexed():g)),mesh=new THREE.Mesh(g,mat[m]||m);to.add(mesh);return mesh};
const group=(to,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);to.add(g);return g};

// a face on a small display: two eyes that look around, blink, smile and read
function face(to,w,h,x,y,z){
 const cv=document.createElement('canvas');cv.width=128;cv.height=Math.round(128*h/w);const g=cv.getContext('2d'),H=cv.height;
 const map=new THREE.CanvasTexture(cv);map.colorSpace=THREE.SRGBColorSpace;
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,toneMapped:false}));m.position.set(x,y,z);to.add(m);
 let was='',blink=2,shut=0;
 return (dt,mood,look)=>{
  blink-=dt;if(blink<0){blink=1.8+Math.random()*3.6;shut=.13}shut-=dt;
  const lx=Math.round(clamp(look,-1,1)*9),state=mood+lx+(shut>0);if(state===was)return;was=state;
  g.fillStyle='#0d0f12';g.fillRect(0,0,128,H);g.fillStyle=g.strokeStyle='#ff7a3d';g.lineWidth=8;g.lineCap='round';
  for(const s of [-1,1]){
   const ex=64+s*25+lx,ey=H/2;g.beginPath();
   if(mood==='happy'){g.arc(ex,ey+7,11,Math.PI*1.12,Math.PI*1.88);g.stroke()}
   else if(shut>0)g.fillRect(ex-10,ey-2,20,5);
   else if(mood==='busy')g.fillRect(ex-11,ey-5,22,11);
   else{g.roundRect(ex-9,ey-14,18,28,8);g.fill()}
  }
  map.needsUpdate=true;
 };
}
// soft contact shadow; the real one would need the whole floor redrawn
const smudge=(()=>{let map;return (to,w,d)=>{
 if(!map){const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d'),r=g.createRadialGradient(32,32,4,32,32,32);r.addColorStop(0,'rgba(20,14,10,.62)');r.addColorStop(.5,'rgba(20,14,10,.34)');r.addColorStop(1,'rgba(20,14,10,0)');g.fillStyle=r;g.fillRect(0,0,64,64);map=new THREE.CanvasTexture(cv)}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));m.rotation.x=-Math.PI/2;m.position.y=.006;to.add(m);return m;
}})();
const lamp=color=>new THREE.MeshBasicMaterial({color,toneMapped:false});

/* ---------- Bolt: 40 cm tall, four wheels, a tray and a head on a short neck ---------- */
function makeBolt(){
 const root=new THREE.Group(),body=group(root),head=group(body,0,.315,.13),wheels=[];
 smudge(root,.78,.92);
 put(body,'shell',box(.32,.135,.46,.045,0,.195,0));
 put(body,'dark',box(.27,.07,.42,.02,0,.12,0),box(.27,.018,.25,.008,0,.268,-.075),rod(.022,.09,0,.28,.13));
 put(body,'orange',box(.326,.026,.3,.01,0,.2,-.03));
 for(const [x,z] of [[-.17,.145],[.17,.145],[-.17,-.145],[.17,-.145]]){
  const w=group(root,x,.085,z);wheels.push(w);
  put(w,'rubber',rod(.085,.056,0,0,0,'x'));put(w,'orange',rod(.036,.06,0,0,0,'x'));put(w,'steel',box(.064,.012,.052,.004),box(.064,.052,.012,.004));
 }
 put(head,'shell',box(.235,.15,.125,.045));put(head,'dark',box(.2,.112,.02,.009,0,0,.057),rod(.004,.13,.085,.13,-.02),rod(.024,.02,-.118,0,0,'x'),rod(.024,.02,.118,0,0,'x'));
 const tip=put(head,lamp(0xff6a2a),new THREE.SphereGeometry(.012,14,10).translate(.085,.2,-.02));
 const eyes=face(head,.18,.094,0,0,.0685);
 // what it carries
 const tray=group(body,0,.278,-.075),cargo={
  blade:group(tray),mug:group(tray),box:group(tray)
 };
 put(cargo.blade,'dark',box(.23,.05,.24,.008,0,.026,0));put(cargo.blade,'steel',box(.21,.006,.21,.002,0,.053,0));put(cargo.blade,'orange',box(.05,.02,.01,.004,-.07,.026,-.122));put(cargo.blade,lamp(0x3dffa0),box(.012,.012,.008,.003,.06,.026,-.122),box(.012,.012,.008,.003,.085,.026,-.122));
 put(cargo.mug,'shell',rod(.042,.095,0,.05,0,'y',.037),new THREE.TorusGeometry(.026,.008,10,20).translate(.05,.05,0));put(cargo.mug,new THREE.MeshStandardMaterial({color:0x2a140a,roughness:.3}),rod(.036,.004,0,.097,0));
 put(cargo.box,new THREE.MeshStandardMaterial({color:0xb98a58,roughness:.9,envMapIntensity:.3}),box(.21,.14,.2,.006,0,.072,0));put(cargo.box,'orange',box(.034,.142,.202,.004,0,.0725,0));
 return {root,body,head,eyes,tip,wheels,radius:.085,cargo,pace:.62};
}

/* ---------- Mast: 1.35 m tall, a lift on a column, and an arm that folds flat ---------- */
const LINK=.19;
function makeMast(){
 const root=new THREE.Group(),body=group(root),wheels=[];
 smudge(root,.86,1.02);
 put(body,'shell',box(.4,.17,.48,.055,0,.165,0));put(body,'dark',box(.35,.1,.44,.03,0,.085,0),box(.2,.02,.17,.008,0,.256,.12));put(body,'orange',box(.406,.028,.3,.01,0,.165,0));
 for(const x of [-.165,.165])for(const z of [-.15,.15]){const w=group(root,x,.055,z);wheels.push(w);put(w,'rubber',rod(.055,.05,0,0,0,'x'));put(w,'steel',rod(.022,.054,0,0,0,'x'))}
 put(body,'dark',box(.09,.94,.075,.014,0,.7,-.1));put(body,'steel',rod(.0075,.92,-.03,.7,-.056),rod(.0075,.92,.03,.7,-.056));
 // the side the visitor sees while it works: a status strip and a handle
 put(body,'shell',box(.064,.2,.02,.008,0,.56,-.142));put(body,'orange',box(.064,.03,.021,.006,0,.98,-.1415));const strip=put(body,lamp(0xff7a3d),box(.012,.13,.008,.003,0,.56,-.153));
 const head=group(body,0,1.235,-.09);
 put(head,'shell',box(.27,.165,.15,.052));put(head,'dark',box(.226,.118,.02,.009,0,0,.07),rod(.028,.022,-.137,0,0,'x'),rod(.028,.022,.137,0,0,'x'),rod(.03,.05,0,-.1,0));
 const tip=put(head,lamp(0xff6a2a),new THREE.SphereGeometry(.013,14,10).translate(0,.094,-.01));
 const eyes=face(head,.204,.1,0,0,.0815);
 // the arm folds in the horizontal plane, so the hand always points straight ahead
 const lift=group(body,0,.6,-.05);put(lift,'shell',box(.17,.12,.085,.03));put(lift,'orange',rod(.034,.03,0,.07,.022));
 const a=group(lift,0,.085,.022),b=group(a,0,.034,LINK),c=group(b,0,-.03,LINK);
 put(a,'shell',box(.05,.036,LINK+.05,.016,0,0,LINK/2));put(b,'dark',rod(.03,.074,0,-.016,0));put(b,'shell',box(.044,.032,LINK+.046,.014,0,0,LINK/2));
 put(c,'dark',rod(.027,.06,0,.012,0),box(.05,.034,.05,.01,0,-.012,.026));put(c,'orange',box(.008,.026,.06,.003,-.026,-.012,.07),box(.008,.026,.06,.003,.026,-.012,.07));
 const drive=group(c,0,-.012,.13);put(drive,'dark',box(.044,.03,.13,.005,0,0,.03));put(drive,'orange',box(.046,.032,.012,.004,0,0,-.036));const light=put(drive,lamp(0x3dffa0),box(.01,.01,.006,.002,.012,.02,-.04));
 return {root,body,head,eyes,tip,wheels,radius:.055,lift,arm:[a,b,c],drive,light,strip,pace:.44,high:.6,reach:.06};
}

/* ---------- Pip: a drone the size of a football, with a fan on each side ---------- */
function makePip(){
 const root=new THREE.Group(),body=group(root),head=group(body),fans=[];
 put(head,'shell',new THREE.SphereGeometry(.105,40,28).scale(1.08,.88,.95));put(head,'dark',box(.15,.082,.06,.028,0,.004,.072),rod(.03,.03,0,-.088,0));put(head,'orange',new THREE.TorusGeometry(.1115,.0055,10,60).rotateX(Math.PI/2).scale(1,1,.89).translate(0,-.022,0));
 const eyes=face(head,.13,.064,0,.004,.1035),tip=put(head,lamp(0xff6a2a),new THREE.SphereGeometry(.009,12,8).translate(0,.099,-.01));
 for(const x of [-.205,.205]){
  put(body,'dark',rod(.011,.09,x*.68,.01,0,'x'));put(body,'shell',new THREE.TorusGeometry(.082,.0135,14,48).rotateX(Math.PI/2).translate(x,.015,0));put(body,'dark',box(.15,.008,.012,.003,x,.002,0),rod(.014,.024,x,.012,0));
  const f=group(body,x,.022,0);fans.push(f);put(f,new THREE.MeshBasicMaterial({color:0x2a2d32,transparent:true,opacity:.55,depthWrite:false}),box(.142,.003,.02,.001),box(.02,.003,.142,.001));
 }
 return {root,body,head,eyes,tip,wheels:[],fans,radius:1,pace:.75,bank:0,tilt:0};
}

/* ---------- moving ---------- */
// every step is a generator that receives the time since the last frame
const wait=function*(s){while(s>0)s-=yield};
const ease=function*(o,k,to,s){const from=o[k];for(let t=0;t<s;){t+=yield;o[k]=from+(to-from)*ss(t,0,s)}o[k]=to};
const all=function*(...g){g.forEach(x=>x.next());let on=g;while(on.length){const dt=yield;on=on.filter(x=>!x.next(dt).done)}};
const face2=function*(r,yaw,rate=2){const from=r.yaw,to=turnTo(from,yaw),s=Math.max(.25,Math.abs(to-from)/rate);if(Math.abs(to-from)<.02)return;for(let t=0;t<s;){t+=yield;const y=from+(to-from)*ss(t,0,s);r.roll=(y-r.yaw)*.17;r.yaw=y}r.roll=0;r.yaw=to};
const drive=function*(r,...pts){
 const at=r.root.position,curve=new THREE.CatmullRomCurve3([at.clone(),...pts],false,'centripetal'),len=curve.getLength(),p=new THREE.Vector3(),d=new THREE.Vector3();
 curve.getTangentAt(0,d);yield*face2(r,Math.atan2(d.x,d.z));
 let s=0,v=0;
 while(s<len-.003){
  const dt=yield,top=r.pace*(r.hurry?2.1:1),a=r.hurry?1.6:.55,was=v;
  v=Math.max(.02,Math.min(v+a*dt,top,Math.sqrt(2*a*(len-s))));s=Math.min(len,s+v*dt);
  curve.getPointAt(s/len,p);curve.getTangentAt(s/len,d);at.x=p.x;at.z=p.z;
  const y=turnTo(r.yaw,Math.atan2(d.x,d.z));r.yaw+=(y-r.yaw)*(1-Math.exp(-dt*9));
  r.spin+=v*dt/r.radius;r.lean+=(clamp((v-was)/Math.max(dt,.001)*.05,-.05,.05)-r.lean)*(1-Math.exp(-dt*7));
 }
 r.lean=0;
};
// the drone leans into its speed and its turns
const fly=function*(r,...pts){
 const at=r.root.position,curve=new THREE.CatmullRomCurve3([at.clone(),...pts],false,'centripetal'),len=curve.getLength(),p=new THREE.Vector3(),d=new THREE.Vector3();
 let s=0,v=0;
 while(s<len-.004){
  const dt=yield,a=r.hurry?2.4:.6;v=Math.max(.03,Math.min(v+a*dt,r.pace*(r.hurry?2.6:1),Math.sqrt(2*a*(len-s))));s=Math.min(len,s+v*dt);
  curve.getPointAt(s/len,p);curve.getTangentAt(s/len,d);at.copy(p);
  const y=turnTo(r.yaw,Math.atan2(d.x,d.z)),turn=(y-r.yaw)*(1-Math.exp(-dt*3))*Math.min(1,v*3),k=1-Math.exp(-dt*4);
  r.yaw+=turn;r.bank+=(clamp(-turn/Math.max(dt,.001)*.35,-.4,.4)-r.bank)*k;r.tilt+=(v*.32-r.tilt)*k;
 }
 yield*all(ease(r,'bank',0,.5),ease(r,'tilt',0,.5));
};
const aimAt=(r,p)=>Math.atan2(p.x-r.root.position.x,p.z-r.root.position.z);

/* ---------- the crew ---------- */
export function makeRobots(scene,layer,{racks,desk}){
 const crew={bolt:makeBolt(),mast:makeMast(),pip:makePip()},team=Object.values(crew);
 for(const r of team){
  Object.assign(r,{yaw:0,spin:0,roll:0,lean:0,nod:0,glance:0,mood:'calm',task:null,hurry:false,time:Math.random()*9,bump:0});
  r.root.visible=false;r.root.traverse(o=>{o.layers.set(layer)});scene.add(r.root);
 }
 const {bolt,mast,pip}=crew,at=(p,y)=>p.setY(y),rack=(x,z)=>racks.localToWorld(new THREE.Vector3(x,0,z)).setY(0),deskAt=(x,z)=>desk.localToWorld(new THREE.Vector3(x,0,z)).setY(0);
 const enter=(r,p,to)=>{r.root.position.copy(p);r.yaw=Math.atan2(to.x-p.x,to.z-p.z);r.root.visible=true;r.mood='calm';r.nod=r.glance=r.roll=r.lean=0;if(r===pip)r.bank=r.tilt=0;r.hurry=false};
 const load=what=>{for(const k in bolt.cargo)bolt.cargo[k].visible=k===what};
 let slim=false;

 // Mast stands in front of a rack, pulls a drive, checks it and slides a fresh one in
 const swap=function*(column,height){
  const front=rack(column,.8),yaw=aimAt(mast,rack(column,-1));
  yield*face2(mast,yaw);mast.mood='busy';mast.drive.visible=false;
  yield*all(ease(mast,'high',height,1.3),ease(mast,'nod',(.95-height)*.55,1.1));
  yield*ease(mast,'reach',.345,.9);yield*wait(.25);
  mast.drive.visible=true;mast.light.material.color.set(0xffa03d);yield*ease(mast,'reach',.1,1.2);
  yield*all(ease(mast,'glance',.5,.4),wait(.9));mast.light.material.color.set(0x3dffa0);yield*wait(.45);
  yield*ease(mast,'glance',0,.3);yield*ease(mast,'reach',.345,1);yield*wait(.2);mast.drive.visible=false;
  mast.mood='happy';yield*all(ease(mast,'reach',.06,.8),ease(mast,'nod',0,.8));yield*wait(.35);mast.mood='calm';
  return front;
 };
 const settle=()=>all(ease(mast,'high',.6,.9),ease(mast,'nod',0,.5));

 // layouts: wide has the racks on the right, slim (phones) looks at the desk from the left
 const wide={
  right:V(3.5,-3.25),left:V(-3.45,-2.95),behind:()=>rack(-.35,-1.1),
  jobs:{
   // Mast keeps to the right of the scene
   *service(){
    const a=rack(.33,.8),b=rack(-.33,.8);enter(mast,wide.right,a);
    yield*drive(mast,V(2.55,-3.35),rack(.33,1.05),a);yield*swap(.33,.98);yield*settle();
    yield*face2(mast,aimAt(mast,b));yield*drive(mast,b);yield*swap(-.33,.72);yield*settle();
    yield*drive(mast,V(1.8,-3.95),V(2.55,-3.25),wide.right);
   },
   *check(){
    const b=rack(-.33,.8);enter(mast,wide.right,b);yield*drive(mast,V(2.4,-3.2),V(1.8,-3.95),b);
    yield*swap(-.33,1.02);yield*settle();yield*face2(mast,aimAt(mast,V(.2,3)));yield*wait(.5);mast.mood='happy';yield*ease(mast,'nod',.16,.3);yield*ease(mast,'nod',0,.3);yield*wait(.7);mast.mood='calm';
    yield*drive(mast,V(1.8,-3.95),V(2.55,-3.25),wide.right);
   },
   // Bolt comes and goes on the left or through the gap behind the racks
   *deliver(){
    load('blade');enter(bolt,wide.left,V(0,-2.9));
    yield*drive(bolt,V(-1.6,-2.75),V(0,-2.75),V(1.02,-3.35));yield*face2(bolt,aimAt(bolt,rack(-.33,.4)));yield*look(bolt);
    yield*drive(bolt,V(.72,-4.2),V(.72,-5.1),V(.78,-5.7),V(1.25,-6.3),wide.behind());
   },
   *peek(){
    load('box');enter(bolt,wide.behind(),V(1.25,-6.3));
    yield*drive(bolt,V(1.25,-6.3),V(.78,-5.7),V(.72,-5.1),V(.74,-4.2),V(1.12,-2.95));
    yield*face2(bolt,aimAt(bolt,V(.1,3)));yield*all(ease(bolt,'nod',-.2,.5),wait(1.2));bolt.mood='happy';yield*wait(1.1);bolt.mood='calm';yield*ease(bolt,'nod',0,.3);
    yield*drive(bolt,V(0,-2.8),V(-1.6,-2.75),wide.left);
   },
   *coffee(){
    load('mug');enter(bolt,wide.behind(),V(1.25,-6.3));
    yield*drive(bolt,V(1.25,-6.3),V(.78,-5.7),V(.72,-5.1),V(.74,-4.2),V(0,-2.9),V(-1.55,-2.8));yield*face2(bolt,aimAt(bolt,deskAt(.1,0)));yield*look(bolt);bolt.mood='happy';yield*wait(.9);bolt.mood='calm';
    yield*drive(bolt,V(-2.3,-2.7),wide.left);
   },
   // Pip looks at the monitors, crosses behind him and reads the top of the racks
   *patrol(){
    const a=at(V(-3.7,-4.4),2.05);enter(pip,a,V(0,-4));
    yield*fly(pip,at(V(-2.6,-4),1.78),at(deskAt(.35,1),1.72));yield*face2(pip,aimAt(pip,deskAt(-.1,0)));pip.mood='busy';yield*all(ease(pip,'nod',.3,.5),wait(1.6));pip.mood='calm';yield*ease(pip,'nod',0,.4);
    yield*fly(pip,at(V(0,-3.7),1.95),at(V(1.12,-4.05),1.9));yield*face2(pip,aimAt(pip,rack(-.33,0)));pip.mood='busy';yield*ease(pip,'nod',.35,1.1);yield*wait(.7);pip.mood='happy';yield*ease(pip,'nod',0,.5);yield*face2(pip,aimAt(pip,V(0,3)));yield*wait(1);pip.mood='calm';
    yield*fly(pip,at(V(1.9,-3.5),2.1),at(V(3.6,-3.9),2.5));
   }
  }
 };
 const phone={
  right:()=>rack(1.5,1.2),
  jobs:{
   *service(){
    const a=rack(-.08,.8);enter(mast,phone.right(),a);yield*drive(mast,rack(.7,1.15),a);yield*swap(-.08,1.02);yield*settle();
    yield*face2(mast,aimAt(mast,V(1.2,.7)));mast.mood='happy';yield*wait(1);mast.mood='calm';yield*drive(mast,rack(.7,1.2),phone.right());
   },
   // behind the desk, seen between its legs, then out past the racks
   *deliver(){
    load('blade');enter(bolt,deskAt(-1.8,-.95),deskAt(0,-.95));
    yield*drive(bolt,deskAt(-.9,-.82),deskAt(.5,-.9),deskAt(1.2,-.62),deskAt(1.36,-.3),rack(.1,.98));yield*face2(bolt,aimAt(bolt,rack(-.1,0)));yield*look(bolt);yield*drive(bolt,rack(.7,1.2),phone.right());
   },
   *peek(){
    load('box');enter(bolt,phone.right(),rack(0,1.2));yield*drive(bolt,rack(.75,1.15),rack(.12,.98));
    yield*face2(bolt,aimAt(bolt,V(1.2,.7)));yield*all(ease(bolt,'nod',-.2,.5),wait(1.1));bolt.mood='happy';yield*wait(1.1);bolt.mood='calm';yield*ease(bolt,'nod',0,.3);yield*drive(bolt,rack(.7,1.2),phone.right());
   },
   *patrol(){
    enter(pip,at(deskAt(-2.3,-.5),1.9),deskAt(0,-.3));
    yield*fly(pip,at(deskAt(-1.2,-.1),1.72),at(deskAt(-.45,.15),1.66));yield*face2(pip,aimAt(pip,V(1.2,.7)));pip.mood='happy';yield*wait(1.3);pip.mood='calm';
    yield*fly(pip,at(deskAt(.1,.1),1.78),at(deskAt(.75,.25),1.72));yield*face2(pip,aimAt(pip,rack(0,0)));pip.mood='busy';yield*ease(pip,'nod',.3,.9);yield*wait(.8);pip.mood='calm';yield*ease(pip,'nod',0,.4);
    yield*fly(pip,at(rack(.3,1.5),1.85),at(rack(1.7,1.4),2.1));
   }
  }
 };
 const look=function*(r){yield*wait(.25);yield*ease(r,'nod',-.3,.4);yield*wait(.35);yield*ease(r,'glance',.7,.3);yield*wait(.35);yield*ease(r,'glance',-.7,.45);yield*wait(.35);yield*all(ease(r,'glance',0,.3),ease(r,'nod',0,.4))};

 /* now and then somebody comes in, and never the same job twice in a row */
 let next=2.2,pair=false,lastJob='',idle=true;const cam=new THREE.Frustum(),mx=new THREE.Matrix4(),ball=new THREE.Sphere();
 const who=j=>j==='patrol'?pip:/service|check/.test(j)?mast:bolt,finish=r=>{r.task=null;r.root.visible=false};
 const run=job=>{const r=who(job);if(r.task)return false;r.task=(slim?phone:wide).jobs[job]();r.job=job;lastJob=job;return true};
 // Franklin starts moving: whoever is out there hurries off, on the side it is nearest to
 const leave=function*(r){
  r.hurry=true;r.mood='calm';if(r===pip){const p=pip.root.position;yield*fly(pip,new THREE.Vector3(p.x+(p.x<0?-.5:.5),2.7,p.z-.3),new THREE.Vector3(p.x+(p.x<0?-1.4:1.4),4.4,p.z-.6));return}if(r===mast){mast.drive.visible=false;mast.reach=Math.min(mast.reach,.12)}
  if(slim)yield*drive(r,phone.right());else if(r.root.position.x<-.9)yield*drive(r,wide.left);else if(r.root.position.z<-5.3)yield*drive(r,wide.behind());else yield*drive(r,wide.right);
 };
 const pose=(r,dt)=>{
  r.time+=dt;const p=r.root;p.rotation.y=r.yaw;
  r.wheels.forEach((w,i)=>{w.rotation.x=r.spin+(w.position.x<0?1:-1)*r.turned});
  r.body.rotation.x=-r.lean;r.body.position.y=.0016*Math.sin(r.time*31)*Math.min(1,Math.abs(r.lean)*40+.25*(r.task?1:0));
  r.head.rotation.set(r.nod+.018*Math.sin(r.time*1.7),r.glance*.55+.05*Math.sin(r.time*.9),.03*Math.sin(r.time*1.3));
  r.eyes(dt,r.mood,r.glance);r.tip.material.color.setHSL(.05,1,.35+.25*(Math.sin(r.time*4)>.2));
  if(r===pip){
   pip.fans[0].rotation.y+=dt*47;pip.fans[1].rotation.y-=dt*47;
   pip.body.position.set(.012*Math.sin(r.time*1.3),.022*Math.sin(r.time*2.1)+.008*Math.sin(r.time*4.7),0);pip.body.rotation.set(pip.tilt,0,pip.bank+.03*Math.sin(r.time*1.6));pip.head.rotation.x-=pip.tilt*.6;
  }
  if(r===mast){
   mast.lift.position.y=mast.high;mast.strip.scale.y=mast.mood==='busy'?.55+.45*Math.sin(r.time*5):1;const f=Math.acos(clamp(mast.reach/(2*LINK),0,1));
   mast.arm[0].rotation.y=f;mast.arm[1].rotation.y=-2*f;mast.arm[2].rotation.y=f;
  }
 };
 for(const r of team)r.turned=0;
 const step=(dt,calm,camera)=>{
  if(calm!==idle){idle=calm;next=2.5+Math.random()*3;pair=false;if(!calm)for(const r of team)if(r.task)r.task=leave(r)}
  const out=team.filter(r=>r.task);
  // mostly one at a time with a pause in between, sometimes two together
  if(calm&&(!out.length||pair)&&(next-=dt)<0){
   const jobs=Object.keys((slim?phone:wide).jobs).filter(j=>j!==lastJob&&!who(j).task&&(!slim||!out.length||(who(j)===pip)!==(out[0]===pip)));
   if(out.length<2&&jobs.length)run(jobs[Math.floor(Math.random()*jobs.length)]);
   pair=!out.length&&Math.random()<.4;next=pair?2+Math.random()*4:6+Math.random()*8;
  }
  for(const r of team){
   if(!r.task)continue;
   if(r.task.next(dt).done){finish(r);continue}
   r.turned+=r.roll/r.radius;r.roll=0;
   if(r.hurry){camera.updateMatrixWorld();cam.setFromProjectionMatrix(mx.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));ball.set(r.root.position.clone().setY(.6),.8);if(!cam.intersectsSphere(ball)){finish(r);continue}}
   pose(r,dt);
  }
 };
 let warmed=false;
 const warm=()=>{
  if(warmed)return;warmed=true;
  const set=on=>{for(const r of team){if(!r.task)r.root.visible=on;r.root.traverse(o=>{o.frustumCulled=!on})}load(on?null:'box');if(on)for(const k in bolt.cargo)bolt.cargo[k].visible=true};
  set(true);return()=>set(false);
 };
 return {step,run,crew,warm,layout(narrow){if(narrow!==slim||!racks.parent){slim=narrow;for(const r of team)finish(r)}desk.updateWorldMatrix(true,false);racks.updateWorldMatrix(true,false)},get busy(){return team.some(r=>r.task)}};
}
