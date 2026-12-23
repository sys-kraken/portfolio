/* A small task chair: base on castors, and a seat that turns on it. Seat top is 47 cm. */
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

export function makeChair(){
 const chair=new THREE.Group(),seat=new THREE.Group();chair.add(seat);
 const fabric=new THREE.MeshStandardMaterial({color:0xc8441a,roughness:.88,envMapIntensity:.45});
 const shell=new THREE.MeshStandardMaterial({color:0x1b1d20,roughness:.55,envMapIntensity:.6});
 const steel=new THREE.MeshStandardMaterial({color:0x8d9297,metalness:.85,roughness:.34});
 const add=(to,geo,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;to.add(m);return m};
 // wrap a flat pad around the sitter
 const pow=(x,e)=>Math.sign(x)*Math.abs(x)**e;
 // a soft rounded slab, w by h, facing z
 const pad=(w,h,d,fn)=>{
  let geo=new THREE.SphereGeometry(1,56,28);geo.rotateX(Math.PI/2);geo.deleteAttribute('uv');geo.deleteAttribute('normal');geo=mergeVertices(geo,1e-4);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,y)||1e-6,k=pow(Math.min(1,r),.3);
   const X=w/2*pow(x/r,.42)*k,Y=h/2*pow(y/r,.42)*k;
   p.setXYZ(i,X,Y,d/2*pow(z,.55)+fn(X,Y));
  }
  geo.computeVertexNormals();return geo;
 };

 // the front edge rolls down behind the knees
 const cushion=pad(.5,.48,.08,(x,y)=>.16*x*x-Math.max(0,-y-.12)**2*1.1);cushion.rotateX(-Math.PI/2);
 add(seat,cushion,fabric,0,.43,.03);
 add(seat,new RoundedBoxGeometry(.42,.03,.38,3,.012),shell,0,.385,.02);
 const curve=(x,y)=>.55*x*x-.32*(y+.06)**2+.02;
 add(seat,pad(.45,.45,.06,curve),fabric,0,.745,-.235);
 add(seat,pad(.41,.41,.026,curve),shell,0,.745,-.265);
 // spine bracket from under the seat up to the back
 const spine=new THREE.CatmullRomCurve3([[0,.385,-.1],[0,.375,-.24],[0,.45,-.305],[0,.62,-.3],[0,.74,-.268]].map(p=>new THREE.Vector3(...p)));
 add(seat,new THREE.TubeGeometry(spine,28,.019,10),shell);
 add(seat,new THREE.CylinderGeometry(.045,.055,.05,20),shell,0,.35,0);
 // armrests, top at 73 cm
 for(const s of [-1,1]){
  const post=new THREE.CatmullRomCurve3([[.15,.385,-.03],[.25,.385,-.03],[.292,.42,-.03],[.296,.55,-.02],[.29,.7,-.01]].map(p=>new THREE.Vector3(p[0]*s,p[1],p[2])));
  add(seat,new THREE.TubeGeometry(post,28,.014,10),shell);
  add(seat,new RoundedBoxGeometry(.07,.034,.27,4,.016),shell,.288*s,.716,-.015);
 }

 add(chair,new THREE.CylinderGeometry(.021,.021,.17,18),steel,0,.255,0);
 add(chair,new THREE.CylinderGeometry(.032,.036,.13,18),shell,0,.16,0);
 for(let i=0;i<5;i++){
  const a=i/5*Math.PI*2+.3,arm=new THREE.Group();arm.rotation.y=a;chair.add(arm);
  const leg=add(arm,new RoundedBoxGeometry(.036,.026,.27,3,.011),shell,0,.096,.15);leg.rotation.x=.09;
  for(const s of [-1,1])add(arm,new THREE.CylinderGeometry(.027,.027,.017,16),shell,s*.014,.027,.272).rotation.z=Math.PI/2;
  add(arm,new THREE.CylinderGeometry(.008,.008,.05,8),steel,0,.06,.272);
 }
 chair.userData.seat=seat;
 return chair;
}
