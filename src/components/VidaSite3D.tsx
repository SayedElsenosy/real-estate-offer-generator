"use client";
import {useEffect,useRef,useState} from "react";
import type {VidaScene} from "@/lib/vida-3d-scene";
import {vidaSiteBuildings} from "@/lib/vida-site-map";

type Props={
 language:"ar"|"en";building:number;floors:readonly string[];floor:string;
 onBuilding:(id:number)=>void;onFloor:(floor:string)=>void;onMap:()=>void
};
export function VidaSite3D(p:Props){
 const t=(en:string,ar:string)=>p.language==="ar"?ar:en;
 const [ready,setReady]=useState(false);
 const [available,setAvailable]=useState(true);
 const [focused,setFocused]=useState(false);
 const scene=useRef<VidaScene|null>(null);
 const viewport=useRef<HTMLDivElement>(null);
 const latest=useRef(p);latest.current=p;
 function selectBuilding(id:number){setFocused(true);latest.current.onBuilding(id);}
 const selectRef=useRef(selectBuilding);selectRef.current=selectBuilding;
 useEffect(()=>{
   let alive=true;
   void import("@/lib/vida-3d-scene").then(({mountVidaScene})=>{
     if(!alive||!viewport.current)return;
     scene.current=mountVidaScene(viewport.current,{
       building:(id)=>selectRef.current(id),floor:(name)=>latest.current.onFloor(name),
       unavailable:()=>{if(alive)setAvailable(false);}
     });
     setReady(true);
   }).catch(()=>{if(alive)setAvailable(false);});
   return ()=>{alive=false;scene.current?.dispose();scene.current=null;};
 },[]);
 const floorKey=JSON.stringify(p.floors);
 useEffect(()=>{
   if(!ready||!available)return;
   scene.current?.show(focused?p.building:null,JSON.parse(floorKey) as string[]);
   scene.current?.highlight(latest.current.floor);
 },[ready,available,focused,p.building,floorKey]);
 useEffect(()=>{if(ready&&available)scene.current?.highlight(p.floor);},[ready,available,p.floor]);
 return <div aria-label={t("VIDA interactive 3D model","مجسم فيدا التفاعلي ثلاثي الأبعاد")}>
   <div style={{position:"relative",background:"#102324",borderRadius:16,overflow:"hidden",color:"#f1f5e8"}}>
     <div ref={viewport} style={{height:"clamp(290px,53vh,510px)"}}/>
     <div style={{pointerEvents:"none",position:"absolute",insetInlineStart:14,top:14,borderRadius:8,padding:"8px 11px",background:"#0c2023e8",fontSize:12}}>
       <span style={{color:"#ffcc8d"}}>VIDA / 3D</span><br/>
       {focused?t("Building","مبنى")+" "+p.building:t("Site overview","نظرة على المشروع")}
     </div>
     {(!ready||!available)&&<p role="status" style={{position:"absolute",insetInline:16,top:"42%",margin:0,textAlign:"center"}}>
       {available?t("Loading interactive model…","جاري تحميل المجسم…"):t("3D is unavailable on this device. You can still use the 2D map.","العرض الثلاثي مش متاح على الجهاز ده. تقدر تستخدم الخريطة الأصلية.")}
     </p>}
   </div>
   {available&&<div style={{display:"flex",flexWrap:"wrap",gap:7,marginTop:9}}>
     <button type="button" className="btn soft" disabled={!ready} onClick={()=>scene.current?.orbit(-1)} aria-label={t("Rotate left","لف شمال")}>↶</button>
     <button type="button" className="btn soft" disabled={!ready} onClick={()=>scene.current?.orbit(1)} aria-label={t("Rotate right","لف يمين")}>↷</button>
     <button type="button" className="btn soft" disabled={!ready} onClick={()=>scene.current?.zoom(1)} aria-label={t("Zoom in","تكبير")}>＋</button>
     <button type="button" className="btn soft" disabled={!ready} onClick={()=>scene.current?.zoom(-1)} aria-label={t("Zoom out","تصغير")}>−</button>
     <button type="button" className="btn soft" disabled={!ready} onClick={()=>setFocused(false)}>{t("Show whole site","كل المشروع")}</button>
     <label>
       <span>{t("Building","المبنى")} </span>
       <select style={{width:"auto"}} value={focused?p.building:""} onChange={e=>e.target.value?selectBuilding(Number(e.target.value)):setFocused(false)}>
         <option value="">{t("All","الكل")}</option>
         {vidaSiteBuildings.map(b=><option value={b.id} key={b.id}>{b.id}</option>)}
       </select>
     </label>
   </div>}
   {!available&&<button type="button" className="btn soft" onClick={p.onMap}>{t("Use 2D map","افتح الخريطة الأصلية")}</button>}
   <p className="muted" style={{marginTop:10,fontSize:12}}>
     {t("Drag to orbit, pinch to zoom, and tap a building or one of its available floor labels. Massing, façades and heights are illustrative, not engineering geometry.","اسحب عشان تلف، وقرّب بإصبعين. اضغط على مبنى وبعدها اختار دور. شكل المباني والواجهات والارتفاعات للعرض فقط، مش رسومات هندسية.")}
   </p>
 </div>;
}
