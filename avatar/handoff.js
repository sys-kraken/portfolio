import * as THREE from 'three';

// Dimensions are in metres, relative to the centre of the grip.
const bottom=-.104,top=.202,radius=.0215;
function makeRoll(){
 const roll=new THREE.Group();
 const material=color=>new THREE.MeshStandardMaterial({color,roughness:.84,side:THREE.DoubleSide});
 const paper=material(0xf9ecd4),inside=material(0xa88a66);
 const ribbon=material(0x00636a),trim=material(0x004149);
 function add(geometry,mat,x=0,y=0,z=0){
  const mesh=new THREE.Mesh(geometry,mat);
  mesh.position.set(x,y,z);
  roll.add(mesh);
  return mesh;
 }
 // Slight overlap down the outer sheet and inset edges inside both ends.
 const length=top-bottom,mid=(top+bottom)/2,tie=.07;
 const sheet=new THREE.CylinderGeometry(radius,radius,length,48,36,true,.12,Math.PI*2+.09);
 const pos=sheet.attributes.position;
 const shade=[];
 for(let i=0;i<pos.count;i++){
  const u=sheet.attributes.uv.getX(i),y=pos.getY(i)+mid;
  const r=1+.065*u;
  pos.setXYZ(i,pos.getX(i)*r,pos.getY(i),pos.getZ(i)*r);
  // Soft contact shading under the fingers, ribbon and overlapping paper.
  const d=Math.min(Math.abs(y)-.032,Math.abs(y-tie)-.018);
  const light=1-.34*Math.exp(-Math.max(0,d)*80)-.35*Math.exp(-u*36);
  shade.push(light,light,light);
 }
 sheet.setAttribute('color',new THREE.Float32BufferAttribute(shade,3));
 const cream=paper.clone();
 cream.vertexColors=true;
 add(sheet,cream,0,mid);
 add(new THREE.CylinderGeometry(radius-.004,radius-.004,length-.008,48,1,true),inside,0,mid);
 for(const y of [top,bottom]){
  const sign=y===top?1:-1;
  for(let i=0;i<3;i++){
   const r=radius-.002*i;
   add(new THREE.RingGeometry(r-.002,r,48),i===2?paper:inside,0,y-sign*.002*i).rotation.x=Math.PI/2;
   add(new THREE.TorusGeometry(r,.0008,6,48),paper,0,y-sign*.002*i).rotation.x=Math.PI/2;
  }
 }
 const band=radius+.002;
 add(new THREE.CylinderGeometry(band,band,.034,48),ribbon,0,tie);
 for(const edge of [-.017,.017]){
  add(new THREE.TorusGeometry(band,.0012,6,48),trim,0,tie+edge).rotation.x=Math.PI/2;
 }
 // Two notched ribbon ends, folded away from the knot.
 for(const [angle,len] of [[.25,.059],[-.64,.073]]){
  const tail=new THREE.Shape();
  tail.moveTo(0,-.009);tail.lineTo(len,-.013);tail.lineTo(len-.011,0);
  tail.lineTo(len,.013);tail.lineTo(0,.009);tail.closePath();
  add(new THREE.ShapeGeometry(tail),ribbon,.016,tie,.016).rotation.set(angle,.18,angle);
 }
 const knot=add(new THREE.SphereGeometry(1,16,12),trim,.017,tie,.017);
 knot.scale.set(.014,.016,.012);
 knot.rotation.z=-.34;
 return roll;
}

export function makeHandoff(stage,scene,camera,layer){
 const link=stage.querySelector('#resumeSheet');
 const wristSpace=new THREE.Group(),roll=makeRoll();
 wristSpace.add(roll);
 wristSpace.traverse(obj=>obj.layers.set(layer));
 wristSpace.visible=false;
 scene.add(wristSpace);
 // It slides out of the pocket through his fist. Whatever is still inside is cut off below the hand.
 const cut=new THREE.Plane();
 roll.traverse(o=>{if(o.material){o.material.clippingPlanes=[cut];o.material.clipShadows=true}});

 function update(wrist,progress){
  wristSpace.visible=!!wrist&&progress>0;
  if(!wristSpace.visible)return;
  wristSpace.position.copy(wrist.at);
  wristSpace.quaternion.copy(wrist.rotation);
  roll.position.y=-.26*(1-progress);
  wristSpace.updateMatrixWorld();
  cut.set(new THREE.Vector3(0,1,0),THREE.MathUtils.lerp(.03,.14,THREE.MathUtils.smoothstep(progress,.45,1))).applyMatrix4(wristSpace.matrixWorld);
  camera.updateMatrixWorld();
  // Keep the native PDF link aligned with the roll during motion and resizing.
  const w=stage.clientWidth,h=stage.clientHeight;
  function project(x,y){
   const p=new THREE.Vector3(x,y,0).applyMatrix4(roll.matrixWorld).project(camera);
   return new THREE.Vector2((1+p.x)*w/2,(1-p.y)*h/2);
  }
  const a=project(0,top),b=project(0,bottom),right=project(radius,top);
  const angle=Math.atan2(a.x-b.x,b.y-a.y);
  stage.classList.add('handoff');
  Object.assign(link.style,{
   left:(a.x+b.x)/2+'px',top:(a.y+b.y)/2+'px',
   width:Math.max(44,2*right.distanceTo(a)+10)+'px',height:a.distanceTo(b)+12+'px',
   transform:'translate(-50%,-50%) rotate('+angle+'rad)'
  });
 }
 function reset(){
  wristSpace.visible=false;
  stage.classList.remove('handoff');
  link.removeAttribute('style');
 }
 return {update,reset};
}
