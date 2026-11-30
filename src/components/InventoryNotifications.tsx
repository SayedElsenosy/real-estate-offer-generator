"use client";
import {useEffect,useRef,useState} from "react";
import {useLanguage} from "@/components/LanguageProvider";
import {PushControls} from "@/components/PushControls";
import type {Notice} from "@/lib/activity-store";
type Project={id:string;name:string};
type Follow={project:string;unit:string;floor:string};
const readLocal=<T,>(key:string,fallback:T):T=>{try{return JSON.parse(localStorage.getItem(key)||"null")??fallback;}catch{return fallback;}};
const save=(key:string,value:unknown)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
export function InventoryNotifications({projects,onNavigate,home=false}:{projects:Project[];onNavigate?:(href:string)=>void;home?:boolean}){
 const {language}=useLanguage(),ar=language==="ar",t=(en:string,a:string)=>ar?a:en;
 const [open,setOpen]=useState(false),[notices,setNotices]=useState<Notice[]>([]),[seen,setSeen]=useState<string[]>([]),[follows,setFollows]=useState<Follow[]>([]),[only,setOnly]=useState(false),[project,setProject]=useState(""),[unit,setUnit]=useState(""),[floor,setFloor]=useState(""),[error,setError]=useState(false),[busy,setBusy]=useState(false),[loaded,setLoaded]=useState(false);
 const running=useRef(false),scope=useRef(home);scope.current=home;
 const key=JSON.stringify(projects.map(p=>p.id));
 useEffect(()=>{setSeen(readLocal("atelier-notice-seen",[]));setFollows(readLocal("atelier-notice-follows",[]));setLoaded(true);},[]);
 useEffect(()=>{if(loaded){save("atelier-notice-seen",seen);save("atelier-notice-follows",follows);}},[seen,follows,loaded]);
 useEffect(()=>{
 const ac=new AbortController();
 async function feed(){try{const r=await fetch("/api/notifications",{cache:"no-store",signal:ac.signal});if(!r.ok)throw Error();const b=await r.json();if(!ac.signal.aborted){setNotices(b.notices);setError(false);}}catch{if(!ac.signal.aborted)setError(true);}}
 async function scan(){
 if(running.current||document.visibilityState==="hidden"||scope.current)return;
 running.current=true;
 try{for(const id of JSON.parse(key) as string[]){if(ac.signal.aborted)return;await fetch("/api/inventory?"+new URLSearchParams({projectId:id,includeFloors:"0"}),{cache:"no-store",signal:ac.signal}).catch(()=>{});}await feed();}finally{running.current=false;}
 }
 void feed();const f=setInterval(()=>{if(document.visibilityState==="visible")void feed();},30000);const s=setInterval(()=>void scan(),180000);
 async function registerBrowser(){
 if(ac.signal.aborted||document.visibilityState==="hidden")return;
 const day=new Date().toLocaleDateString("en-CA",{timeZone:"Africa/Cairo"});
 let browser=readLocal<{id:string;sentDay?:string}|null>("atelier-browser-identity-v1",null);
 if(!browser||!(/^[0-9a-f-]{36}$/i.test(browser.id))){browser={id:crypto.randomUUID()};save("atelier-browser-identity-v1",browser);}
 if(browser.sentDay===day)return;
 try{const r=await fetch("/api/activity",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind:"browser",id:browser.id}),signal:ac.signal});if(r.ok)save("atelier-browser-identity-v1",{id:browser.id,sentDay:day});}catch{}
 }
 void registerBrowser();const activityTimer=setInterval(()=>void registerBrowser(),60000);
 const wake=()=>{if(document.visibilityState==="visible"){void registerBrowser();void feed();}};
 document.addEventListener("visibilitychange",wake);
 return()=>{ac.abort();clearInterval(f);clearInterval(s);clearInterval(activityTimer);document.removeEventListener("visibilitychange",wake);};
 },[key]);
 const match=(n:Notice)=>follows.some(f=>f.project===n.project_id&&(!f.unit||f.unit.toUpperCase()===n.unit_code.toUpperCase()&&(!f.floor||f.floor===n.floor)));
 const visible=notices.filter(n=>!only||match(n)),unread=visible.filter(n=>!seen.includes(n.id)).length;
 function mark(ids:string[]){setSeen(old=>[...new Set([...old,...ids])].slice(-600));}
 function addFollow(){if(!project)return;const f={project,unit:unit.trim(),floor:floor.trim()};setFollows(old=>old.some(x=>JSON.stringify(x)===JSON.stringify(f))?old:[...old,f]);setUnit("");setFloor("");}
 async function refresh(){
 if(busy)return;setBusy(true);
 try{for(const p of projects)await fetch("/api/inventory?"+new URLSearchParams({projectId:p.id,includeFloors:"0"}),{cache:"no-store"}).catch(()=>{});
 const r=await fetch("/api/notifications",{cache:"no-store"});if(!r.ok)throw Error();setNotices((await r.json()).notices);setError(false);}catch{setError(true);}finally{setBusy(false);}
 }
 function go(n:Notice){mark([n.id]);const href=n.unit_code?"/studio?"+new URLSearchParams({projectId:n.project_id,unitCode:n.unit_code,unitFloor:n.floor}):"/studio?"+new URLSearchParams({projectId:n.project_id,view:"overview"});setOpen(false);if(onNavigate)onNavigate(href);else location.assign(href);}
 const title=(n:Notice)=>(({new_unit:t("New unit","وحدة جديدة"),available:t("Available again","وحدة أصبحت متاحة"),unavailable:t("Availability changed","تغيرت حالة الوحدة"),price:t("Price changed","تغير السعر"),plan_added:t("New payment plan","نظام سداد جديد"),plan_removed:t("Payment plan removed","حذف نظام سداد"),plan_changed:t("Payment plan updated","تعديل نظام سداد")} as Record<string,string>)[n.kind]||n.kind);
 const money=(v:string|null)=>v===null?"—":new Intl.NumberFormat(ar?"ar-EG":"en-EG",{maximumFractionDigits:2}).format(Number(v))+" "+t("EGP","جنيه");
 return <div className="atelier-notifications" dir={ar?"rtl":"ltr"}>
 <button type="button" className="atelier-bell" aria-label={t("Inventory notifications","إشعارات المخزون")} aria-expanded={open} onClick={()=>setOpen(v=>!v)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>{unread>0&&<b>{unread>99?"99+":unread}</b>}</button>
 {open&&<section className="atelier-notice-window" role="dialog" aria-label={t("Notifications","الإشعارات")}><header><strong>{t("Inventory notifications","إشعارات المخزون")}</strong><button className="btn soft" onClick={()=>setOpen(false)}>×</button></header>
 <div className="actionline"><button className="btn soft" onClick={()=>void refresh()} disabled={busy}>{busy?t("Checking…","جاري الفحص…"):t("Check all projects","فحص كل المشاريع")}</button><button className="btn soft" onClick={()=>mark(visible.map(n=>n.id))}>{t("Mark all read","قراءة الكل")}</button></div>
 <details><summary>{t("Follow projects and units","متابعة المشاريع والوحدات")}</summary><div className="stack"><select className="field" value={project} onChange={e=>setProject(e.target.value)}><option value="">{t("Select project","اختر المشروع")}</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><input className="field" placeholder={t("Unit code (optional)","كود الوحدة (اختياري)")} value={unit} onChange={e=>setUnit(e.target.value)}/><input className="field" placeholder={t("Floor (optional)","الدور (اختياري)")} value={floor} onChange={e=>setFloor(e.target.value)}/><button className="btn" disabled={!project} onClick={addFollow}>{t("Follow","متابعة")}</button>{follows.map((f,i)=><div className="between" key={i}><small>{projects.find(p=>p.id===f.project)?.name||f.project} {f.unit} {f.floor}</small><button className="btn soft" onClick={()=>setFollows(old=>old.filter((_,j)=>i!==j))}>{t("Remove","إلغاء")}</button></div>)}</div></details>
 <PushControls follows={follows}/>
 <label className="budget-check"><input type="checkbox" checked={only} onChange={e=>setOnly(e.target.checked)}/>{t("Followed only","المتابَعة فقط")}</label>
 {error&&<p className="notice">{t("Could not refresh notifications.","تعذر تحديث الإشعارات.")}</p>}
 <div className="atelier-notice-list">{visible.map(n=><button type="button" className={"atelier-notice-item"+(seen.includes(n.id)?"":" unread")} key={n.id} onClick={()=>go(n)}><strong>{title(n)}</strong><small>{n.project_name} {n.unit_code} {n.floor}</small><span>{n.kind==="price"?money(n.old_value)+" ← "+money(n.new_value):[n.old_value,n.new_value].filter(Boolean).join(" ← ")}</span><small>{new Date(n.created_at).toLocaleString(ar?"ar-EG":"en-EG")}</small></button>)}{!visible.length&&<p className="muted">{t("No detected changes yet. The first successful scan establishes a baseline.","لا توجد تغييرات مرصودة حتى الآن. أول قراءة ناجحة تحدد نقطة البداية.")}</p>}</div>
 <small className="muted">{t("Changes are detected during live inventory reads. Follow preferences are saved on this browser.","التغييرات تُرصد أثناء قراءة المخزون المباشر. المتابعات محفوظة على هذا المتصفح.")}</small></section>}
 </div>;
}
