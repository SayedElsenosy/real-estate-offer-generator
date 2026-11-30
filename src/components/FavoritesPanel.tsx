"use client";
import {useEffect,useState} from "react";
import {useLanguage} from "@/components/LanguageProvider";
import {favoriteKey,normalizeFavorites,toggleFavorite,type FavoriteUnit} from "@/lib/favorites";
import {budgetSchedule,paymentPeaks,type BudgetUnit,type BudgetProject} from "@/lib/budget-search";
import {isAvailable} from "@/lib/availability";
import {isUnitPlanEligible} from "@/lib/unit-plan-eligibility";
const storage="atelier-favorites-v1";
const read=()=>{try{return normalizeFavorites(JSON.parse(localStorage.getItem(storage)||"[]"));}catch{return [];}};
function useFavorites(){
 const [rows,setRows]=useState<FavoriteUnit[]>([]);
 useEffect(()=>{const sync=()=>setRows(read());sync();window.addEventListener("storage",sync);window.addEventListener("atelier-favorites",sync);return()=>{window.removeEventListener("storage",sync);window.removeEventListener("atelier-favorites",sync);};},[]);
 function toggle(u:FavoriteUnit){const next=toggleFavorite(read(),u);try{localStorage.setItem(storage,JSON.stringify(next));}catch{return;}setRows(next);window.dispatchEvent(new Event("atelier-favorites"));}
 return {rows,toggle};
}
export function FavoriteButton({unit}:{unit:FavoriteUnit}){
 const {language}=useLanguage(),ar=language==="ar",{rows,toggle}=useFavorites(),active=rows.some(u=>favoriteKey(u)===favoriteKey(unit));
 return <button type="button" className="btn soft" aria-pressed={active} onClick={()=>toggle(unit)}>{active?(ar?"♥ إزالة من المفضلة":"♥ Remove favorite"):(ar?"♡ إضافة للمفضلة والمقارنة":"♡ Save to favorites & compare")}</button>;
}
type Entry={ref:FavoriteUnit;project?:BudgetProject;unit?:BudgetUnit;error?:boolean;at?:number};
export function FavoritesPanel({onNavigate}:{onNavigate:(href:string)=>void}){
 const {language}=useLanguage(),ar=language==="ar",t=(en:string,a:string)=>ar?a:en,{rows,toggle}=useFavorites();
 const [open,setOpen]=useState(false),[entries,setEntries]=useState<Entry[]>([]),[loading,setLoading]=useState(false),[error,setError]=useState(false),[selected,setSelected]=useState<string[]>([]),[plans,setPlans]=useState<Record<string,string>>({}),[retry,setRetry]=useState(0);
 const rowKey=JSON.stringify(rows);
 useEffect(()=>{if(!open)return;const ac=new AbortController();let running=false;
 async function load(){if(running||document.visibilityState==="hidden")return;running=true;setLoading(true);setError(false);
 try{
 const list=JSON.parse(rowKey) as FavoriteUnit[];
 if(!list.length){setEntries([]);return;}
 const r=await fetch("/api/studio/bootstrap",{cache:"no-store",signal:ac.signal});if(!r.ok)throw Error();const projects=(await r.json()).projects as BudgetProject[];
 const found:Entry[]=[];
 for(const id of [...new Set(list.map(u=>u.projectId))]){
 const refs=list.filter(u=>u.projectId===id),project=projects.find(p=>p.id===id);
 if(!project){found.push(...refs.map(ref=>({ref,error:true})));continue;}
 try{const r=await fetch("/api/inventory?"+new URLSearchParams({projectId:id,includeFloors:"0"}),{cache:"no-store",signal:ac.signal});if(!r.ok)throw Error();const data=await r.json() as {units:BudgetUnit[];lastReadAt:number};
 for(const ref of refs){const matches=data.units.filter(u=>favoriteKey({projectId:id,code:u.code,floor:u.floor})===favoriteKey(ref));found.push({ref,project,unit:matches.length===1?matches[0]:undefined,at:data.lastReadAt,error:matches.length>1});}
 }catch{if(ac.signal.aborted)return;found.push(...refs.map(ref=>({ref,project,error:true})));}
 }
 if(!ac.signal.aborted)setEntries(found);
 }catch{if(!ac.signal.aborted){setEntries([]);setError(true);}}finally{running=false;if(!ac.signal.aborted)setLoading(false);}
 }
 void load();const timer=setInterval(()=>void load(),30000);return()=>{ac.abort();clearInterval(timer);};},[open,rowKey,retry]);
 const compared=selected.filter(k=>rows.some(r=>favoriteKey(r)===k)).map(k=>entries.find(e=>favoriteKey(e.ref)===k)).filter((e):e is Entry=>!!e);
 const money=(v:string|number)=>new Intl.NumberFormat(ar?"ar-EG":"en-EG",{maximumFractionDigits:2}).format(Number(String(v).replace(/[,\s]/g,"")))+" "+t("EGP","جنيه");
 function availablePlans(e:Entry){return e.unit&&isAvailable(e.unit.status)?(e.project?.paymentPlans||[]).filter(p=>isUnitPlanEligible(e.ref.projectId,e.unit!,p)):[];}
 function planFor(e:Entry){const options=availablePlans(e);return options.find(p=>p.id===plans[favoriteKey(e.ref)])||options[0];}
 function schedule(e:Entry){const p=planFor(e);if(!p||!e.unit)return null;try{return budgetSchedule(e.ref.projectId,e.unit,p,new Date());}catch{return null;}}
 function go(e:Entry){setOpen(false);onNavigate("/studio?"+new URLSearchParams({projectId:e.ref.projectId,unitCode:e.ref.code,unitFloor:e.ref.floor,...(planFor(e)?{planId:planFor(e)!.id}:{})}));}
 return <div className="atelier-favorites" dir={ar?"rtl":"ltr"}><button className="atelier-bell" type="button" aria-label={t("Favorites and comparison","المفضلة والمقارنة")} aria-expanded={open} onClick={()=>setOpen(v=>!v)}><svg viewBox="0 0 24 24" fill={rows.length?"#397e61":"none"} stroke="currentColor" strokeWidth="1.7"><path d="M12 21 3.5 12.5A5.5 5.5 0 0 1 12 5.5a5.5 5.5 0 0 1 8.5 7Z"/></svg>{rows.length>0&&<b>{rows.length}</b>}</button>
 {open&&<section className="atelier-favorite-window" role="dialog" aria-label={t("Favorites and comparison","المفضلة والمقارنة")}><header className="between"><h2>{t("Favorites & comparison","المفضلة والمقارنة")}</h2><button className="btn soft" onClick={()=>setOpen(false)}>×</button></header><p className="muted">{t("Saved on this browser. Pick up to four units to compare current plans and prices.","محفوظة على المتصفح ده. اختار لحد أربع وحدات للمقارنة بالأسعار وأنظمة السداد الحالية.")}</p><button className="btn soft" disabled={loading} onClick={()=>setRetry(v=>v+1)}>{loading?t("Updating…","جاري التحديث…"):t("Refresh live data","تحديث الإتاحات")}</button>
 {error&&<p className="notice">{t("Could not load current inventory","تعذر تحميل المخزون الحالي")}</p>}
 {!rows.length?<p>{t("Save a unit from the offer studio first.","ضيف وحدة من استوديو الأوفرات الأول.")}</p>:<div className="favorite-list">{rows.map(ref=>{const k=favoriteKey(ref),e=entries.find(e=>favoriteKey(e.ref)===k);return <div className="favorite-item" key={k}><label><input type="checkbox" checked={selected.includes(k)} disabled={!selected.includes(k)&&selected.length>=4} onChange={x=>setSelected(old=>x.target.checked?[...old,k]:old.filter(v=>v!==k))}/> <b>{e?.project?.name||ref.projectId} · {ref.code}</b></label><small>{ref.floor} · {e?.unit?e.unit.area+" m² · "+(isAvailable(e.unit.status)?money(e.unit.price):t("Unavailable","غير متاحة")):e?.error?t("Verification failed","تعذر التحقق"):e?t("Not in inventory","غير موجودة بالمخزون"):"—"}</small><div className="actionline"><button className="btn soft" onClick={()=>{toggle(ref);setSelected(old=>old.filter(v=>v!==k));}}>{t("Remove","إزالة")}</button>{e?.unit&&isAvailable(e.unit.status)&&<button className="btn" onClick={()=>go(e)}>{t("Open unit","فتح الوحدة")}</button>}</div></div>;})}</div>}
 {compared.length>0&&<><h3>{t("Live comparison","المقارنة المباشرة")}</h3><div className="favorite-comparison">{compared.map(e=>{const s=schedule(e),p=planFor(e);return <article className="favorite-item" key={favoriteKey(e.ref)}><b>{e.project?.name} · {e.ref.code}</b><small>{e.unit?.type||"—"} · {e.unit?.area||"—"} m²</small><span>{e.unit&&isAvailable(e.unit.status)?t("Available","متاحة"):t("Unavailable / unverified","غير متاحة / غير مؤكدة")}</span>{p&&<select className="field" aria-label={t("Payment plan","نظام السداد")} value={p.id} onChange={x=>setPlans(old=>({...old,[favoriteKey(e.ref)]:x.target.value}))}>{availablePlans(e).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>}{s&&<dl>{[[t("Sale price","السعر"),money(s.totalPrice)],[t("Down","المقدم"),money(s.downPayment)],[t("Second down","المقدم الثاني"),money(s.secondDownPayment)],[t("Peak payment","أعلى دفعة دورية"),money((s.installmentIntervalMonths===3?paymentPeaks(s).quarterly:paymentPeaks(s).monthly)/100)+" / "+(s.installmentIntervalMonths===3?t("quarter","ربع سنة"):t("month","شهر"))],[t("Term","المدة"),s.durationMonths+" "+t("months","شهر")],[t("Maintenance","الصيانة"),money(s.maintenance)]].map(([k,v])=><div className="detailrow" key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}{p&&<button className="btn" onClick={()=>go(e)}>{t("Open offer","فتح الأوفر")}</button>}</article>;})}</div></>}
 </section>}</div>;
}
