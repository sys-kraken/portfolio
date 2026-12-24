/* "Make me a website": Franklin walks to the desk, puts the laptop on the network switch, sits, types, and turns round when it is live.
   There is no recorded clip. Feet, hands and hips get targets, and the limbs are solved to reach them. */
import * as THREE from 'three';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),X=V(1),Y=V(0,1),Z=V(0,0,1),RAD=Math.PI/180;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k;
const ease=k=>{k=clamp(k);return k*k*k*(k*(k*6-15)+10)},span=(t,a,b)=>ease((t-a)/(b-a));
const turn=(axis,a)=>new THREE.Quaternion().setFromAxisAngle(axis,a),yawQ=a=>turn(Y,a);
const near=(a,ref)=>a+Math.round((ref-a)/(Math.PI*2))*Math.PI*2;
// a rotation whose Y runs along dir, turned so that its Z leans towards ref
const frame=(dir,ref)=>{const y=dir.clone().normalize(),x=ref.clone().cross(y);if(x.lengthSq()<1e-8)x.set(1,0,0);x.normalize();return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,x.clone().cross(y)))};
const aim=(d0,r0,d,r)=>frame(d,r).multiply(frame(d0,r0).invert());

const FINGERS=['Index','Middle','Ring','Pinky'];
export const TYPING=7.5,TURN=2.3;

// smooth curve through [x,y] keys
const curve=keys=>x=>{
 const n=keys.length;if(x<=keys[0][0])return keys[0][1];if(x>=keys[n-1][0])return keys[n-1][1];
 let i=0;while(x>keys[i+1][0])i++;
 const g=j=>j<=0||j>=n-1?0:(keys[j+1][1]-keys[j-1][1])/(keys[j+1][0]-keys[j-1][0]),[x0,a]=keys[i],[x1,b]=keys[i+1],w=x1-x0,u=(x-x0)/w,u2=u*u,u3=u2*u;
 return a*(2*u3-3*u2+1)+g(i)*w*(u3-2*u2+u)+b*(3*u2-2*u3)+g(i+1)*w*(u3-u2);
};
// the foot in the air, from toe-off to heel strike: pitch, ankle height above the straight line, and progress
const PITCH=curve([[0,.86],[.12,.92],[.32,.64],[.52,.2],[.68,-.04],[.85,-.25],[1,-.34]]);
const LIFT=curve([[0,0],[.18,.038],[.4,.034],[.65,.012],[.85,.004],[1,0]]);
const GLIDE=curve([[0,0],[.15,.09],[.35,.31],[.6,.67],[.8,.9],[1,1]]);
const PUSH=.86,STRIKE=-.34,HEELOFF=.3;

// Seconds relative to the last step. The hips travel back before the weight
// reaches the cushion. The torso stays forward a little longer for balance.
const CONTACT=.54;
const LOWER=curve([[-.18,0],[0,.04],[.18,.28],[.36,.7],[.47,.93],[CONTACT,1.018],[.68,1]]);
const BACK=curve([[-.12,0],[.1,.2],[.29,.63],[.47,.94],[.59,1]]);
const HINGE=curve([[-.22,0],[.03,.23],[.24,.48],[.38,.44],[CONTACT,.28],[.76,.035],[.91,0]]);

// the bones twist with the hinge of the joint, which stays steady even when a thigh points straight at the pole
const hinged=(d0,r0,d,hinge)=>aim(d0,r0,d,d.clone().cross(hinge));
// joint between two bones of length a and b that bends towards pole. It eases into full stretch, so knees and elbows never snap straight.
function joint(from,to,a,b,pole){
 const d=to.clone().sub(from),far=d.length(),full=(a+b)*.9985,soft=full*.965,l=Math.max(Math.abs(a-b)+.01,far>soft?soft+(full-soft)*(1-Math.exp((soft-far)/(full-soft))):far);d.normalize();
 const k=(a*a-b*b+l*l)/(2*l),h=Math.sqrt(Math.max(0,a*a-k*k)),out=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();
 return {mid:from.clone().addScaledVector(d,k).addScaledVector(out,h),end:from.clone().addScaledVector(d,l),hinge:out.cross(d)};
}

