/* Franklin's avatar on a small stage. Loaded only when its section comes near (see index.html). */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {screens} from './screens.js?v=6';
import {makeChair} from './chair.js?v=5';
import {idle,rackActivity} from './activity.js';
import {makeRobots} from './robots.js?v=3';
import {makeHandoff} from './handoff.js?v=26';

const HERE=new URL('.',import.meta.url).href;
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const mouse=matchMedia('(hover: hover) and (pointer: fine)').matches;

export async function start(stage){
 const canvas=stage.querySelector('canvas');
 // The desk, sun and floor never move: they are drawn once onto this canvas, behind the live one.
 const backdrop=document.createElement('canvas'),paint=backdrop.getContext('2d');
 backdrop.setAttribute('aria-hidden','true');canvas.before(backdrop);
 const R=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
 R.toneMapping=THREE.NeutralToneMapping;R.toneMappingExposure=1;
 R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(22,1,.1,60);
 const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.52;
 const light=(c,i,x,y,z)=>{const l=new THREE.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l,l.target);return l};
 scene.add(new THREE.HemisphereLight(0xffffff,0xb9b4ac,.6));
 const key=light(0xfff4ea,2.65,-3.4,4.3,3.2);light(0xe2edff,.73,3.5,1.4,3.6);light(0xfff5eb,2.35,2.6,1.8,-3);light(0xff976b,1.16,-3,.5,-2.4);
 key.castShadow=true;key.shadow.radius=7;key.shadow.bias=-.0004;key.shadow.normalBias=.006;
 const WIDE={left:-5.6,right:3,top:4.2,bottom:-1.8,near:.5,far:16};

 /* set: paper plinth, orange sun, shadow on the floor */
 const set=new THREE.Group();scene.add(set);
 const PLINTH=.16,prof=[[0,0],[1.02,0],[1.05,.03],[1.05,PLINTH-.03],[1.02,PLINTH],[0,PLINTH]].map(p=>new THREE.Vector2(...p));
 const plinth=new THREE.Mesh(new THREE.LatheGeometry(prof,96),new THREE.MeshStandardMaterial({color:0xdedbd4,roughness:.7,envMapIntensity:.4}));plinth.position.y=-PLINTH;plinth.receiveShadow=plinth.castShadow=true;
 const sun=new THREE.Mesh(new THREE.SphereGeometry(.74,64,48),new THREE.MeshStandardMaterial({color:0xff4a10,roughness:.6,envMapIntensity:.25}));sun.position.set(-.62,1.6,-1.7);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(30,30),new THREE.ShadowMaterial({opacity:.28}));floor.rotation.x=-Math.PI/2;floor.position.y=-PLINTH;floor.receiveShadow=true;
 set.add(plinth,sun,floor);

 const draco=new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/');
 const loader=new GLTFLoader().setDRACOLoader(draco);
 const [g,station,rackModel]=await Promise.all([
  loader.loadAsync(HERE+'avatar.glb?v=mustache1'),
  loader.loadAsync(HERE+'workstation.glb?v=cables1').catch(e=>console.warn('Workstation unavailable',e)),
  loader.loadAsync(HERE+'servers.glb').catch(e=>console.warn('Servers unavailable',e))
 ]);
 const racks=rackModel?.scene;
 const model=g.scene,bones={},desk=station?.scene;let hips,lens,wall,chair,monitors;
 if(desk){
  desk.traverse(o=>{
   if(!o.isMesh)return;
   o.castShadow=true;
   o.receiveShadow=!o.material.emissiveMap;
   for(const k of ['map','emissiveMap'])if(o.material[k])o.material[k].anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
   if(o.material.emissiveMap)monitors=o;
   if(o.material.emissiveMap&&!still)try{wall=screens(o)}catch(e){console.warn('Screens stay still',e)}
  });
  set.add(desk);
  if(racks){
   racks.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
   set.add(racks);
  }
  chair=makeChair();scene.add(chair);
  plinth.material.color.set(0xc4c0b8);
 }
 model.traverse(o=>{
  if(o.isMesh){o.frustumCulled=false;o.castShadow=o.receiveShadow=true;for(const k of ['map','normalMap','roughnessMap'])if(o.material[k])o.material[k].anisotropy=R.capabilities.getMaxAnisotropy();if(/glasses_1/.test(o.material.name))lens=o}
  if(o.isMesh && o.material.name.startsWith('avaturn_hair_')){
   // Add volume above the hairline while keeping the roots around the ears fixed.
   const geo=o.geometry,p=geo.attributes.position;
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const crown=THREE.MathUtils.smoothstep(y,1.64,1.86);
    p.setXYZ(i,x*(1+.075*crown),y+.012*crown*crown,z+(z+.04)*.05*crown);
   }
   geo.computeVertexNormals();
  }
  if(o.isBone){if(['Head','Neck','Spine1','Spine2','LeftArm','LeftForeArm','LeftHand'].includes(o.name))bones[o.name]=o;if(o.name==='Hips')hips=o}
 });
 scene.add(model);
 // The Blender pose is grounded at y=0. Measure its height before adding the prop.
 const mixer=new THREE.AnimationMixer(model);
 mixer.clipAction(g.animations[0]).play();
 mixer.update(0);
 model.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(model,true);
 const tall=bounds.max.y-bounds.min.y;
 model.position.y=-bounds.min.y;
 hunch(model,g.animations[0]);
 const laptop=makeLaptop(bones.LeftHand);
 const readout=lens&&glasses(lens);
 // Refresh the skin on every frame. Three only does it along with the shadows, which are drawn every
 // second frame, so his head jumped back and forth between two poses.
 const skins=new Set();model.traverse(o=>{if(o.isSkinnedMesh)skins.add(o.skeleton)});
 const show=()=>{model.updateMatrixWorld(true);for(const s of skins)s.update();R.render(scene,camera)};

 // The clip transfers weight through the legs while both feet stay planted.
 const base={};
 for(const n in bones)base[n]=bones[n].quaternion.clone();
 const hw=hips.getWorldPosition(new THREE.Vector3());
 set.position.x=hw.x;
 key.target.position.x=hw.x-(desk ? .86 : 0);
 key.position.x=key.target.position.x-3.4;
 const home={at:new THREE.Vector3(),to:new THREE.Vector3()};
 let act=null;
 const narrow=()=>stage.clientWidth/stage.clientHeight<1.1;
 const size=()=>{
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h)return;
  camera.aspect=w/h;
  const slim=camera.aspect<1.1;
  const x=hw.x;
  let y=tall*(slim?.52:.7),height=tall*(slim?1.18:.84),pitch=.05;
  if(desk){
   // Franklin stands in the centre, framed from the thighs up. The desk sits well
   // behind him at the far left; portrait crops its outer edge.
   desk.position.set(slim ? -1.27 : -1.84,0,slim ? -5.2 : -4.5);
   desk.rotation.y=THREE.MathUtils.degToRad(slim ? 66 : 44);
   sun.position.set(slim ? .55 : .8,slim ? 1.85 : 1.75,slim ? -6.8 : -6.6);
   sun.scale.setScalar(slim ? 1.5 : 1.8);
   plinth.position.set(0,-PLINTH,-2.6);
   plinth.scale.set(slim ? 2.6 : 3.6,1,4.2);
   if(racks){
    // The phone camera faces the workstation from the left.
    racks.position.set(slim ? -.58 : 2.05,0,slim ? -7.3 : -5.15);
    racks.rotation.y=THREE.MathUtils.degToRad(slim ? -6 : -36);
    sun.position.z=slim ? -9.45 : -6.95;
    plinth.scale.set(slim ? 3.4 : 4.35,1,slim ? 6.2 : 4.6);
   }
   y=slim ? 1.25 : 1.32;
   height=slim ? 1.42 : 1.24;
   pitch=slim ? .07 : .08;
  }
  const d=height/2/Math.tan(camera.fov*Math.PI/360);
  home.at.set(x,y+d*pitch,d);home.to.set(x,y,0);
  if(desk){
   // the chair waits at the desk, turned a little to one side
   desk.updateWorldMatrix(true,false);
   Object.assign(chair.userData,{park:desk.localToWorld(new THREE.Vector3(-.03,0,1.12)),yaw:desk.rotation.y+Math.PI+.96,show:[1.05,.67]});
   if(!act){chair.position.copy(chair.userData.park);chair.userData.seat.rotation.y=chair.userData.yaw}
   act?.replan();
  }
  if(!act){camera.position.copy(home.at);camera.lookAt(home.to)}
  camera.updateProjectionMatrix();
  stale=true;
  if(up){crew?.layout(slim);post()}
 };
 // On phones he waits at the desk, already working. On wider screens he stands in front of it.
 let moves=null,up=false;
 const post=()=>{if(!desk)return;if(narrow()){if(act)return;if(moves)perform(true);else fetchMoves().then(post,()=>{})}else if(act?.waiting)act.stop()};

 /* Layer 0 is the still set, layer 1 is what moves: Franklin and the screens. */
 const LIVE=1,masks=[];
 const activity=racks&&!still?rackActivity(racks,LIVE):null;
 // Two robots tend the racks while he idles.
 const crew=racks&&!still?makeRobots(scene,LIVE,{racks,desk}):null;crew?.layout(narrow());
 model.traverse(o=>o.layers.set(LIVE));
 scene.traverse(o=>{if(o.isLight)o.layers.enable(LIVE)});
 if(desk){
  const hide=new THREE.MeshBasicMaterial({colorWrite:false,side:THREE.DoubleSide}),parts=[];
  for(const thing of [desk,chair,racks])thing?.traverse(o=>{if(o.isMesh)parts.push(o)});
  for(const o of parts){
   if(o.material.emissiveMap){o.layers.set(LIVE);continue}
   // An invisible copy hides whatever is behind it, so the still layer shows through there.
   const m=new THREE.Mesh(o.geometry,hide);m.layers.set(LIVE);m.renderOrder=-1;o.add(m);masks.push(m);
  }
 }
 const shadow=(size,box)=>{
  key.shadow.mapSize.set(size,size);key.shadow.map?.dispose();key.shadow.map=null;
  Object.assign(key.shadow.camera,box);key.shadow.camera.updateProjectionMatrix();
  R.shadowMap.needsUpdate=true;
 };
 const best=()=>Math.min(Math.max(devicePixelRatio||1,1.35),2);
 let stale=true,ratio=best();
 const fit=()=>{R.setPixelRatio(ratio);R.setSize(stage.clientWidth,stage.clientHeight,false)};
 const bake=(pad=.15)=>{
  if(!stage.clientWidth||!stage.clientHeight)return;
  stale=false;
  const keep=ratio;ratio=best();fit();masks.forEach(m=>m.visible=true);backdrop.style.visibility='';
  // One pass with everything makes the full shadows, the next keeps them but leaves out what moves.
  // The first pass is never seen, so the robots are drawn in it once: nobody stutters into view later.
  const warm=crew?.warm();
  shadow(2048,WIDE);camera.layers.enableAll();R.render(scene,camera);
  warm?.();
  camera.layers.set(0);R.render(scene,camera);
  backdrop.width=canvas.width;backdrop.height=canvas.height;paint.drawImage(canvas,0,0);
  // From here the shadow only has to cover Franklin, so a small map has the same detail.
  model.traverse(o=>{if(o.isSkinnedMesh)o.computeBoundingBox()});
  const b=new THREE.Box3().setFromObject(model).applyMatrix4(key.shadow.camera.matrixWorldInverse);
  shadow(pad>.2?1024:512,{left:b.min.x-pad,right:b.max.x+pad,bottom:b.min.y-pad,top:b.max.y+pad});
  camera.layers.set(LIVE);ratio=keep;fit();
 };
 new ResizeObserver(size).observe(stage);size();

 // Follow the pointer across the page, keeping the gaze relative to Franklin.
 let px=0,py=0,lx=0,ly=0,chest=0,tracking=false;
 let pointerX=0,pointerY=0,gazeDirty=false,quiet=0;
 if(mouse&&!still){
  const reset=()=>{tracking=false};
  const update=()=>{gazeDirty=true};
  window.addEventListener('pointermove',e=>{
   if(e.pointerType==='touch')return;
   pointerX=e.clientX;pointerY=e.clientY;
   tracking=true;gazeDirty=true;quiet=0;
  },{capture:true,passive:true});
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',update);
  document.documentElement.addEventListener('pointerleave',reset);
  window.addEventListener('blur',reset);
 }
 let seen=true;new IntersectionObserver(e=>{seen=e[0].isIntersecting}).observe(stage);

 const clock=new THREE.Clock(),q=new THREE.Quaternion(),eu=new THREE.Euler();
 let t=0,frame=0,drawn=0,last=0,slow=0,count=0;
 const draw=now=>{
  const gap=now-last;last=now;
  if(!seen)return;
  // When the page itself falls behind, the live layer drops some resolution. The backdrop stays sharp.
  if(gap<250){
   slow+=gap;
   if(++count===40){
    const low=Math.max(1,(devicePixelRatio||1)*.65);
    if(slow/count>22&&ratio>low)ratio=Math.max(low,ratio*.8);
    slow=count=0;
   }
  }
  // 30 frames a second is enough for a sway, and leaves room for the rest of the page. Walking needs them all.
  if(now-drawn<(act&&!act.calm?11:29))return;
  drawn=now;
  // Resizing clears the canvas. Only do it when this frame will repaint it.
  if(R.getPixelRatio()!==ratio)fit();
  const dt=Math.min(clock.getDelta(),.08);
  quiet+=dt;
  activity?.(dt);
  crew?.step(dt,!act||act.idle,camera);
  if(tracking&&gazeDirty){
   const r=stage.getBoundingClientRect();
   if(!r.width||!r.height)return;
   // Limit the turn when the cursor is far above or beside the stage.
   px=THREE.MathUtils.clamp(((pointerX-r.left)/r.width-.5)*2,-1.3,1.3);
   py=THREE.MathUtils.clamp(((pointerY-r.top)/r.height-.3)*1.6,-1,1.25);
   gazeDirty=false;
  }
  if(act){act.frame(dt);return}
  if(stale)bake();
  readout&&readout(still?0:dt);
  if(!still)wall?.(dt);
  breathe(dt);
  if(frame++%2===0)R.shadowMap.needsUpdate=true;
  show()};
 // Standing idle: breathing, small shifts of weight, and a gaze that wanders or follows the pointer.
 function breathe(dt){
  if(!still){
   t+=dt;
   mixer.update(dt);
  }
  for(const n in base)bones[n].quaternion.copy(base[n]);
  const motion=idle(t);
  // Look away briefly if the pointer rests, then return to it.
  const glance=Math.sin(t*.72+.49*Math.sin(t*.35));
  const free=tracking?motion.glance*THREE.MathUtils.smootherstep(quiet,3,5):1;
  const targetX=still?0:THREE.MathUtils.lerp(px,.22*glance**5+motion.horizontal,free);
  const targetY=still?0:THREE.MathUtils.lerp(py,.075*Math.sin(.85*t)-.018+motion.vertical,free);
  const follow=1-Math.exp(-dt*(tracking?5.6:3.8));
  lx+=(targetX-lx)*follow;
  ly+=(targetY-ly)*follow;
  chest+=(lx-chest)*(1-Math.exp(-dt*2.1));

  // Let the chest follow the gaze more slowly. The neck compensates for
  // ribcage movement, keeping the head steady and the hands near the hips.
  const phase=1.41*t+.21*Math.sin(t*.37);
  const breath=still?0:.012*(Math.sin(phase)+.17*Math.sin(2*phase));
  const sway=still?0:.011*Math.sin(t*.64)*Math.sin(t*.31)+motion.shift;
  const twist=chest*.022;
  const add=(n,x,y,z)=>bones[n].quaternion.multiply(q.setFromEuler(eu.set(x,y,z)));
  add('Spine1',-breath*.55,twist,sway);
  add('Spine2',-breath*.85,twist,-sway*.45);
  add('Neck',ly*.14+breath*.8,lx*.24,-sway*.45);
  add('Head',ly*.23+breath*.43,lx*.39,-lx*.045);
  add('LeftArm',-.045*motion.grip,0,.035*motion.grip);
  add('LeftForeArm',-.13*motion.grip,.03*motion.grip,0);
  add('LeftHand',.07*motion.grip,0,.025*motion.grip);
 }
 R.setAnimationLoop(draw);

 /* "Make me a website". On wide screens the movement code is only fetched when somebody asks for it. */
 let handoff,working=null,job='site';
 const fetchMoves=async()=>moves||(moves=await import('./build.js?v=31'));
 // kind: 'site' for a website, 'flow' for an automation
 async function build(tell,kind='site'){
  if(!desk)return;
  await fetchMoves();
  job=kind;
  if(act?.waiting)act.begin(tell);else if(!act)perform(false,tell);
 }
 // From the finished job he turns back to the desk and starts the next one.
 function next(tell,kind){
  if(act?.next)act.next(tell,kind);else return build(tell,kind);
 }
 async function hire(tell){
  if(!desk)return;
  await fetchMoves();
  R.localClippingEnabled=true;
  handoff??=makeHandoff(stage,scene,camera,LIVE);
  const mode=act?.waiting?'swivel':act?'seated':'standing';
  const since=act?.at;
  act?.stop(false);
  perform(false,tell,mode,since);
 }
 // Hire can start at the desk, after the demo, or in the standing pose.
 function perform(seated,tell,presentation=null,since=0){
  const B=moves;
  if(!wall&&monitors)try{wall=screens(monitors,still)}catch(e){console.warn('Screens stay still',e)}
  const actor=B.rig(model);
  model.updateMatrixWorld(true);
  const rest=actor.save(),yawOf=n=>{const d=new THREE.Vector3(0,0,1).applyQuaternion(actor.bones[n].getWorldQuaternion(new THREE.Quaternion()).multiply(actor.Q[n].clone().invert()));return Math.atan2(d.x,d.z)};
  const first=Object.fromEntries([['L','LeftFoot'],['R','RightFoot']].map(([k,n])=>[k,{at:actor.bones[n].getWorldPosition(new THREE.Vector3()).setY(0),y:yawOf(n)}]));
  const grip={at:laptop.position.clone(),turn:laptop.quaternion.clone(),by:laptop.parent};
  const cam={at:new THREE.Vector3(),to:new THREE.Vector3()},ss=(t,a,b)=>THREE.MathUtils.smootherstep(t,a,b);
  let S,t=0,phase='',whole=null,begun=null,elapsed=0;
  const standing=presentation==='standing',swivel=presentation==='swivel';
  // Seated, his hand first has to get from the desk to the pocket.
  const early=standing?0:.8,startGesture=swivel?B.TURN-.8:0,shown=startGesture+early+1.75;
  const ARM=/^Right(Shoulder|Arm|ForeArm|Hand)/;
  let putting=null,gaze=0,ease=0;
  // settled: the moment he finished turning to the visitor. returning: the job he is turning back for.
  let settled=presentation==='seated'?since-.2:null,returning=null,scanned=null;
  const spot=(x,y,z)=>desk.localToWorld(new THREE.Vector3(x,y,z));
  const replan=()=>{
   S=B.plan(desk,chair,0,new THREE.Vector3(rest.hips.x,0,rest.hips.z));
   S.keys=spot(-.1,.785,.2);
   // Keep the forearm supported on the desk as his shoulder drops.
   const along=(x,y,z)=>spot(x,y,z).sub(spot(0,0,0));
   S.arm={hand:spot(.61,.795,.33),fingers:along(-1,-.12,.12),elbow:along(.22,-.38,-.62)};
   const slim=camera.aspect<1.1;
   S.walkTo=spot(.1,.92,.75);
   S.workAt=slim?spot(-4.35,1.7,4.7):spot(1.5,1.72,3.5);S.workTo=slim?spot(-.14,.97,.2):spot(.12,1.1,.1);
   S.showAt=slim?spot(-.05,1.6,8.6):spot(-.1,1.4,5.7);S.showTo=slim?spot(.27,.93,.3):spot(.24,.66,.2);
   // On phones he swivels on the spot, toward the camera where it already is.
   if(swivel){S.showAt=S.workAt;S.showTo=S.workTo;S.show.copy(spot(-.02,0,.84)).setY(S.work.y);S.lap=true}
   const c=S.showAt.clone().sub(S.show);S.showYaw=Math.atan2(c.x,c.z)-.55;S.showYaw+=Math.round((S.workYaw+2-S.showYaw)/(Math.PI*2))*Math.PI*2;
   if(seated||begun!==null){S.from=begun??1e6;S.done=begun===null?1e6:begun+B.TYPING+.3;S.end=S.done+B.TURN}
   if(settled!==null){S.end=settled;S.done=settled-B.TURN;S.from=-Infinity}
   // He turns away from the exact moment of typing he was in, and comes back to it.
   if(swivel){S.done=since;S.end=S.done+B.TURN;S.from=Infinity}
   if(!whole)whole=null;
   if(act)fit();
  };
  replan();if(seated){t=working??S.ready+1;working=null}
  const say=p=>{if(p!==phase){phase=p;tell?.(p)}};
  const pose=()=>{
   const c=S.showAt.clone().sub(S.show),look={yaw:Math.atan2(c.x,c.z)+(tracking?px*.22:.04*Math.sin(t*.5)),pitch:tracking?py*.1:0};
   if(seated&&!still)look.scan=idle(t).scan*(scanned===null?1:1-ss(t,scanned,scanned+.45));
   if(swivel&&!still)look.scan=idle(S.done).scan*(1-ss(t,S.done,S.done+.5));
   if(presentation){look.yaw=THREE.MathUtils.lerp(look.yaw,Math.atan2(c.x,c.z)-.07,gaze);look.pitch=THREE.MathUtils.lerp(look.pitch,-.035,gaze)}
   const p=B.poseAt(t,S,rest,look,first),body=ss(t,.02,.42),arm=ss(t,.2,.85),fingers=ss(t,S.put-.05,S.put+.25);
   actor.pose(p,rest,n=>/^LeftHand./.test(n)?fingers:/^Left(Shoulder|Arm|ForeArm|Hand)/.test(n)?arm:body);
   chair.position.copy(p.chair.at);chair.userData.seat.rotation.y=p.chair.yaw;
   // The laptop leaves his hand for the top of the network switch.
   const lay=ss(t,S.arrive-.1,S.put-.05);
   if(lay>0){
    const hand=actor.bones.LeftHand;hand.updateWorldMatrix(true,false);
    if(laptop.parent!==scene)scene.add(laptop);
    laptop.position.copy(grip.at).applyMatrix4(hand.matrixWorld).lerp(S.rest.at,lay);
    laptop.quaternion.copy(hand.getWorldQuaternion(new THREE.Quaternion())).multiply(grip.turn).slerp(S.rest.turn,lay);
   }
   const a=ss(t,.35,S.arrive),b=ss(t,S.arrive-.42,S.ready+.42),d=ss(t,S.done+.1,S.end);
   cam.at.copy(home.at).lerp(S.workAt,b*.999).lerp(S.showAt,d);
   cam.to.copy(home.to).lerp(S.walkTo,a).lerp(S.workTo,b).lerp(S.showTo,d);
   // Leave headroom during the last step and follow the descent into the seat.
   cam.to.y+=.115*ss(t,S.arrive,S.leave)*(1-ss(t,S.sit,S.sat+.24));
   camera.position.copy(cam.at);camera.lookAt(cam.to);
   if(!swivel)wall?.build?.(t<S.from?0:THREE.MathUtils.clamp((t-S.from)/(B.TYPING+.2),0,1),job);
  };
  const gestureAt=()=>putting?putting.u-putting.t:elapsed-startGesture-early;
  const nodAt=u=>ss(u,1,1.32)-ss(u,1.32,1.71);
  // On phones the chair turns out and, when he is done, back. In between he drifts slowly around the last pose.
  const turnAt=()=>putting?Math.max(0,startGesture+early+gestureAt()+putting.extra*(1-ss(putting.t,0,1.2))):Math.min(elapsed,shown)+1.2*(1-Math.cos(.7*Math.max(0,elapsed-shown)));
  const present=dt=>{
   // Putting it back plays the same gesture backwards.
   const u=gestureAt();
   const settle=ss(u,.06,1.45),lift=standing?ss(u,.3,1.02):ss(u,-.75,.12),reach=ss(u,.72,1.45);
   const hold=standing?ss(u,0,.48):ss(u,-.78,-.2),out=standing?ss(u,.26,.78):ss(u,.1,.55),stow=standing?0:1-ss(u,.35,.95);
   gaze=ss(u,-early,.4);
   // Seated, the hand travels up and over his thigh on its way to the pocket.
   S.rise=standing?0:Math.sin(Math.PI*lift);
   const glance=ss(u,0,.5)-ss(u,.52,1.18);
   const nod=putting?putting.nod*(1-ss(putting.t,0,.4)):nodAt(u);
   const c=S.showAt.clone().sub(S.show);
   const yaw=standing?0:Math.atan2(c.x,c.z);
   if(standing){
    // Only the arm he uses starts over. The idle clip owns the hips and legs, and it skips a write when a
    // value has not changed, so resetting those made the whole body jump for a frame.
    actor.load(rest,ARM);
    breathe(dt);
    const angle=-.2*glance+.085*settle;
    bones.Spine1.rotateY(angle*.4);
    bones.Spine2.rotateY(angle*.6);
    camera.position.copy(home.at);camera.lookAt(home.to);
   }else{
    t=swivel?S.done+turnAt():since+elapsed;
    pose();
   }
   bones.Head.rotateY(-.44*glance+(standing ? -.06*settle : 0));
   bones.Head.rotateX(.16*glance+.105*nod);
   // While he holds it out: the arm floats with his breath, the roll tips a little, and now and then he offers it again.
   ease+=((!still&&!putting&&u>1.2?1:0)-ease)*(1-Math.exp(-dt*(putting?6:2.4)));
   const e=elapsed,k=(e%6.4-3)/1.5,again=k>0&&k<1?Math.sin(Math.PI*k)**2:0;
   const wave=(rate,phase=0)=>Math.sin(e*rate+phase+.6*Math.sin(e*rate*.37));
   const drift={at:[.012*wave(.83),.011*wave(1.41)+.016*again,.009*wave(.61,1)+.04*again].map(v=>v*ease),tip:ease*(.045*wave(.93)+.13*again),lean:ease*(.06*wave(.7,.5)-.05*again),rise:S.rise};
   bones.Spine2.rotateX(ease*.03*again);
   bones.Head.rotateX(ease*.09*again);bones.Head.rotateZ(ease*.03*wave(.47,2));
   if(!standing){
    const m=idle(e);
    bones.Spine1.rotateZ(ease*.022*wave(.52));bones.Spine2.rotateX(ease*.014*wave(1.41));
    bones.Neck.rotateY(ease*(.17*m.horizontal+.04*wave(.4)));bones.Head.rotateY(ease*(.12*m.horizontal+.04*wave(.4)));bones.Head.rotateX(ease*.2*m.vertical);
   }
   const wrist=actor.offer(yaw,lift,narrow(),reach,hold,stow,drift);
   handoff.update(wrist,out);
   if(u>=.76)say('resume');
  };
  const everything=()=>{shadow(2048,WIDE);masks.forEach(m=>m.visible=false);backdrop.style.visibility='hidden';camera.layers.enableAll()};
  const gesturing=()=>!!presentation&&(!!putting||elapsed<shown);
  act={
   replan,get calm(){return whole===false&&!gesturing()},get waiting(){return seated&&begun===null},get idle(){return seated&&begun===null||standing||swivel},get at(){return t},
   begin(f){tell=f;begun=scanned=t;replan()},
   next(f,kind){
    tell=f;phase='';
    if(still){job=kind;return}
    // Move the end of the turn to now, so playing time backwards turns him to the desk from this exact pose.
    settled=t-.2;returning=kind;replan();
   },
   putBack(done){
    const finish=()=>{
     // After the website demo he stays at the desk with the site on the monitors.
     if(presentation==='seated'){handoff.reset();presentation=putting=null}else{if(swivel)working=S.done;act.stop();if(!act)breathe(0)}
     done();
    };
    if(!presentation||still)return finish();
    tell=null;
    const u=Math.min(gestureAt(),1.45);
    putting={u,t:0,nod:nodAt(gestureAt()),extra:swivel?turnAt()-(startGesture+early+u):0,finish};
   },
   frame(dt){
    if(presentation){
     elapsed=still?shown+1:elapsed+dt;
     if(putting){
      putting.t+=dt*(swivel?1:.8);
      if(gestureAt()<=(swivel?-startGesture-early:-early)){
       const {finish}=putting;finish();
       if(act)act.frame(0);
       return;
      }
     }
     present(dt);
    }else{
     if(returning){
      t-=dt;
      if(t<=S.done){t=S.done;job=returning;returning=settled=null;begun=t;replan()}
     }else if(!still)t+=dt;else if(!act.waiting)t=S.end+.01;
     if(returning)say('back');else if(!act.waiting)say(t<S.sit?'walk':t<S.done?'build':t<S.end?'turn':'done');
     pose();
    }
    readout&&readout(still?0:dt);wall&&wall(still&&act.waiting?0:dt);
    // While only he moves, the set comes from the baked backdrop. Otherwise everything is drawn live.
    const moving=presentation?swivel&&gesturing():!!returning||t<S.end&&(!seated&&begun===null||t>=S.done);
    if(moving&&whole!==true){whole=true;everything()}
    if(!moving&&whole!==false){whole=false;bake(presentation?.5:.15)}
    // A skipped shadow pass projects the previous pose onto the moving body.
    // Keep half-rate shadows for the small motions while typing or resting.
    const traveling=gesturing()||moving&&(t<S.ready+.42||t>=S.done);
    if(frame++%2===0||traveling)R.shadowMap.needsUpdate=true;
    show();
   },
   stop(reset=true){
    act=null;actor.load(rest,standing?ARM:null);
    if(presentation)handoff.reset();
    grip.by.add(laptop);laptop.position.copy(grip.at);laptop.quaternion.copy(grip.turn);laptop.visible=true;
    if(reset){wall?.build?.(null);size()}
   }
  };
 }
 if(desk&&narrow())try{await fetchMoves();post()}catch(e){console.warn('He stands instead',e)}
 up=true;
 return {build,next,hire,putBack:()=>new Promise(done=>act?.putBack?act.putBack(done):done()),stop:()=>act?.stop(),ready:!!desk,get seated(){return !!act?.waiting}};
}

