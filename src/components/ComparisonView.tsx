"use client";
import {useEffect,useState} from "react";
import {comparisonTokens} from "@/lib/comparison";
import type {budgetSchedule} from "@/lib/budget-search";
type Schedule=ReturnType<typeof budgetSchedule>;
type Details={project:string;company:string;brand:{accent:string};unit:{code:string;floor:string;area:string;type:string;price:string|null}|null;available:boolean;options:{id:string;name:string;schedule:Schedule}[];lastReadAt:number;expiresAt:number;language:"ar"|"en"};
type Drawing={kind:"svg"|"image"|"brochure";image?:string;viewBox?:string;paths?:{d:string}[];outline?:string[];review:boolean};
type Column={token:string;details?:Details;error?:string;drawing?:Drawing|null;drawingError?:boolean};
const request=(token:string,kind:string,signal:AbortSignal)=>fetch("/api/customer-offer/view",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token,kind}),cache:"no-store",signal});
export function ComparisonView({fragment:provided}:{fragment?:string}){
 const [fragment,setFragment]=useState(provided||""),[cols,setCols]=useState<Column[]>([]),[lang,setLang]=useState<"ar"|"en">("ar"),[loaded,setLoaded]=useState(false),[refresh,setRefresh]=useState(0),[drawings,setDrawings]=useState(false),[drawBusy,setDrawBusy]=useState(false);
 const ar=lang==="ar",t=(en:string,a:string)=>ar?a:en;
 useEffect(()=>{const sync=()=>setFragment(provided??location.hash);sync();if(provided===undefined)window.addEventListener("hashchange",sync);return()=>window.removeEventListener("hashchange",sync);},[provided]);
 useEffect(()=>{const tokens=comparisonTokens(fragment);setLoaded(false);setDrawings(false);setDrawBusy(false);setCols(tokens.map(token=>({token})));if(!tokens.length){setLoaded(true);return;}
 const ac=new AbortController();let running=false,first=true;
 async function load(){if(running||document.visibilityState==="hidden")return;running=true;
 const next=await Promise.all(tokens.map(async token=>{try{const r=await request(token,"details",ac.signal);if(!r.ok)return {token,error:r.status===410?"expired":"offline"};return {token,details:await r.json() as Details};}catch{return {token,error:"offline"};}}));
 if(!ac.signal.aborted){if(first){const d=next.find(c=>c.details)?.details;if(d)setLang(d.language);first=false;}setCols(old=>next.map(c=>({...c,drawing:old.find(x=>x.token===c.token)?.drawing,drawingError:old.find(x=>x.token===c.token)?.drawingError})));setLoaded(true);}running=false;}
 void load();const timer=setInterval(()=>void load(),30000);const wake=()=>void load();document.addEventListener("visibilitychange",wake);return()=>{ac.abort();clearInterval(timer);document.removeEventListener("visibilitychange",wake);};},[fragment,refresh]);
 useEffect(()=>{if(!drawings||!loaded)return;const ac=new AbortController();const tokens=comparisonTokens(fragment);setDrawBusy(true);
 Promise.all(tokens.map(async token=>{try{const r=await request(token,"drawing",ac.signal);if(!r.ok)throw Error();const data=await r.json();return {token,drawing:(data.drawing??null) as Drawing|null,drawingError:false};}catch{return {token,drawing:null,drawingError:true};}})).then(next=>{if(!ac.signal.aborted){setCols(old=>old.map(c=>({...c,...next.find(d=>d.token===c.token)})));setDrawBusy(false);}});return()=>ac.abort();},[drawings,loaded,fragment,refresh]);
 const money=(v:string|number)=>new Intl.NumberFormat(ar?"ar-EG":"en-EG",{maximumFractionDigits:2}).format(Number(v))+" "+t("EGP","جنيه");
 const term=(n:number)=>[Math.floor(n/12)?Math.floor(n/12)+" "+t("years","سنة"):"",n%12?n%12+" "+t("months","شهر"):""].filter(Boolean).join(t(" and "," و"));
 const schedule=(c:Column)=>c.details?.available?c.details.options[0]?.schedule:undefined;
 const amount=(s:Schedule|undefined,k:"originalPrice"|"totalPrice"|"downPayment"|"secondDownPayment"|"maintenance"|"totalIncludingMaintenance")=>s?money(s[k]):"—";
 const range=(s:Schedule|undefined)=>{if(!s)return "—";const a=s.rows.filter(r=>r.type==="INSTALLMENT").map(r=>Number(r.amount));if(!a.length)return "—";const min=Math.min(...a),max=Math.max(...a);return (min===max?money(min):money(min)+" – "+money(max))+" / "+(s.installmentIntervalMonths===3?t("quarter","ربع سنة"):t("month","شهر"));};
 const rows:[string,(c:Column)=>string][]=[
 [t("Availability","الإتاحة"),c=>c.error?t("Unverified","تعذر التحقق"):c.details?.available?t("Available","متاحة"):t("Unavailable","غير متاحة")],
 [t("Unit type","نوع الوحدة"),c=>c.details?.unit?.type||"—"],[t("Floor","الدور"),c=>c.details?.unit?.floor||"—"],[t("Area","المساحة"),c=>c.details?.unit?c.details.unit.area+" m²":"—"],
 [t("Payment plan","نظام السداد"),c=>c.details?.available?c.details.options[0]?.name||"—":"—"],
 [t("List price","السعر قبل الخصم"),c=>amount(schedule(c),"originalPrice")],[t("Discount","الخصم"),c=>schedule(c)?Number(schedule(c)!.discountPct)+"%":"—"],[t("Sale price","السعر بعد الخصم"),c=>amount(schedule(c),"totalPrice")],
 [t("Initial down payment","المقدم"),c=>amount(schedule(c),"downPayment")],[t("Second down payment","المقدم الثاني"),c=>{const s=schedule(c);return s?money(s.secondDownPayment)+(Number(s.secondDownPayment)>0?" · "+s.secondDownOffsetMonths+" "+t("months later","شهور بعد التعاقد"):""):"—";}],
 [t("Installment range","قيمة الأقساط"),c=>range(schedule(c))],[t("Term","المدة"),c=>schedule(c)?term(schedule(c)!.durationMonths):"—"],[t("Delivery","الاستلام"),c=>schedule(c)?schedule(c)!.deliveryDate||t("Not specified","غير محدد"):"—"],
 [t("Maintenance (separate)","الصيانة (منفصلة)"),c=>amount(schedule(c),"maintenance")],[t("Total including maintenance","الإجمالي شامل الصيانة"),c=>amount(schedule(c),"totalIncludingMaintenance")],
 ];
 return <section className="comparison-document" dir={ar?"rtl":"ltr"}>
 <header className="between"><div><small>OFFER ATELIER</small><h1>{t("Property comparison","مقارنة الوحدات العقارية")}</h1></div><div className="comparison-controls actionline"><button className="btn soft" onClick={()=>setLang(ar?"en":"ar")}>{ar?"English":"العربية"}</button><button className="btn soft" onClick={()=>setRefresh(n=>n+1)}>{t("Refresh live data","تحديث البيانات")}</button></div></header>
 {!loaded?<p role="status">{t("Checking current prices and availability…","جاري مراجعة الأسعار والإتاحة…")}</p>:!cols.length?<p className="notice">{t("Invalid comparison link.","رابط مقارنة غير صالح.")}</p>:<>
 <p className="muted">{t("Live prices and approved plans. This is not a reservation. Prices and availability may change.","الأسعار وأنظمة السداد مباشرة ومعتمدة. هذه المقارنة ليست حجزًا وقد تتغير الأسعار والإتاحة.")}</p>
 <div className="comparison-table"><table><thead><tr><th>{t("Details","التفاصيل")}</th>{cols.map((c,i)=><th key={c.token}><div style={{borderTop:"4px solid "+(c.details?.brand.accent||"#174d3d"),paddingTop:8}}>{c.details?.project||t("Option ","اختيار ")+(i+1)}<br/>{c.details?.unit?.code||"—"}</div></th>)}</tr></thead><tbody>{rows.map(([label,get])=><tr key={label}><th>{label}</th>{cols.map(c=><td key={c.token}>{get(c)}</td>)}</tr>)}</tbody></table></div>
 {cols.some(c=>c.error||!schedule(c))&&<p className="notice">{t("Some options are unavailable, expired or unverified. Their financial terms are hidden.","بعض الاختيارات غير متاحة أو انتهت صلاحيتها أو تعذر التحقق منها، لذلك تم إخفاء بياناتها المالية.")}</p>}
 <div className="comparison-controls actionline"><button className="btn soft" disabled={drawBusy} onClick={()=>setDrawings(v=>!v)}>{drawings?t("Hide drawings","إخفاء المخططات"):t("Show original drawings","عرض المخططات الأصلية")}</button><button className="btn" disabled={drawBusy} onClick={()=>window.print()}>{t("Print / Save PDF","طباعة / حفظ PDF")}</button></div>
 {drawings&&<div className="comparison-drawings">{cols.map(c=><article key={c.token}><h3>{c.details?.project} · {c.details?.unit?.code}</h3>{c.drawing?<>{c.drawing.kind==="brochure"?<img src={c.drawing.image} alt={t("Original brochure plan","مخطط البروشور الأصلي")}/>:<svg viewBox={c.drawing.viewBox}>{c.drawing.image&&<image href={c.drawing.image} width="100%" height="100%"/>}{c.drawing.paths?.map((p,i)=><path key={i} d={p.d} fill="none" stroke="#82978a" strokeWidth=".45"/>)}{c.drawing.outline?.map((p,i)=><path key={i} d={p} fill="#36a87566" stroke="#147b4f" strokeWidth="1"/>)}</svg>}{c.drawing.review&&<small>{t("Sales reference; engineering verification required.","مرجع تسويقي يحتاج اعتماد هندسي.")}</small>}</>:<p>{drawBusy?t("Loading drawing…","جاري تحميل المخطط…"):t("Verified drawing unavailable.","المخطط المعتمد غير متاح.")}</p>}</article>)}</div>}
 <div className="comparison-controls actionline">{cols.map(c=>c.details&&<a key={c.token} className="btn soft" href={"/offer?preview=1#"+c.token} target="_blank" rel="noreferrer">{t("View full offer","عرض الأوفر الكامل")} · {c.details.project} {c.details.unit?.code}</a>)}</div>
 <footer className="muted">{t("Last verified: ","آخر تحقق: ")}{cols.filter(c=>c.details).map(c=>new Date(c.details!.lastReadAt).toLocaleString(ar?"ar-EG":"en-EG")).join(" · ")}</footer>
 </>}
 </section>;
}