export function rig(model){
 const skeletons=new Set();
 model.traverse(o=>{if(o.isSkinnedMesh)skeletons.add(o.skeleton)});
 const [sk]=skeletons;
 const bones={},P={},Q={};
 sk.bones.forEach((b,i)=>{bones[b.name]=b;const m=sk.boneInverses[i].clone().invert();P[b.name]=V();Q[b.name]=new THREE.Quaternion();m.decompose(P[b.name],Q[b.name],V())});
 const order=[];bones.Hips.traverse(b=>{if(P[b.name])order.push(b)});
 const save=()=>({hips:bones.Hips.position.clone(),q:Object.fromEntries(order.map(b=>[b.name,b.quaternion.clone()]))});
 const load=(s,only)=>{if(!only)bones.Hips.position.copy(s.hips);for(const b of order)if(!only||only.test(b.name))b.quaternion.copy(s.q[b.name])};
 const L={thigh:P.LeftLeg.distanceTo(P.LeftUpLeg),shin:P.LeftFoot.distanceTo(P.LeftLeg),upper:P.LeftForeArm.distanceTo(P.LeftArm),fore:P.LeftHand.distanceTo(P.LeftForeArm)};

 /* p: hips, hipsTurn, bend[3], headTurn, feet{L,R}{at,turn,knee}, hands{L,R}{at,fingers,palm,elbow,curl[4]} */
 function pose(p,rest,weight){
  const D={Hips:p.hipsTurn},pos={Hips:p.hips};
  const child=(n,parent,extra)=>{D[n]=D[parent].clone();if(extra)D[n].multiply(extra);pos[n]=P[n].clone().sub(P[parent]).applyQuaternion(D[parent]).add(pos[parent])};
  child('Spine','Hips',p.bend[0]);child('Spine1','Spine',p.bend[1]);child('Spine2','Spine1',p.bend[2]);
  child('Neck','Spine2');D.Neck.slerp(p.headTurn,.45).multiply(turn(X,.12));child('Head','Neck');D.Head.copy(p.headTurn);
  for(const s of ['Left','Right']){
   const f=p.feet[s[0]],up=s+'UpLeg',lo=s+'Leg',ft=s+'Foot';
   child(up,'Hips');
   const j=joint(pos[up],f.at,L.thigh,L.shin,f.knee);
   D[up]=hinged(P[lo].clone().sub(P[up]),Z,j.mid.clone().sub(pos[up]),j.hinge);
   D[lo]=hinged(P[ft].clone().sub(P[lo]),Z,j.end.clone().sub(j.mid),j.hinge);
   D[ft]=f.turn.clone();D[s+'ToeBase']=f.turn.clone().multiply(turn(X,-(f.toe||0)));
   const h=p.hands[s[0]],side=s==='Left'?1:-1,ar=s+'Arm',fo=s+'ForeArm',ha=s+'Hand',sh=s+'Shoulder';
   child(sh,'Spine2',turn(Y,-side*.12).multiply(turn(Z,-side*p.drop)));child(ar,sh);
   const hand=h.at.clone().addScaledVector(pos[ar].clone().add(h.hang),h.loose),e=joint(pos[ar],hand,L.upper,L.fore,h.elbow),back=V(0,0,-1);
   D[ar]=hinged(V(side),back,e.mid.clone().sub(pos[ar]),e.hinge);
   D[fo]=hinged(V(side),back,e.end.clone().sub(e.mid),e.hinge);
   D[ha]=aim(V(side),V(0,-1),h.fingers,h.palm);
   // the forearm takes half of the wrist's twist, as a real one does
   const r=D[fo].clone().invert().multiply(D[ha]),a=2*Math.atan2(r.x,r.w),tw=Math.atan2(Math.sin(a),Math.cos(a));
   D[fo].multiply(turn(X,tw*.5));
   FINGERS.forEach((n,i)=>{const c=h.curl[i];let prev=ha;for(let k=1;k<4;k++){const b=s+'Hand'+n+k;D[b]=D[prev].clone().multiply(turn(Z,-side*c*[.75,1,.7][k-1]));prev=b}});
   let prev=ha;for(let k=1;k<4;k++){const b=s+'HandThumb'+k;D[b]=D[prev].clone().multiply(turn(Y,side*(k===1?.32:.1)));prev=b}
  }
  const q=new THREE.Quaternion();
  for(const b of order){
   const n=b.name,w=weight(n);
   if(!D[n])D[n]=D[b.parent.name].clone();
   if(n==='Hips'){bones.Hips.position.lerpVectors(rest.hips,p.hips,w);q.copy(D.Hips).multiply(Q.Hips)}
   else q.copy(D[b.parent.name]).multiply(Q[b.parent.name]).invert().multiply(D[n].clone().multiply(Q[n]));
   b.quaternion.copy(rest.q[n]).slerp(q,w);
  }
  // Keep the skin and swivel chair on the same frame between shadow updates.
  bones.Hips.updateWorldMatrix(true,true);
  for(const skeleton of skeletons)skeleton.update();
 }
 // The roll runs across the palm along bind-space Z. Each row gives
 // the three joint bends, then the sideways rotation at each joint.
 const grasp={
  Index:[.69,.89,.55,-.15,-.08],
  Middle:[.80,.93,.51,.006],
  Ring:[.84,.55,.77,.15,.05],
  Pinky:[.51,.55,.58,.2,.05],
  Thumb:[1.49,-.74,-.50,-.58,-.32,-.07]
 };
 function offer(yaw,lift,portrait,reach,hold,stow,drift){
  if(!lift&&!hold)return;
  const view=yawQ(yaw),local=(x,y,z)=>V(x,y,z).applyQuaternion(view);
  const shoulder=bones.RightArm.getWorldPosition(V());
  const hand=shoulder.clone().add(local(portrait?-.03:-.045,-.225+.142*reach,.172+.229*reach).lerp(local(.025,-.4,.145),stow)).add(local(...drift.at)).add(local(-.05,.12,.08).multiplyScalar(drift.rise));
  const e=joint(shoulder,hand,L.upper,L.fore,local(-.70,-1,-.08));
  const back=V(0,0,-1),axis=V(-1);
  const arm=hinged(axis,back,e.mid.clone().sub(shoulder),e.hinge);
  const fore=hinged(axis,back,hand.sub(e.mid),e.hinge);
  const roll=view.clone().multiply(turn(Z,.16+.7*stow+drift.lean)).multiply(turn(X,-.48+.31*reach+drift.tip));
  const grip=aim(axis,V(0,-1),V(.56,0,.83),V(.83,0,-.56));
  const palm=roll.multiply(grip);
  // Share the rotation with the forearm so the wrist stays aligned.
  const twist=fore.clone().invert().multiply(palm);
  const angle=2*Math.atan2(twist.x,twist.w);
  fore.multiply(turn(X,.6*Math.atan2(Math.sin(angle),Math.cos(angle))));
  const set=(n,rot)=>bones[n].quaternion.slerp(rot,lift);
  const relative=(parent,n,a,b)=>set(n,a.clone().multiply(Q[parent]).invert().multiply(b).multiply(Q[n]));
  set('RightArm',bones.RightShoulder.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(arm).multiply(Q.RightArm));
  relative('RightArm','RightForeArm',arm,fore);
  relative('RightForeArm','RightHand',fore,palm);
  for(const [finger,c] of Object.entries(grasp)){
   for(let i=1;i<=3;i++){
    const n='RightHand'+finger+i;
    const curl=turn(Y,c[i+2]||0).multiply(turn(Z,c[i-1]));
    const pose=Q[bones[n].parent.name].clone().invert().multiply(curl).multiply(Q[n]);
    bones[n].quaternion.slerp(pose,hold);
   }
  }
  bones.RightShoulder.updateWorldMatrix(true,true);
  for(const skeleton of skeletons)skeleton.update();
  const rotation=bones.RightHand.getWorldQuaternion(new THREE.Quaternion()).multiply(Q.RightHand.clone().invert());
  const at=bones.RightHand.getWorldPosition(V()).add(V(-.076,-.042,0).applyQuaternion(rotation));
  return {at,rotation:rotation.multiply(grip.invert())};
 }
 return {bones,save,load,pose,offer,P,Q};
}