// Franklin stoops a little: rounded upper back, shoulders and head forward.
function hunch(model,clip){
 const bone=n=>model.getObjectByName(n),world=n=>bone(n).getWorldQuaternion(new THREE.Quaternion());
 const aim=(n,q)=>{bone(n).quaternion.copy(bone(n).parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q));bone(n).updateWorldMatrix(false,true)};
 const keep=['Head','LeftArm','RightArm'].map(n=>[n,world(n)]),spine={Spine:-.03,Spine1:.09,Spine2:.17,Neck:.14};
 for(const n in spine)bone(n).rotateX(spine[n]);
 model.updateMatrixWorld(true);
 for(const [n,a] of [['LeftShoulder',-.13],['RightShoulder',.13]])aim(n,new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),a).multiply(world(n)));
 // The shoulders moved forward, so the arms swing back to keep the hand in the pocket and the laptop at the hip.
 const back={LeftArm:.09,RightArm:.13};
 for(const [n,q] of keep)aim(n,new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),back[n]||0).multiply(q));
 // The clip holds these bones still, so its single key takes the new pose.
 for(const n of [...Object.keys(spine),'LeftShoulder','RightShoulder','Head','LeftArm','RightArm']){
  const track=clip.tracks.find(t=>t.name===n+'.quaternion');
  if(track?.values.length===4)bone(n).quaternion.toArray(track.values);
 }
}

