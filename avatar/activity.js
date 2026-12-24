import * as THREE from 'three';

// Three rotors sit behind the horizontal slats of each lower power module.
function rackFans(racks,layer){
 const cv=document.createElement('canvas');cv.width=cv.height=128;
 const g=cv.getContext('2d');
 g.translate(64,64);
 const disc=(radius,color)=>{
  g.fillStyle=color;g.beginPath();g.arc(0,0,radius,0,2*Math.PI);g.fill();
 };
 disc(64,'#313941');disc(60,'#090e14');
 for(let i=0;i<7;i++){
  g.rotate(2*Math.PI/7);
  g.beginPath();g.moveTo(11,-6);
  g.bezierCurveTo(34,-10,50,3,57,15);
  g.quadraticCurveTo(53,28,41,39);
  g.quadraticCurveTo(35,13,11,6);
  g.fillStyle='#47545f';g.fill();
 }
 disc(17,'#101820');disc(11,'#343d46');
 const map=new THREE.CanvasTexture(cv);
 map.colorSpace=THREE.SRGBColorSpace;map.center.set(.5,.5);
 const fans=new THREE.InstancedMesh(new THREE.CircleGeometry(.056,32),
  new THREE.MeshBasicMaterial({map}),12);
 const m=new THREE.Matrix4();
 let i=0;
 for(const x of [-.3295,.3295])for(const y of [.1809,.3587]){
  for(const slot of [-.124,0,.124])fans.setMatrixAt(i++,m.makeTranslation(x-.024+slot,y,.4653));
 }
 fans.layers.set(layer);racks.add(fans);
 return dt=>{map.rotation=(map.rotation+dt*2.1)%(Math.PI*2)};
}

// Each LED has two front-facing triangles. Share one draw call for their
// soft highlights while the rack itself stays on the cached background.
export function rackActivity(racks,layer){
 const pos=[],lights=[],seen=new Set();
 racks.traverse(mesh=>{
  if(!mesh.isMesh||!['Desk | Activity','Desk | Service LED'].includes(mesh.material.name))return;
  const amber=mesh.material.name.endsWith('LED');
  const {index,attributes:{position,normal}}=mesh.geometry;
  const box=new THREE.Box3(),p=new THREE.Vector3();
  for(let i=0;i<index.count;i+=3){
   if(normal.getZ(index.getX(i))<.99)continue;
   box.makeEmpty();
   for(let j=0;j<3;j++)box.expandByPoint(p.fromBufferAttribute(position,index.getX(i+j)));
   box.getCenter(p);
   const id=Math.round(p.x*1000)+','+Math.round(p.y*1000);
   if(seen.has(id))continue;
   seen.add(id);
   pos.push(p.x,p.y,p.z+.005);
   lights.push({amber,next:Math.random()*2,level:0});
  }
  mesh.material.emissiveIntensity=.16;
  mesh.material.color.multiplyScalar(.22);
 });
 if(!lights.length)return;
 const cv=document.createElement('canvas');cv.width=cv.height=32;
 const g=cv.getContext('2d'),glow=g.createRadialGradient(16,16,0,16,16,16);
 glow.addColorStop(0,'white');glow.addColorStop(.23,'rgba(255,255,255,.95)');
 glow.addColorStop(.48,'rgba(255,255,255,.25)');glow.addColorStop(1,'rgba(255,255,255,0)');
 g.fillStyle=glow;g.fillRect(0,0,32,32);
 const geo=new THREE.BufferGeometry(),colors=new THREE.BufferAttribute(new Float32Array(lights.length*4),4);
 geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',colors);
 const mat=new THREE.PointsMaterial({map:new THREE.CanvasTexture(cv),size:.164,vertexColors:true,
  transparent:true,depthWrite:false,toneMapped:false});
 const leds=new THREE.Points(geo,mat);
 leds.layers.set(layer);racks.add(leds);
 const spin=rackFans(racks,layer);
 let time=0;
 return dt=>{
  spin(dt);
  time+=dt;
  lights.forEach((led,i)=>{
   if(time>=led.next){
    led.level=1;
    led.next=time+(led.amber?1.5+Math.random()*4:Math.random()<.35 ? .23 : .45+Math.random()*2.3);
   }else led.level*=Math.exp(-dt*6);
   if(led.amber)colors.setXYZW(i,1,.35,.035,led.level);
   else colors.setXYZW(i,.08,1,.52,led.level);
  });
  colors.needsUpdate=true;
 };
}

// Offset the gaze, shoulder and wrist beats so they don't share a loop.
export function idle(t){
 const beat=(period,start,duration)=>{
  const u=(t%period-start)/duration;
  return u>0&&u<1?Math.sin(Math.PI*u)**2:0;
 };
 const desk=beat(21,2.8,3.4),racks=beat(27,12.1,2.7);
 const grip=beat(16,6.4,2.2),down=beat(16,5.95,2.2);
 const nod=beat(19,10.3,.85)-.34*beat(19,11.05,.9);
 return {
  horizontal:-.83*desk+.68*racks+.22*down,
  vertical:.18*desk+.64*down+.16*nod,
  glance:Math.max(desk,racks,down,nod),
  scan:beat(12,3,3.3)-beat(17,10,3.6),
  shift:.023*beat(13,1,4)-.019*beat(17,8,4.7),
  grip
 };
}