/* Where everything happens, worked out from the desk's current place. */
export function plan(desk,chair,body,start){
 const a=desk.rotation.y,at=(x,z,y=0)=>desk.localToWorld(V(x,y,z)),dir=y=>V(Math.sin(y),0,Math.cos(y));
 const park=chair.userData.park,work=at(-.1,.66),show=at(...chair.userData.show);
 // first stop: at the left end of the desk, with the switch in front of his left hand
 const stop=at(-.64,.74),line=new THREE.CubicBezierCurve3(start,start.clone().add(V(-.3,0,-.55)),at(-.66,2.1),stop);
 const length=line.getLength(),speed=1.32,go=.6,ramp=.6,walk=length/speed+ramp,arrive=go+walk;
 const along=t=>{const u=clamp(t-go,0,walk);if(u<ramp)return speed*u*u/(2*ramp);if(u>walk-ramp){const r=walk-u;return length-speed*r*r/(2*ramp)}return speed*(u-ramp/2)};
 const heading=t=>{const d=line.getTangentAt(clamp(along(t)/length,.0001,.9999));return Math.atan2(d.x,d.z)};
 const deskYaw=near(a+Math.PI,-2.2),face=near(chair.userData.yaw,deskYaw);
 const put=arrive+.85,leave=put+.2,turned=leave+.91,stand=park.clone().addScaledVector(dir(face),.37);
 const place=t=>{
  if(t<=arrive)return {p:line.getPointAt(clamp(along(t)/length)),y:mix(body,near(heading(t),-2.2),span(t,.02,1.5))};
  const k=span(t,leave,turned);return {p:stop.clone().lerp(stand,k),y:mix(deskYaw,face,k)};
 };
 // footsteps: each foot stays where it lands until its next step
 const STEP=.53,SWING=.43,steps={L:[],R:[]};
 const land=(f,t,b,wide=.105)=>steps[f].push({t,at:b.p.clone().add(V(f==='L'?wide:-wide).applyQuaternion(yawQ(b.y))),y:b.y+(f==='L'?.13:-.13)});
 let t=.12,k=0;
 for(;t+SWING<arrive+.12;k++,t+=STEP){const when=Math.min(t+SWING+STEP*.5,arrive);land(k%2?'L':'R',t,{p:place(when).p,y:place(Math.min(when+(k<2?.32:0),arrive)).y})}
 const home=place(arrive);
 for(let n=0;n<2;n++,k++){const f=k%2?'L':'R',was=steps[f].at(-1).at;if(was.distanceTo(home.p)>.16){land(f,t,home,.13);t+=STEP*.85}}
 land('R',leave,place(turned),.15);land('L',leave+.42,place(turned),.15);
 steps.L.at(-1).at.addScaledVector(dir(face),.045);
 for(const f of ['L','R'])steps[f].forEach((k,i,l)=>k.reach=i?clamp(k.at.distanceTo(l[i-1].at)/1.15):.3);
 const sit=turned-.035,sat=sit+CONTACT,roll=sat+.025,ready=roll+.94,done=ready+TYPING,end=done+TURN;
 return {a,park,work,show,sitYaw:face,workYaw:deskYaw,place,steps,SWING,STEP,arrive,put,leave,turned,sit,sat,roll,ready,done,end,go,
  // the laptop lies lengthwise on the switch
  rest:{at:at(-.86,.195,.869),turn:yawQ(a).multiply(turn(X,-Math.PI/2)).multiply(turn(Z,-Math.PI/2))},grip:at(-.85,.40,.925),
  from:ready-.4, // when the website starts to appear
  speedAt:t=>t>go&&t<arrive?ease(Math.min(t-go,arrive-t)/ramp):0};
}