// The hand's local Y points along the fingers. The lid rests against the palm.
function makeLaptop(hand){
 const laptop=new THREE.Group();
 hand.add(laptop);
 laptop.position.set(-.046,.012,.029);
 laptop.rotation.set(Math.PI,0,.30);
 const metal=new THREE.MeshStandardMaterial({color:0x353b43,metalness:.48,roughness:.38});
 const trim=new THREE.MeshStandardMaterial({color:0x272b30,metalness:.38,roughness:.48});
 const mark=new THREE.MeshStandardMaterial({color:0xa4aab1,metalness:.6,roughness:.4});
 // Rounded corners have a larger radius than the bevel on the thin shell.
 function panel(mat,w,h,d,z){
  const x=w/2,y=h/2,r=.012;
  const outline=new THREE.Shape();
  outline.moveTo(-x+r,-y);
  outline.lineTo(x-r,-y);outline.quadraticCurveTo(x,-y,x,-y+r);
  outline.lineTo(x,y-r);outline.quadraticCurveTo(x,y,x-r,y);
  outline.lineTo(-x+r,y);outline.quadraticCurveTo(-x,y,-x,y-r);
  outline.lineTo(-x,-y+r);outline.quadraticCurveTo(-x,-y,-x+r,-y);
  const bevel=Math.min(.0007,d*.23);
  const geo=new THREE.ExtrudeGeometry(outline,{depth:d-2*bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:5});
  geo.center();
  if(mat===metal){
   // Satin finish with a soft falloff across the lid.
   const pos=geo.attributes.position,colors=[];
   for(let i=0;i<pos.count;i++){
    const shade=.85+pos.getY(i)*2.1-pos.getX(i)*.82;
    colors.push(shade,shade,shade);
   }
   geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
   mat.vertexColors=true;
  }
  const mesh=new THREE.Mesh(geo,mat);
  mesh.position.z=z;
  laptop.add(mesh);
 }
 function part(mat,w,h,d,x,y,z,r){
  const mesh=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,r),mat);
  if(mat===mark){x-=.128;y+=.08}
  mesh.position.set(x,y,z);
  laptop.add(mesh);
 }
 // Aluminium base, gasket, display, hinge and two ports along the side.
 panel(metal,.332,.222,.011,-.003);
 panel(trim,.330,.220,.0015,.003);
 panel(metal,.332,.222,.0045,.0058);
 part(trim,.252,.005,.009,0,-.109,-.001,.002);
 for(const y of [.064,.082])part(trim,.001,.010,.003,.166,y,-.003,.0004);
 // Inlaid FT monogram.
 part(mark,.004,.024,.0005,-.013,0,.0082,.0002);
 part(mark,.014,.004,.0005,-.008,.010,.0082,.0002);
 part(mark,.011,.004,.0005,-.0095,.0005,.0082,.0002);
 part(mark,.017,.004,.0005,.009,.010,.0082,.0002);
 part(mark,.004,.024,.0005,.009,0,.0082,.0002);
 return laptop;
}

