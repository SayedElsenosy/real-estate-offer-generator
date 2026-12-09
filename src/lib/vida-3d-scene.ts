import * as T from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {vidaSiteBuildings,VIDA_SITE_WIDTH,VIDA_SITE_HEIGHT} from "./vida-site-map";

type Callbacks={building:(id:number)=>void;floor:(floor:string)=>void;unavailable:()=>void};
export type VidaScene={show:(id:number|null,floors:readonly string[])=>void;highlight:(floor:string)=>void;orbit:(direction:number)=>void;zoom:(direction:number)=>void;dispose:()=>void};

const UNIT=.085;
const HOME=new T.Vector3(66,75,81);
const BASE_AXIS=new T.Vector3(0,1,0);

/** Sales visualization only. Centers and relative arrangement follow the existing
 * map; boxes, façades, heights and landscape are illustrative, not CAD. */
export function mountVidaScene(host:HTMLElement,callbacks:Callbacks):VidaScene{
 const scene=new T.Scene();
 scene.background=new T.Color(0x102324);
 scene.fog=new T.FogExp2(0x102324,.004);
 const camera=new T.PerspectiveCamera(39,1,.1,500);
 camera.position.copy(HOME);
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:"low-power"});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.3;
 host.appendChild(renderer.domElement);
 const canvas=renderer.domElement;
 canvas.style.cssText="width:100%;height:100%;display:block;touch-action:none;cursor:grab";
 canvas.setAttribute("aria-hidden","true");
 const controls=new OrbitControls(camera,canvas);
 controls.enablePan=false;
 controls.minDistance=13;
 controls.maxDistance=185;
 controls.maxPolarAngle=Math.PI*.46;
 controls.target.set(0,1,0);
 controls.update();
 const ambient=new T.HemisphereLight(0xeef7ff,0x4b6758,2.5);scene.add(ambient);
 const sun=new T.DirectionalLight(0xffe6c3,2.15);sun.position.set(-36,62,45);scene.add(sun);
 const geo=new T.BoxGeometry(1,1,1);
 const podium=new T.MeshStandardMaterial({color:0x334f45,roughness:.88});
 const grass=new T.MeshStandardMaterial({color:0x496754,roughness:.96});
 const inset=new T.MeshStandardMaterial({color:0x345143,roughness:.95});
 const silver=new T.MeshStandardMaterial({color:0xe8e1cd,roughness:.69});
 const windowMat=new T.MeshStandardMaterial({color:0x425f64,roughness:.45});
 const amber=new T.MeshStandardMaterial({color:0xffb85c,roughness:.58});
 const roof=[0xffffff,0xbbd3c2,0x8fbbc2,0xb3a6c6].map(color=>new T.MeshStandardMaterial({color,roughness:.73}));
 const add=(parent:T.Object3D,mat:T.Material,size:[number,number,number],pos:[number,number,number])=>{
  const m=new T.Mesh(geo,mat);m.scale.set(...size);m.position.set(...pos);parent.add(m);return m;
 };
 add(scene,podium,[91,2.4,86],[0,-1.6,0]);
 add(scene,grass,[90,.34,85],[0,-.24,0]);
 const map=new Map<number,{group:T.Group;w:number;d:number;phase:number}>();
 const buildings=new T.Group();scene.add(buildings);
 for(const b of vidaSiteBuildings){
   const x=(b.cx-VIDA_SITE_WIDTH/2)*UNIT,z=(b.cy-VIDA_SITE_HEIGHT/2)*UNIT;
   const w=b.rx*UNIT*1.38,d=b.ry*UNIT*1.38;
   const group=new T.Group();
   group.position.set(x,0,z);
   group.rotation.y=-b.rotation*Math.PI/180;
   const plinth=add(group,inset,[w+1,.21,d+1],[0,.04,0]);plinth.userData.building=b.id;
   for(let i=0;i<4;i++){
     const wall=add(group,i===3?roof[b.phase]:silver,[w,.72,d],[0,.52+i*.79,0]);wall.userData.building=b.id;
     const band=add(group,windowMat,[w*1.015,.17,d*1.015],[0,.72+i*.79,0]);band.userData.building=b.id;
   }
   buildings.add(group);map.set(b.id,{group,w,d,phase:b.phase});
 }
 const detail=new T.Group();detail.visible=false;scene.add(detail);
 const platform=add(detail,amber,[1,1,1],[0,0,0]);
 const floorMeshes=new Map<string,T.Mesh>();
 const pick=new T.Raycaster(),pointer=new T.Vector2();
 const fromPosition=new T.Vector3(),fromTarget=new T.Vector3(),endPosition=new T.Vector3(),endTarget=new T.Vector3(),offset=new T.Vector3();
 let current:number|null=null,flightStart=0,frame=0,dead=false,flight=false,down:{x:number;y:number;id:number}|null=null;
 let size={w:0,h:0};
 const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const draw=(now:number)=>{
  frame=0;if(dead||!size.w||!size.h)return;
  if(flight){
    const p=Math.min(1,(now-flightStart)/640),ease=1-(1-p)**3;
    camera.position.lerpVectors(fromPosition,endPosition,ease);controls.target.lerpVectors(fromTarget,endTarget,ease);
    if(p===1)flight=false;
    controls.update();
  }
  renderer.render(scene,camera);
  if(flight)invalidate();
 };
 function invalidate(){if(!frame&&!dead)frame=requestAnimationFrame(draw);}
 const fly=(pos:T.Vector3,target:T.Vector3)=>{
   fromPosition.copy(camera.position);fromTarget.copy(controls.target);endPosition.copy(pos);endTarget.copy(target);
   if(reduce){camera.position.copy(pos);controls.target.copy(target);controls.update();invalidate();return;}
   flightStart=performance.now();flight=true;invalidate();
 };
 controls.addEventListener("change",invalidate);
 const onStart=()=>{flight=false;};controls.addEventListener("start",onStart);
 const observer=new ResizeObserver(()=>{
   const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
   size={w,h};camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);invalidate();
 });
 observer.observe(host);
 const start=(e:PointerEvent)=>{if(e.isPrimary&&e.button===0)down={x:e.clientX,y:e.clientY,id:e.pointerId};else down=null;};
 const cancel=()=>{down=null;};
 const finish=(e:PointerEvent)=>{
   const begin=down;down=null;
   if(!begin||e.pointerId!==begin.id||Math.hypot(e.clientX-begin.x,e.clientY-begin.y)>7)return;
   const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
   pointer.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
   pick.setFromCamera(pointer,camera);
   const groups=current?[detail,...buildings.children.filter(x=>x.visible)]:[buildings];
   const hit=pick.intersectObjects(groups,true).find(x=>x.object.userData.floor!==undefined||x.object.userData.building!==undefined);
   if(hit?.object.userData.floor!==undefined)callbacks.floor(hit.object.userData.floor);
   else if(hit?.object.userData.building!==undefined)callbacks.building(hit.object.userData.building);
 };
 canvas.addEventListener("pointerdown",start);
 canvas.addEventListener("pointercancel",cancel);
 canvas.addEventListener("pointerup",finish);
 canvas.addEventListener("webglcontextlost",callbacks.unavailable);
 return {
  show(id,floors){
   const last=current,b=id===null?undefined:map.get(id);
   if(last!==null){const prior=map.get(last);if(prior)prior.group.visible=true;}
   current=b?id:null;
   for(const child of [...detail.children])if(child!==platform)detail.remove(child);
   floorMeshes.clear();detail.visible=Boolean(b);
   if(b){
     b.group.visible=false;
     detail.position.copy(b.group.position);detail.rotation.y=b.group.rotation.y;
     platform.scale.set(b.w+1,.22,b.d+1);platform.position.set(0,.04,0);
     const count=floors.length||4;
     const step=Math.min(1.32,10/count);
     for(let i=0;i<count;i++){
       const floor=floors[i];
       const slab=add(detail,silver,[b.w,step*.83,b.d],[0,.19+step*(i+.5),0]);
       const belt=add(detail,windowMat,[b.w*1.015,step*.17,b.d*1.015],[0,.19+step*(i+.5),0]);
       if(floor!==undefined){slab.userData.floor=floor;belt.userData.floor=floor;floorMeshes.set(floor,slab);}
     }
     add(detail,roof[b.phase],[b.w*1.02,.17,b.d*1.02],[0,.19+step*count,0]);
     if(last!==id){
       const target=b.group.position.clone().add(new T.Vector3(0,step*count*.40,0));
       const radius=Math.max(b.w,b.d,step*count,5.2);
       const aim=new T.Vector3(.82,.57,1).normalize().multiplyScalar(radius*(camera.aspect<.8?4.95:4.25));
       fly(target.clone().add(aim),target);
     }
   }else if(last!==null)fly(HOME.clone(),new T.Vector3(0,1,0));
   invalidate();
  },
  highlight(floor){for(const [name,mesh] of floorMeshes)mesh.material=name===floor?amber:silver;invalidate();},
  orbit(direction){
   flight=false;offset.copy(camera.position).sub(controls.target).applyAxisAngle(BASE_AXIS,direction*Math.PI/8);
   camera.position.copy(controls.target).add(offset);controls.update();invalidate();
  },
  zoom(direction){
   flight=false;offset.copy(camera.position).sub(controls.target);const d=offset.length();
   if(d>0)offset.setLength(T.MathUtils.clamp(d*(direction>0?.8:1.25),controls.minDistance,controls.maxDistance));
   camera.position.copy(controls.target).add(offset);controls.update();invalidate();
  },
  dispose(){
   dead=true;if(frame)cancelAnimationFrame(frame);observer.disconnect();
   canvas.removeEventListener("pointerdown",start);canvas.removeEventListener("pointercancel",cancel);canvas.removeEventListener("pointerup",finish);
   canvas.removeEventListener("webglcontextlost",callbacks.unavailable);
   controls.removeEventListener("change",invalidate);controls.removeEventListener("start",onStart);controls.dispose();
   geo.dispose();[podium,grass,inset,silver,windowMat,amber,...roof].forEach(m=>m.dispose());renderer.dispose();canvas.remove();
  }
 };
}
