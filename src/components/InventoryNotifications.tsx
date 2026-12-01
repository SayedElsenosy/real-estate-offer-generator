"use client";
import {useEffect,useRef,useState} from "react";
import {useLanguage} from "@/components/LanguageProvider";
import {useNoticeFollows} from "@/hooks/useNoticeFollows";
import {filterNotices,priceDelta,noticeCategory} from "@/lib/notification-filters";
import {PushControls} from "@/components/PushControls";
import type {Notice} from "@/lib/activity-store";
type Project={id:string;name:string};

const readLocal=<T,>(key:string,fallback:T):T=>{try{return JSON.parse(localStorage.getItem(key)||"null")??fallback;}catch{return fallback;}};
const save=(key:string,value:unknown)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
export function InventoryNotifications({projects,onNavigate,home=false,embedded=false,onUnreadChange}:{projects:Project[];onNavigate?:(href:string)=>void;home?:boolean;embedded?:boolean;onUnreadChange?:(count:number)=>void}){
 const {language}=useLanguage(),ar=language==="ar",t=(en:string,a:string)=>ar?a:en;
 const [open,setOpen]=useState(false),[notices,setNotices]=useState<Notice[]>([]),[seen,setSeen]=useState<string[]>([]),[only,setOnly]=useState(false),[project,setProject]=useState(""),[unit,setUnit]=useState(""),[floor,setFloor]=useState(""),[error,setError]=useState(false),[busy,setBusy]=useState(false),[loaded,setLoaded]=useState(false);
 const {follows,add,remove}=useNoticeFollows();
 const [filterProject,setFilterProject]=useState(""),[filterCategory,setFilterCategory]=useState(""),[onlyUnread,setOnlyUnread]=useState(false),[lastFeed,setLastFeed]=useState(0),[failedProjects,setFailedProjects]=useState<string[]>([]);
 const running=useRef(false),scope=useRef(home);scope.current=home;
 const key=JSON.stringify(projects.map(p=>p.id));
 useEffect(()=>{const saved=readLocal<unknown>("atelier-notice-seen",[]);setSeen(Array.isArray(saved)?saved.filter((x):x is string=>typeof x==="string"):[]);setLoaded(true);},[]);
 useEffect(()=>{if(loaded){save("atelier-notice-seen",seen);}},[seen,loaded]);
 useEffect(()=>{
 const ac=new AbortController();
 async function feed(){try{const r=await fetch("/api/notifications",{cache:"no-store",signal:ac.signal});if(!r.ok)throw Error();const b=await r.json();if(!ac.signal.aborted){if(!Array.isArray(b.notices))throw Error();setNotices(b.notices);setLastFeed(Date.now());setError(false);}}catch{if(!ac.signal.aborted)setError(true);}}
 async function scan(){
 if(running.current||document.visibilityState==="hidden"||scope.current)return;
 running.current=true;
 try{const failed:string[]=[];for(const id of JSON.parse(key) as string[]){if(ac.signal.aborted)return;try{const r=await fetch("/api/inventory?"+new URLSearchParams({projectId:id,includeFloors:"0"}),{cache:"no-store",signal:ac.signal});if(!r.ok)failed.push(id);}catch{failed.push(id);}}if(!ac.signal.aborted)setFailedProjects(failed);await feed();}finally{running.current=false;}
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
 const visible=filterNotices(notices,seen,follows,{project:filterProject,category:filterCategory,onlyFollowed:only,onlyUnread});
 const unread=notices.filter(n=>!seen.includes(n.id)).length;
 useEffect(()=>{if(loaded)onUnreadChange?.(unread);},[loaded,unread,onUnreadChange]);
 const counts={opportunities:visible.filter(n=>noticeCategory(n)==="opportunities").length,prices:visible.filter(n=>n.kind==="price").length,plans:visible.filter(n=>noticeCategory(n)==="plans").length};
 function mark(ids:string[]){setSeen(old=>[...new Set([...old,...ids])].slice(-600));}
 function addFollow(){if(!project)return;if(add({project,unit:unit.trim(),floor:floor.trim()})){setUnit("");setFloor("");}}
 async function refresh(){
 if(busy||running.current)return;setBusy(true);running.current=true;
 try{const failed:string[]=[];for(const p of projects){try{const r=await fetch("/api/inventory?"+new URLSearchParams({projectId:p.id,includeFloors:"0"}),{cache:"no-store"});if(!r.ok)failed.push(p.id);}catch{failed.push(p.id);}}setFailedProjects(failed);
 const r=await fetch("/api/notifications",{cache:"no-store"});if(!r.ok)throw Error();const b=await r.json();if(!Array.isArray(b.notices))throw Error();setNotices(b.notices);setLastFeed(Date.now());setError(false);}catch{setError(true);}finally{running.current=false;setBusy(false);}
 }
 function go(n:Notice){mark([n.id]);const href=n.unit_code?"/studio?"+new URLSearchParams({projectId:n.project_id,unitCode:n.unit_code,unitFloor:n.floor}):"/studio?"+new URLSearchParams({projectId:n.project_id,view:"overview"});setOpen(false);if(onNavigate)onNavigate(href);else location.assign(href);}
 const title=(n:Notice)=>(({new_unit:t("New unit","وحدة جديدة"),available:t("Available again","وحدة أصبحت متاحة"),unavailable:t("Availability changed","تغيرت حالة الوحدة"),price:(priceDelta(n)?.amount??0)<0?t("Price decreased","انخفاض السعر"):(priceDelta(n)?.amount??0)>0?t("Price increased","ارتفاع السعر"):t("Price changed","تغير السعر"),discount_changed:t("Discount changed","تغير الخصم"),plan_added:t("New payment plan","نظام سداد جديد"),plan_removed:t("Payment plan removed","حذف نظام سداد"),plan_changed:t("Payment plan updated","تعديل نظام سداد")} as Record<string,string>)[n.kind]||n.kind);
 const money=(v:string|null)=>v===null?"—":new Intl.NumberFormat(ar?"ar-EG":"en-EG",{maximumFractionDigits:2}).format(Number(v))+" "+t("EGP","جنيه");
 return <div className={"atelier-notifications"+(embedded?" admin-notifications-inline":"")} dir={ar?"rtl":"ltr"}>
 {!embedded&&<button type="button" className="atelier-bell" aria-label={t("Inventory notifications","إشعارات المخزون")} aria-expanded={open} onClick={()=>setOpen(v=>!v)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>{unread>0&&<b>{unread>99?"99+":unread}</b>}</button>}
 {(open||embedded)&&<section className="atelier-notice-window" role={embedded?"region":"dialog"} aria-label={t("Notifications","الإشعارات")}><header><strong>{t("Inventory notifications","إشعارات المخزون")}</strong>{!embedded&&<button className="btn soft" onClick={()=>setOpen(false)}>×</button>}</header>
 <div className="actionline"><button className="btn soft" onClick={()=>void refresh()} disabled={busy}>{busy?t("Checking…","جاري الفحص…"):t("Check all projects","فحص كل المشاريع")}</button><button className="btn soft" onClick={()=>mark(visible.map(n=>n.id))}>{t("Mark displayed read","قراءة المعروض")}</button></div>
 <details><summary>{t("Follow projects and units","متابعة المشاريع والوحدات")}</summary><div className="stack"><select className="field" value={project} onChange={e=>setProject(e.target.value)}><option value="">{t("Select project","اختر المشروع")}</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><input className="field" maxLength={120} placeholder={t("Unit code (optional)","كود الوحدة (اختياري)")} value={unit} onChange={e=>setUnit(e.target.value)}/><input className="field" maxLength={80} placeholder={t("Floor (optional)","الدور (اختياري)")} value={floor} onChange={e=>setFloor(e.target.value)}/><button className="btn" disabled={!project||follows.length>=100} onClick={addFollow}>{t("Follow","متابعة")}</button>{follows.map((f,i)=><div className="between" key={i}><small>{projects.find(p=>p.id===f.project)?.name||f.project} {f.unit} {f.floor}</small><button className="btn soft" onClick={()=>remove(f)}>{t("Remove","إلغاء")}</button></div>)}</div></details>
 <PushControls follows={follows}/>
 <div className="notice-filter-summary" style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:6}}>{[[t("Opportunities","فرص جديدة"),counts.opportunities],[t("Prices","أسعار"),counts.prices],[t("Payment plans","أنظمة سداد"),counts.plans]].map(([label,count])=><div key={label} style={{padding:8,background:"#f3f7f3",borderRadius:9,textAlign:"center"}}><b style={{display:"block",fontSize:20}}>{count}</b><small>{label}</small></div>)}</div>
 <label>{t("Project","المشروع")}<select className="field" value={filterProject} onChange={e=>setFilterProject(e.target.value)}><option value="">{t("All projects","كل المشاريع")}</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
 <label>{t("Change type","نوع التغيير")}<select className="field" value={filterCategory} onChange={e=>setFilterCategory(e.target.value)}>{[["",t("All changes","كل التغييرات")],["opportunities",t("New / available again","وحدات جديدة أو عادت للإتاحة")],["prices",t("All price changes","كل تغييرات الأسعار")],["price_down",t("Price decreases","انخفاض الأسعار")],["price_up",t("Price increases","ارتفاع الأسعار")],["availability",t("Availability","تغير الإتاحة")],["plans",t("Plans and discounts","أنظمة السداد والخصومات")]].map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
 <label className="budget-check"><input type="checkbox" checked={onlyUnread} onChange={e=>setOnlyUnread(e.target.checked)}/>{t("Unread only","غير المقروءة فقط")}</label>
 <label className="budget-check"><input type="checkbox" checked={only} onChange={e=>setOnly(e.target.checked)}/>{t("Followed only","المتابَعة فقط")}</label>
 {lastFeed>0&&<small className="muted">{t("Last feed refresh: ","آخر تحديث للإشعارات: ")}{new Date(lastFeed).toLocaleTimeString(ar?"ar-EG":"en-EG")}</small>}
 {failedProjects.length>0&&<p className="notice">{t("Inventory scan failed for: ","تعذر فحص مخزون: ")}{failedProjects.map(id=>projects.find(p=>p.id===id)?.name||id).join(" · ")}</p>}
 {error&&<p className="notice">{t("Could not refresh notifications.","تعذر تحديث الإشعارات.")}</p>}
 <div className="atelier-notice-list">{visible.map(n=><button type="button" className={"atelier-notice-item"+(seen.includes(n.id)?"":" unread")} key={n.id} onClick={()=>go(n)}><strong>{title(n)}</strong><small>{n.project_name} {n.unit_code} {n.floor}</small><span>{n.kind==="price"?money(n.old_value)+" ← "+money(n.new_value):[n.old_value,n.new_value].filter(Boolean).join(" ← ")}</span>{priceDelta(n)&&<small style={{color:priceDelta(n)!.amount<0?"#207c55":"#9c472d",fontWeight:700}}>{priceDelta(n)!.amount<0?"−":"+"}{money(String(Math.abs(priceDelta(n)!.amount)))} · {Math.abs(priceDelta(n)!.pct).toFixed(2)}%</small>}<small>{new Date(n.created_at).toLocaleString(ar?"ar-EG":"en-EG")}</small></button>)}{!visible.length&&<p className="muted">{notices.length?t("No notifications match these filters.","لا توجد إشعارات مطابقة للفلاتر."):t("No detected changes yet. The first successful scan establishes a baseline.","لا توجد تغييرات مرصودة حتى الآن. أول قراءة ناجحة تحدد نقطة البداية.")}</p>}</div>
 <small className="muted">{t("Changes are detected during live inventory reads. Follow preferences are saved on this browser.","التغييرات تُرصد أثناء قراءة المخزون المباشر. المتابعات محفوظة على هذا المتصفح.")}</small></section>}
 </div>;
}
