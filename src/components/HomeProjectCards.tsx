"use client";
import {useEffect,useState,type CSSProperties} from "react";
import {brandFor,brandImageUrl,type BrandImage} from "@/lib/project-branding";
import {workspaceHref} from "@/lib/workspace-navigation";
import {isAvailable} from "@/lib/availability";
type Project={id:string;name:string};
type Count={available:number|null;at:number};
function Artwork({project,image,logo=false,dark=false}:{project:Project;image?:BrandImage;logo?:boolean;dark?:boolean}){
 const [failed,setFailed]=useState(false);
 useEffect(()=>setFailed(false),[image?.key]);
 const crop=image?.crop;
 const style:CSSProperties=crop?{width:crop[4]/crop[2]*100+"%",height:crop[5]/crop[3]*100+"%",left:-crop[0]/crop[2]*100+"%",top:-crop[1]/crop[3]*100+"%"}:{};
 if(!image||failed)return <span className="project-brand-fallback" dir="ltr">{project.name}</span>;
 return <span className={"project-artwork"+(crop?" cropped":"")+(dark?" dark":"")} style={crop?{aspectRatio:crop[2]+"/"+crop[3],"--crop-ratio":crop[2]/crop[3]} as CSSProperties:undefined}><img src={brandImageUrl(project.id,image)} alt={logo?project.name:""} loading="lazy" decoding="async" onError={()=>setFailed(true)} style={style}/></span>;
}
function useCounts(projects:Project[]){
 const key=JSON.stringify(projects.map(p=>p.id));
 const [counts,setCounts]=useState<Record<string,Count>>({});
 useEffect(()=>{
 const ids=JSON.parse(key) as string[];const ac=new AbortController();let running=false;
 async function refresh(){
 if(running||document.visibilityState==="hidden"||ac.signal.aborted)return;running=true;
 try{for(const id of ids){
 if(ac.signal.aborted)return;
 try{
 const r=await fetch("/api/inventory?"+new URLSearchParams({projectId:id,includeFloors:"0"}),{cache:"no-store",signal:ac.signal});
 if(!r.ok)throw Error("inventory unavailable");
 const data=await r.json() as {units?:{status:string}[];lastReadAt?:number};
 if(!Array.isArray(data.units))throw Error("invalid inventory");
 const available=data.units.filter(u=>isAvailable(u.status)).length;
 if(!ac.signal.aborted)setCounts(c=>({...c,[id]:{available,at:data.lastReadAt||Date.now()}}));
 }catch{if(!ac.signal.aborted)setCounts(c=>({...c,[id]:{available:null,at:Date.now()}}));}
 }}finally{running=false;}
 }
 void refresh();const timer=setInterval(()=>void refresh(),30000);
 const visible=()=>{if(document.visibilityState==="visible")void refresh();};document.addEventListener("visibilitychange",visible);
 return()=>{ac.abort();clearInterval(timer);document.removeEventListener("visibilitychange",visible);};
 },[key]);
 return counts;
}
export function HomeProjectCards({projects,ar,libraryOnly=false}:{projects:Project[];ar:boolean;libraryOnly?:boolean}){
 const counts=useCounts(libraryOnly?[]:projects);
 return <div className="project-grid branded-project-grid">{projects.map((p,i)=>{
 const b=brandFor(p.id),count=counts[p.id],mainHref=workspaceHref(libraryOnly?"marketing":"overview",p.id);
 return <article className={"project-tile branded-project "+b.palette} key={p.id} style={{"--project-accent":b.accent,animationDelay:Math.min(i,8)*45+"ms"} as CSSProperties}>
 <a className="project-brand-hero" href={mainHref} aria-label={p.name}>
 {b.cover?<div className="project-cover"><Artwork project={p} image={b.cover}/></div>:null}
 <div className={"project-logo-panel"+(b.darkLogo?" dark":"")+(b.cover?" over-cover":"")}><Artwork project={p} image={b.logo} logo dark={b.darkLogo}/></div>
 <span className="project-arrow" aria-hidden="true">{ar?"↖":"↗"}</span></a>
 <div className="project-tile-body"><span className="project-category">{ar?b.ar:b.en}</span><h2 dir="auto"><a href={mainHref}>{p.name}</a></h2>
 {!libraryOnly&&<div className="project-availability" title={count?.at?new Date(count.at).toLocaleTimeString():""}><i aria-hidden="true"/><b>{count?.available==null?"—":new Intl.NumberFormat(ar?"ar-EG":"en-EG").format(count.available)}</b><span>{count&&count.available===null?(ar?"تعذر التحديث":"Unavailable"):(ar?"وحدة متاحة":"available units")}</span></div>}
 <div className="project-card-links"><a className="project-primary-link" href={mainHref}>{libraryOnly?(ar?"عرض المواد":"Explore materials"):(ar?"عرض التفاصيل":"View details")} <span aria-hidden="true">{ar?"←":"→"}</span></a>
 {!libraryOnly&&<div className="project-quicklinks"><a href={workspaceHref("studio",p.id)}>{ar?"الأوفرات":"Offers"}</a><a href={workspaceHref("plans",p.id)}>{ar?"المخطط":"Plans"}</a><a href={workspaceHref("marketing",p.id)}>{ar?"المكتبة":"Library"}</a></div>}</div>
 </div></article>;
 })}</div>;
}
