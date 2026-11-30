"use client";
import {useEffect,useMemo,useState} from "react";
import {useLanguage} from "@/components/LanguageProvider";
import {UnitSourceDetails} from "@/components/UnitSourceDetails";
import {dynamicUnitShapes,partitionKey} from "@/lib/dynamic-unit-geometry";
import {inventoryMapState} from "@/lib/inventory-map-state";
import {kawnFloorKey,KAWN_FLOORS,KAWN_SOURCE_HASH,KAWN_ASSET_REVISION,type KawnFloorKey,type KawnFloorData} from "@/lib/kawn-plan-types";
type Unit={code:string;floor:string;status:string;price:string;area:string;type?:string};
const colors={available:"#32a56f",reserved:"#efb954",closed:"#94a3b8",unlisted:"#e35d70"};
export function KawnInteractiveMap({floor,inventory,selected,onSelect}:{floor:string;inventory:Unit[];selected:string;onSelect:(code:string)=>void}){
 const {language}=useLanguage();const t=(en:string,ar:string)=>language==="ar"?ar:en;
 const [model,setModel]=useState<KawnFloorData|null>(null),[error,setError]=useState(""),[zoom,setZoom]=useState(1),[query,setQuery]=useState("");
 const [filter,setFilter]=useState<"all"|"available"|"reserved"|"closed"|"unlisted">("all");
 useEffect(()=>{const c=new AbortController();setModel(null);setError("");setZoom(1);setQuery("");setFilter("all");
 fetch("/api/kawn-plan?floor="+encodeURIComponent(floor)+"&v="+KAWN_SOURCE_HASH+"-"+KAWN_ASSET_REVISION,{signal:c.signal}).then(async r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json() as Promise<KawnFloorData>}).then(d=>{if(!c.signal.aborted)setModel(d)}).catch(()=>{if(!c.signal.aborted)setError("Unable to load reference plan")});return()=>c.abort();
 },[floor]);
 const [showReview,setShowReview]=useState(true);
 const [reviewId,setReviewId]=useState("");
 const reviewAreas=model?.unassigned||[];
 const selectedReview=!selected?reviewAreas.find(s=>s.id===reviewId):undefined;
 useEffect(()=>{setReviewId("");},[floor]);
 const stock=useMemo(()=>inventory.filter(u=>kawnFloorKey(u.floor)===floor),[inventory,floor]);
 const matches=useMemo(()=>{const by=new Map<string,Unit[]>();for(const u of stock){const k=partitionKey(u.code);by.set(k,[...(by.get(k)||[]),u]);}
 return dynamicUnitShapes(model?.units||[],stock).map(shape=>{const rows=by.get(partitionKey(shape.code))||[];const live=rows.length===1?rows[0]:null;return {shape,live,state:live?inventoryMapState(live.status):"unlisted" as const};});},[model,stock]);
 const matched=new Set(matches.filter(x=>x.live).map(x=>x.live));
 const unmatched=stock.filter(u=>!matched.has(u));
 const active=matches.find(x=>partitionKey(x.shape.code)===partitionKey(selected));
 const chosen=active?.live||stock.find(u=>partitionKey(u.code)===partitionKey(selected));
 const q=partitionKey(query);
 const labels={available:t("Available","متاحة"),reserved:t("Reserved","محجوزة"),closed:t("Unavailable","غير متاحة"),unlisted:t("Not in sheet","غير موجودة بالشيت")};
 const vb=model?.viewBox.split(/\s+/).map(Number)||[0,0,1,1];
 return <section className="panel">
 <div className="between" style={{flexWrap:"wrap"}}><div><div className="eyebrow">KAWN / SALES REFERENCE</div><h2>{t("Interactive sales floor plan","المخطط البيعي التفاعلي")} — {model?.name||floor}</h2></div><div className="actionline"><button className="btn soft" onClick={()=>setZoom(z=>Math.max(1,z-.25))}>−</button><span>{Math.round(zoom*100)}%</span><button className="btn soft" onClick={()=>setZoom(z=>Math.min(5,z+.25))}>+</button></div></div>
 <div className="notice" style={{margin:"12px 0"}}>{t("New AutoCAD drawing. Approximate sales boundaries traced from the actual floor and printed unit codes. Areas and prices come from the live sheet.","ملف AutoCAD الجديد. حدود بيعية تقريبية من خطوط الدور والأكواد المطبوعة عليه، والأسعار والمساحات من الشيت المباشر.")}</div>
 {error&&<p role="alert" className="notice">{error}</p>}
 {!model&&!error&&<p>{t("Loading floor…","جاري تحميل المخطط…")}</p>}
 {model&&<>{(KAWN_FLOORS[floor as KawnFloorKey]?.sharedCodes.length||0)>0&&<p className="muted">{t("Two codes share one drawn office; independent boundaries are not specified:","كودان داخل مكتب واحد في الرسم دون حدود مستقلة:")} {KAWN_FLOORS[floor as KawnFloorKey].sharedCodes.join(" / ")}</p>}<div className="actionline" style={{margin:"12px 0"}}><input className="field" style={{width:210}} value={query} placeholder={t("Search unit code","ابحث بكود الوحدة")} onChange={e=>setQuery(e.target.value)}/>
 <button className={"btn "+(filter==="all"?"gold":"soft")} onClick={()=>setFilter("all")}>{t("All","الكل")} ({matches.length})</button>
 {(Object.keys(colors) as (keyof typeof colors)[]).map(k=><button key={k} className={"btn "+(filter===k?"gold":"soft")} onClick={()=>setFilter(k)}><span style={{width:10,height:10,borderRadius:"50%",background:colors[k]}}/>{labels[k]} ({matches.filter(x=>x.state===k).length})</button>)}{reviewAreas.length>0&&<button type="button" className="btn soft" aria-pressed={showReview} onClick={()=>{setShowReview(v=>!v);setReviewId("");}}><span style={{width:10,height:10,borderRadius:"50%",background:"#637da6"}}/>{t("Uncoded drawing areas","مساحات مرسومة بدون أكواد")} ({reviewAreas.length}) · {showReview?t("Shown","ظاهرة"):t("Hidden","مخفية")}</button>}</div>
 <div style={{overflow:"auto",maxHeight:"75vh",border:"1px solid #dce5de",borderRadius:12,background:"white"}}><svg viewBox={model.viewBox} style={{display:"block",width:zoom*100+"%",minWidth:720}} aria-label={t("Kawn floor plan","مخطط كاون")}>
 <image href={model.image} x={vb[0]} y={vb[1]} width={vb[2]} height={vb[3]} preserveAspectRatio="none"/>
 {showReview&&filter==="all"&&!q&&reviewAreas.map(s=><path key={s.id} d={s.d} fill="#637da6" fillOpacity={reviewId===s.id?.58:.20} stroke="#526b92" strokeWidth={reviewId===s.id?.7:.35} strokeDasharray="1 .6" role="button" tabIndex={0} aria-label={t("Uncoded drawing area","مساحة مرجعية بدون كود")} style={{cursor:"pointer"}} onClick={()=>{onSelect("");setReviewId(s.id);}} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onSelect("");setReviewId(s.id);}}}><title>{t("Reference area only — not a confirmed sales unit","مساحة مرجعية فقط — ليست وحدة بيع مؤكدة")}</title></path>)}
 {matches.map(x=>{const a=partitionKey(x.shape.code)===partitionKey(selected),show=(!q||partitionKey(x.shape.code).includes(q))&&(filter==="all"||filter===x.state);
 const inferred=x.shape.method==="typical-floor-inference";
 return <path key={x.shape.code} d={x.shape.d} fill={colors[x.state]} fillOpacity={a?.8:show?.54:.09} stroke={a?"#b17413":inferred?"#a86c18":"#234a39"} strokeWidth={a?.7:.3} strokeDasharray={inferred||x.shape.dynamicPartition?"1 .6":undefined} role="button" tabIndex={0} style={{cursor:"pointer"}} onClick={()=>{setReviewId("");onSelect(x.shape.code);}} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onSelect(x.shape.code);}}}><title>{x.live?.code||x.shape.code} — {labels[x.state]}{inferred?" · "+t("Inferred mapping","ربط تقريبي قيد المراجعة"):""}</title></path>;})}
 </svg></div>
 <p className="muted">{t("Live sheet units","وحدات الشيت")}: {stock.length} · {t("Mapped","مرتبطة")}: {matches.filter(x=>x.live).length} · {t("Awaiting mapping","تحتاج ربط")}: {unmatched.length}</p>
 </>}
 {reviewAreas.length>0&&<p className="muted">{t("Blue dashed areas are extracted from the current floor drawing without printed sales codes. They may be rooms or parts of units; no availability, price or offer is assigned.","المساحات الزرقاء المتقطعة مستخرجة من رسم الدور بدون أكواد بيع مطبوعة. قد تكون غرفًا أو أجزاء من وحدات؛ لا تحمل حالة بيع أو سعرًا ولا تدخل في الأوفرات.")}</p>}
 {selectedReview&&showReview&&<div className="notice"><div className="between"><b>{t("Uncoded reference area","مساحة مرجعية بدون كود")}</b><button className="btn soft" onClick={()=>setReviewId("")}>{t("Close","إغلاق")}</button></div><p>{t("This outline needs commercial code and unit-boundary confirmation. It is not a saleable unit yet.","هذه الحدود تحتاج تأكيد كود البيع وحدود الوحدة التجارية. لا تعتبر وحدة معروضة للبيع حاليًا.")}</p></div>}
 {chosen&&<div className="panel" style={{marginTop:12}}><div className="between"><h2 dir="ltr">{chosen.code}</h2><button className="btn soft" onClick={()=>onSelect("")}>{t("Close","إغلاق")}</button></div><p>{t("Status","الحالة")}: {labels[inventoryMapState(chosen.status)]} · {t("Area","المساحة")}: {chosen.area} m² · {t("Price","السعر")}: {chosen.price} EGP</p>
 {active?.shape.method==="typical-floor-inference"&&<p className="notice">{t("Unit position is an approximate typical-floor match; confirm code before quoting its location.","الموقع مستنتج من الدور المتكرر؛ راجع الكود قبل اعتماد موقعه في الأوفر.")}</p>}
 {!active&&<p className="notice">{t("Exact position not mapped yet.","موقع الوحدة لم يتم ربطه بعد.")}</p>}
 <UnitSourceDetails projectId="kawn" code={chosen.code} floor={chosen.floor}/><a className="btn gold" href={"/studio?projectId=kawn&unitCode="+encodeURIComponent(chosen.code)+"&unitFloor="+encodeURIComponent(chosen.floor)}>{t("Open Offer Studio","فتح استوديو العروض")}</a></div>}
 {active&&!chosen&&<p className="notice">{active.shape.code} — {t("Not listed in current live inventory","غير مدرجة بالمخزون الحالي")}</p>}
 {unmatched.length>0&&<div style={{marginTop:14}}><h3>{t("Units awaiting location mapping","وحدات تحتاج ربط الموقع")} ({unmatched.length})</h3><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:7}}>{unmatched.filter(u=>!q||partitionKey(u.code).includes(q)).map(u=><button key={u.code+"|"+u.floor} className="unit" onClick={()=>onSelect(u.code)}><span>{u.code}<small>{u.area} m² · {u.price}</small></span><small>{labels[inventoryMapState(u.status)]}</small></button>)}</div></div>}
 </section>;
}