const ARM=[.252,.257];
const HEEL=V(0,-.091,-.05),BALL=V(0,-.076,.14),ANKLE=.091;
// ankle position and foot rotation for a foot standing at `at`, tipped by pitch (positive: heel up)
function foot(at,yaw,pitch){
 const pivot=pitch>0?BALL:HEEL,q=yawQ(yaw),tip=turn(X,pitch);
 return {at:pivot.clone().negate().applyQuaternion(tip).add(pivot).applyQuaternion(q).add(V(at.x,ANKLE,at.z)),turn:q.multiply(tip)};
}

export function poseAt(t,S,rest,look,first){
 const side=f=>f==='L'?1:-1,out={feet:{},hands:{},bend:[]};
 const b=S.place(Math.min(t,S.turned)),go=S.speedAt(t);
 const sitTime=t-S.sit,sitting=BACK(sitTime),rolling=span(t,S.roll,S.ready),leaving=span(t,S.done+.15,S.end-.55);
 // Settle into the backrest as the chair finishes turning toward the visitor.
 const restBack=span(t,S.done+.78,S.end+.12);
 const swivel=span(t,S.sat-.09,S.ready-.14);
 // chair
 const chairAt=S.park.clone().lerp(S.work,rolling).lerp(S.show,leaving);
 let chairYaw=mix(S.sitYaw,S.workYaw,swivel);chairYaw=mix(chairYaw,S.showYaw,leaving);
 out.chair={at:chairAt,yaw:chairYaw};
 const yaw=t<S.turned?b.y:chairYaw,face=yawQ(yaw),W=(x,y,z)=>V(x,y,z).applyQuaternion(face);

 // One clock for the whole body. lead is which leg is ahead: 1 left, -1 right. The chest and arms trail it slightly.
 const beat=((t-.12-S.SWING/2)/S.STEP)*Math.PI,drift=1+.07*Math.sin(t*1.9+.6),swingAt=lag=>-Math.sin(beat-lag)*go*drift;
 const lead=swingAt(0),chestLead=swingAt(.3),armLead=swingAt(.34),weight=Math.cos(beat-.12)*go;
 for(const f of ['L','R']){
  const list=S.steps[f];let from=first[f],to=null,s=0,later=null;
  for(const k of list){if(t>=k.t+S.SWING)from=k;else if(t>=k.t){to=k;s=(t-k.t)/S.SWING}else{later=k;break}}
  let r;
  if(to){
   const reach=clamp(from.at.distanceTo(to.at)/1.05),e=GLIDE(s),p=PITCH(s)*reach,A=foot(from.at,from.y,PUSH*reach),B=foot(to.at,to.y,STRIKE*reach);
   r={at:A.at.clone().lerp(B.at,e),turn:yawQ(mix(from.y,to.y,e)).multiply(turn(X,p)),toe:PUSH*reach*.6*clamp(1-s*3.2)};
   r.at.y+=LIFT(s)*reach+Math.sin(Math.PI*s)*.022*(1-reach);
  }else{
   // heel first, then flat, then the heel peels off while the toes stay down
   const k=later?clamp(1-(later.t-t)/HEELOFF):0,reach=later?clamp(from.at.distanceTo(later.at)/1.05):0;
   const since=from.t===undefined?1:clamp((t-from.t-S.SWING)/.11),p=k>0?PUSH*reach*k**1.9:STRIKE*(from.reach||0)*(1-since)**1.4;
   r=foot(from.at,from.y,p);r.toe=Math.max(0,p)*mix(1,.6,clamp(k*4-3));
  }
  r.knee=V(side(f)*.24*span(t,S.sit,S.sat),0,1).applyQuaternion(yawQ(mix(mix(from.y,to?to.y:from.y,s),yaw+side(f)*.1,.55)));
  if(t>S.roll){
   // Bring the inside foot under the desk first. Each heel has its own lift
   // and landing, with the soles planted throughout the actual descent.
   const k=span(t,S.roll+(f==='R'?0:.18),S.ready-(f==='R'?.21:0));
   const lift=Math.sin(Math.PI*k)**2+Math.sin(Math.PI*clamp((t-S.done-.15)/1.45))**2;
   const spread=.17+leaving*(f==='L'?.065:.1),ahead=.34+leaving*(f==='L'?.305:-.025);
   // Step toward a fixed landing point instead of chasing the rolling seat.
   const footYaw=t<S.ready?S.workYaw:yaw;
   const base=t<S.ready?S.work:chairAt;
   const target=base.clone().add(V(side(f)*spread,0,ahead).applyQuaternion(yawQ(footYaw)));
   const w=foot(target,footYaw+side(f)*(.16+leaving*(f==='L'?.025:.17)),.04+.1*lift);
   w.at.y+=lift*.035;
   r.at.y+=.024*lift*(1-k);
   r.at.lerp(w.at,k);r.turn.slerp(w.turn,k);r.knee.lerp(W(side(f)*(.24+.12*leaving),0,1),k);
  }
  out.feet[f]=r;
 }

 // hips: lowest just after a heel lands, highest over the standing leg, and always moving towards that leg
 const bob=Math.cos(beat*2-.2)*.5+.5;
 const up=V(b.p.x,mix(.95,.917+.04*bob,go),b.p.z).add(W(weight*.02,0,.012*go-Math.sin(beat*2)*.01*go));
 const seat=chairAt.clone().add(W(-.018*restBack,.565-.008*leaving-.009*restBack,-.035+.075*leaving+.054*restBack));
 const shift=.022*(span(t,S.leave+.2,S.sit-.19)-span(t,S.sit-.19,S.sit+.14));
 out.hips=up.clone().lerp(seat,sitting).add(W(-shift,0,0));
 out.hips.y=mix(up.y,seat.y,LOWER(sitTime));
 const breathe=Math.sin(t*1.5)*mix(.012,.02,span(t,S.done,S.end)),placing=span(t,S.arrive-.25,S.put-.15)*(1-span(t,S.put+.05,S.leave+.3)),bow=HINGE(sitTime);
 const typing=span(t,S.ready-.35,S.ready)*(1-span(t,S.done,S.done+.35));
 const slump=sitting*(1-typing)*-.05;
 out.hipsTurn=face.clone().multiply(turn(Y,-lead*.075)).multiply(turn(X,bow*.55+.02*go+sitting*-.06+slump-leaving*.2+placing*.2-.17*restBack)).multiply(turn(Z,weight*.036+leaving*(.03+.008*Math.sin(t*.47))));
 const lean=typing*.05+bow*.22+.008*go+placing*.09;
 // Eyes find the desk before the shoulders and chair catch up.
 const leadTurn=(S.workYaw-S.sitYaw)*(span(t,S.sit+.1,S.ready-.38)-swivel);
 const ribs=(y,z)=>turn(Y,chestLead*y+lead*.025+leadTurn*.13).multiply(turn(Z,-weight*z));
 // Let the lower back recline, then round the upper back toward the desk arm.
 // His slight stoop, the same as when he stands.
 out.bend=[
  turn(X,lean-.03+sitting*.03+leaving*.1).multiply(turn(Y,leaving*(.04+.02*Math.sin(t*.38)))).multiply(turn(Z,leaving*.03+.07*restBack)).multiply(ribs(.035,.016)),
  turn(X,lean+breathe+.08).multiply(ribs(.05,.016)).multiply(turn(X,leaving*.09+.035*restBack)).multiply(turn(Z,leaving*.02+.045*restBack)).multiply(turn(Y,leaving*.06)),
  turn(X,lean+breathe+.15+typing*.03+sitting*.02+Math.cos(beat*2+.5)*.012*go).multiply(ribs(.06,.012)).multiply(turn(X,leaving*.05+.075*restBack)).multiply(turn(Y,leaving*.06))
 ];

 // head: eyes lead the turn, then the screens, then the visitor
 const ahead=t<S.turned?S.place(t<S.arrive?Math.min(t+.42,S.arrive):Math.min(t+.2,S.turned)).y:yaw;
 // While waiting at the desk, pause typing to check an upper monitor.
 const check=look.scan||0;
 const scan=typing*(Math.sin(t*.9)*.16+Math.sin(t*2.3)*.05+.35*check),nod=typing*(.02+Math.max(0,Math.sin(t*.7))*.12-.19*Math.abs(check));
 const hy=mix(ahead,yaw,sitting)+leadTurn+leaving*.13*Math.sin(t*.55)**5+chestLead*.025+scan+placing*.3+leaving*clamp(near(look.yaw,yaw)-yaw,-1.1,1.1);
 out.headTurn=yawQ(hy).multiply(turn(Z,leaving*(.065+.012*Math.sin(t*.33)))).multiply(turn(X,mix(.05,-.02,typing)+nod+Math.cos(beat*2-.6)*.014*go+bow*.1+leaving*.02*Math.sin(t*.7)+placing*.5+leaving*look.pitch+.065*restBack));

 // hands
 for(const f of ['L','R']){
  const s=side(f),holds=f==='L'&&t<S.put,drive=-armLead*s,late=swingAt(.75)*-s;
  // the arm swings from the shoulder, and the elbow gives a little later
  const th=(holds?.02+drive*.13:.03+drive*(drive>0?.36:.31)),el=holds?.14+.03*late:mix(.2,.36+.17*late,go),out1=.1,in1=holds?.02:-.06;
  const ray=(a,o)=>V(s*o,-Math.cos(a),Math.sin(a)).normalize(),far=ray(th+el,in1);
  const hang={at:V(),loose:1,hang:ray(th,out1).multiplyScalar(ARM[0]).addScaledVector(far,ARM[1]).applyQuaternion(face),
   fingers:ray(th+el+(holds?0:.05-.1*late*go),in1-.03).applyQuaternion(face),palm:W(-s,0,holds?-.3:-.42),elbow:W(s*.14,0,-1),curl:[.42,.52,.6,.68]};
  // seated: the hand rests on the middle of the thigh, elbow out
  const hip=out.hips.clone().add(V(s*.086,-.03,0).applyQuaternion(out.hipsTurn)),knee=joint(hip,out.feet[f].at,.416,.431,out.feet[f].knee).mid,along=knee.clone().sub(hip);
  const l=f==='L',thigh={at:hip.clone().addScaledVector(along,.6).add(W(s*.012,.098,-.05)),fingers:along.clone().normalize().add(W(-s*.2,-.12,0)),palm:V(0,-1,0).add(W(-s*.15,0,0)),elbow:W(s,-.1,-.55),curl:[.3,.36,.42,.48]};
  const n=t*9.5+(f==='L'?1.7:0),burst=(.35+.65*clamp(Math.sin(t*1.7+s)*1.6+.7))*(1-span(Math.abs(check),.1,.55)),tap=i=>Math.max(0,Math.sin(n*(1+i*.13)+i*2.1))*burst;
  const keys={at:S.keys.clone().add(W(s*.105+Math.sin(n*.31)*.012,.052+tap(1)*.004,-.085+Math.sin(n*.23+s)*.006)),fingers:W(-s*.12,-.12,1),palm:V(0,-1,0).add(W(s*.08,0,0)),elbow:W(s*.7,-.8,-.4),curl:[0,1,2,3].map(i=>.34+tap(i)*.22)};
  let h=hang;const to=(g,k)=>{if(k<=0)return;h={at:h.at.clone().lerp(g.at,k),loose:h.loose*(1-k),hang:h.hang,fingers:h.fingers.clone().lerp(g.fingers,k),palm:h.palm.clone().lerp(g.palm,k),elbow:h.elbow.clone().lerp(g.elbow,k),curl:h.curl.map((c,i)=>mix(c,g.curl[i],k))};};
  if(f==='L'){
   // set the laptop down, fingers over its near edge, then let go
   const set={at:S.grip.clone().add(V(0,.09*(1-span(t,S.put-.4,S.put-.05)),0)),fingers:W(.02,-.22,1),palm:V(0,-1,0),elbow:W(.7,-.3,-.7),curl:[.2,.22,.24,.28]};
   to(set,span(t,S.arrive-.25,S.put-.3)*(1-span(t,S.put+.05,S.leave+.35)));
  }
  if(l){
   // Slide the palm onto the near armrest and push off toward the keyboard.
   const brace=span(sitTime,-.18,.45);
   const support=chairAt.clone().add(W(.287,.757,.012));
   to({at:support,fingers:W(-.04,-.13,1),palm:V(0,-1,0),elbow:W(.48,-.2,-1),curl:[.12,.15,.18,.23]},brace);
  }else to(thigh,span(sitTime,.03,.52));
  const reach=span(t,S.ready-(l?.54:.71),S.ready+(l?.045:-.04));to(keys,reach);if(reach>0&&reach<1)h.at.y+=Math.sin(Math.PI*reach)*(l?.085:.065);
  to(thigh,span(t,S.done,S.done+.7));
  // the final pose: leaning back, right forearm along the desk, left one on the armrest with the hand over its end
  if(l){
   const tap=i=>Math.max(0,Math.sin(t*8.5-i*.8))*clamp(Math.sin(t*.55+1)*4-2.9)*.22,k=span(t,S.done+.5,S.end-.3);
   to({at:W(.28,.758,.148).add(chairAt),fingers:W(-.2,-.55,.8),palm:W(-.25,-.8,-.6),elbow:W(.42,-1,-.52),curl:[.32+tap(0),.4+tap(1),.49+tap(2),.59+tap(3)]},k);h.at.add(W(.06*Math.sin(Math.PI*k),.12*Math.sin(Math.PI*k),0));
  }
  else if(!S.lap){const k=span(t,S.done+.75,S.end-.1);to({at:S.arm.hand,fingers:S.arm.fingers,palm:V(0,-1,0),elbow:S.arm.elbow,curl:[.24,.32,.42,.5]},k);h.at.y+=Math.sin(Math.PI*k)*.13}
  if(!l&&S.rise)h.at.add(W(-.02,.15,.03).multiplyScalar(S.rise));
  out.hands[f]=h;
 }
 out.typing=typing;out.drop=mix(.19,.3,leaving)+.13*restBack;
 return out;
}
