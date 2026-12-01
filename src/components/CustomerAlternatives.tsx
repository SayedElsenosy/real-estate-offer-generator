"use client";
import {useEffect,useState} from "react";
type Option={id:string;name:string;price:string;down:string;secondDown:string;secondOffset:number;maintenance:string;months:number;interval:number;minInstallment:number|null;maxInstallment:number|null;deliveryDate:string|null};
type Alternative={code:string;floor:string;area:string;type:string;options:Option[]};
export function CustomerAlternatives({token,checkedAt,language,project,contact}:{token:string;checkedAt:number;language:"ar"|"en";project:string;contact:string}){
 const ar=language==="ar",t=(en:string,a:string)=>ar?a:en;
 const [rows,setRows]=useState<Alternative[]>([]),[busy,setBusy]=useState(true),[error,setError]=useState(false),[attempt,setAttempt]=useState(0),[at,setAt]=useState(0);
 useEffect(()=>{const ac=new AbortController();setRows([]);setBusy(true);setError(false);
 fetch("/api/customer-offer/view",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token,kind:"alternatives"}),cache:"no-store",signal:ac.signal}).then(async r=>{if(!r.ok)throw Error();const d=await r.json();if(!Array.isArray(d.alternatives))throw Error();if(!ac.signal.aborted){setRows(d.alternatives);setAt(d.lastReadAt);setBusy(false);}}).catch(()=>{if(!ac.signal.aborted){setError(true);setBusy(false);}});return()=>ac.abort();},[token,checkedAt,attempt]);
 const money=(v:string|number)=>new Intl.NumberFormat(ar?"ar-EG":"en-EG",{maximumFractionDigits:2}).format(Number(v))+" "+t("EGP","جنيه");
 const term=(n:number)=>[Math.floor(n/12)?Math.floor(n/12)+" "+t("years","سنة"):"",n%12?n%12+" "+t("months","شهر"):""].filter(Boolean).join(t(" and "," و"));
 return <section className="panel customer-alternatives" aria-label={t("Similar available units","بدائل متاحة قريبة")}>
 <h2>{t("Similar available units","بدائل متاحة قريبة")}</h2>
 <p className="muted">{t("We look for the same unit type in this project, close in area and price, with your originally selected approved payment plans.","بنبحث عن نفس نوع الوحدة في المشروع نفسه، بمساحة وسعر قريبين وبأنظمة السداد المعتمدة اللي كانت مختارة في الأوفر.")}</p>
 {busy?<p role="status">{t("Checking live inventory…","جاري البحث في المخزون المباشر…")}</p>:error?<><p className="notice">{t("Could not verify alternatives.","تعذر التحقق من البدائل.")}</p><button className="btn soft" onClick={()=>setAttempt(n=>n+1)}>{t("Retry","إعادة المحاولة")}</button></>:rows.length===0?<p>{t("No verified similar option is available now. Contact sales for other choices.","لا يوجد بديل قريب ومؤكد حاليًا. تواصل مع المبيعات لاختيارات أخرى.")}</p>:<>
 <div style={{display:"grid",gap:12}}>{rows.map(u=><article key={JSON.stringify([u.code,u.floor])} style={{border:"1px solid #dce6df",borderRadius:12,padding:14}}>
 <div className="between"><b>{u.code} · {u.type}</b><span className="customer-status available">{t("Available at last check","متاحة وقت التحقق")}</span></div>
 <p className="muted">{u.area} m² · {t("Floor","الدور")}: {u.floor}</p>
 {u.options.map(p=><div key={p.id} style={{borderTop:"1px solid #dce6df",paddingTop:10,marginTop:10}}>
 <strong>{p.name}</strong><div className="customer-metrics">
 <div><small>{t("Sale price","سعر البيع")}</small><b>{money(p.price)}</b></div>
 <div><small>{t("Down payment","المقدم")}</small><b>{money(p.down)}</b></div>
 {Number(p.secondDown)>0&&<div><small>{t("Second down","المقدم الثاني")} · {p.secondOffset} {t("months later","شهور")}</small><b>{money(p.secondDown)}</b></div>}
 <div><small>{t("Installments","الأقساط")} · {p.interval===3?t("quarterly","ربع سنوي"):t("monthly","شهري")}</small><b>{p.minInstallment===null||p.maxInstallment===null?"—":p.minInstallment===p.maxInstallment?money(p.minInstallment):money(p.minInstallment)+" – "+money(p.maxInstallment)}</b></div>
 <div><small>{t("Term","المدة")}</small><b>{term(p.months)}</b></div>
 <div><small>{t("Maintenance (separate)","الصيانة منفصلة")}</small><b>{money(p.maintenance)}</b></div>
 {p.deliveryDate&&<div><small>{t("Delivery","الاستلام")}</small><b>{p.deliveryDate}</b></div>}
 </div></div>)}
 {contact?<a className="btn" href={"https://wa.me/"+contact.replace(/^\+/,"")+"?text="+encodeURIComponent(t("Please send me an updated offer for ","محتاج أوفر محدث للوحدة ")+project+" · "+u.code+" · "+u.floor)} target="_blank" rel="noreferrer">{t("Ask sales about this unit","اطلب أوفر للوحدة دي")}</a>:<p className="muted">{t("Tell your sales representative this unit code to request a new offer.","ابعث كود الوحدة لمسؤول المبيعات للحصول على أوفر جديد.")}</p>}
 </article>)}</div>
 <small className="muted">{t("Last checked: ","آخر تحقق: ")}{new Date(at).toLocaleString(ar?"ar-EG":"en-EG")}. {t("Not a reservation; prices and availability can change.","ليس حجزًا، والأسعار والإتاحة قابلة للتغيير.")}</small>
 </>}
 </section>;
}