/* the sunglasses: a code feed on one lens, dials on the other. The canvas is 300 units wide across both
   lenses; L and M are the parts of it that stay clear of the frame and the nose bridge */
function glasses(mesh,sharp=2){
 const L={x:20,y:20,w:96},M={x:187,y:20,w:96};
 mesh.updateMatrixWorld(true);
 const pos=mesh.geometry.attributes.position,v=new THREE.Vector3(),pts=[];let x0=1/0,x1=-1/0,y0=1/0,y1=-1/0;
 for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);pts.push(v.x,v.y);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y)}
 const uv=new Float32Array(pos.count*2);for(let i=0;i<pos.count;i++){uv[i*2]=(pts[i*2]-x0)/(x1-x0||1);uv[i*2+1]=(pts[i*2+1]-y0)/(y1-y0||1)}
 mesh.geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
 const W=300,H=Math.max(72,Math.round(W*(y1-y0)/(x1-x0||1))),cv=document.createElement('canvas');cv.width=W*sharp;cv.height=H*sharp;const g=cv.getContext('2d',{willReadFrequently:true});g.scale(sharp,sharp);
 const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;mesh.material=new THREE.MeshPhysicalMaterial({map:tex,roughness:.18,clearcoat:.35,clearcoatRoughness:.14,envMapIntensity:.23,emissiveMap:tex,emissive:0x888888});
 const FEED=['deploy --edge --prod','> build ok','docker ps','> running','n8n run lead-route','> sheet +1 row','curl -I hydrogen.ca','> HTTP/2 200','git push origin main','> main -> main','webflow publish','> live','wg show','> peer ok','nginx -t','> syntax ok'];
 const dials=[['CPU',34],['RAM',62],['GPU',71],['DISK',48],['NET',57]],lines=FEED.slice(0,5);let f=5,typed='',acc=1,step=0;
 return dt=>{acc+=dt;if(acc<.07)return;acc=0;step++;const to=FEED[f%FEED.length];
  if(typed.length<to.length)typed+=to[typed.length];else if(step%6===0){lines.push(typed);typed='';f++;if(lines.length>20)lines.shift()}
  if(step%5===0)for(const [n,by] of [[0,18],[1,3],[2,10],[4,22]])dials[n][1]=Math.max(12,Math.min(95,dials[n][1]+(Math.random()-.5)*by));
  g.fillStyle='#0c0d0f';g.fillRect(0,0,W,H);g.font='600 8px ui-monospace,Consolas,monospace';g.textBaseline='middle';
  lines.slice(-5).concat(typed+(step%2?'_':' ')).forEach((l,i)=>{g.fillStyle=l[0]==='>'?'#ff7a45':'#f7f6f3';g.fillText(l,L.x,L.y+5+i*11,L.w)});
  dials.forEach(([n,x],i)=>{const y=M.y+6+i*13,bx=M.x+27,bw=M.w-27;g.fillStyle='#f7f6f3';g.fillText(n,M.x,y,24);g.fillStyle='rgba(247,246,243,.18)';g.fillRect(bx,y-2.5,bw,4);g.fillStyle='#ff5a1f';g.fillRect(bx,y-2.5,bw*x/100,4)});
  tex.needsUpdate=true};
}
