"use client";
import {useMemo,useState} from "react";
import {Sidebar} from "@/components/Sidebar";
import {useLanguage} from "@/components/LanguageProvider";
import {projectSummary} from "@/lib/project-summary";
import {projectAssets,type MarketingAsset} from "@/lib/marketing-catalog";
import type {useLiveInventory} from "@/hooks/useLiveInventory";
type Plan={id:string;name:string;months:number;downPaymentPct:string;maintenancePct:string;installmentIntervalMonths?:number;discountPct?:string};
type Project={id:string;name:string;paymentPlans:Plan[]};
export function ProjectHub({project,email,inventory,marketing=false}:{project:Project;email:string;inventory:ReturnType<typeof useLiveInventory>;marketing?:boolean}){
 const {language}=useLanguage(),ar=language==="ar",t=(en:string,a:string)=>ar?a:en;
 const stats=useMemo(()=>projectSummary(inventory.units),[inventory.units]);
 const [message,setMessage]=useState(""),[sharing,setSharing]=useState("");
 const assets=projectAssets(project.id);
 const base="/studio?projectId="+encodeURIComponent(project.id);
 const nf=new Intl.NumberFormat(ar?"ar-EG":"en-EG",{maximumFractionDigits:1});
 const range=(r:number[]|null)=>r?r.map(v=>nf.format(v)).join(" – "):"—";
 const stale=inventory.loading||!!inventory.error;
 const assetUrl=(a:MarketingAsset,download=false)=>"/api/marketing?projectId="+encodeURIComponent(project.id)+"&asset="+encodeURIComponent(a.key)+(download?"&download=1":"");
 async function share(a:MarketingAsset){
 setSharing(a.key);setMessage("");
 try{
 if(a.direct){
 const url="https://drive.google.com/file/d/"+a.driveId+"/view";
 if(navigator.share)await navigator.share({title:ar?a.ar:a.en,url});
 else window.open("https://wa.me/?text="+encodeURIComponent((ar?a.ar:a.en)+"\n"+url),"_blank","noopener,noreferrer");
 }else{
 const r=await fetch(assetUrl(a));if(!r.ok)throw Error("download");
 const file=new File([await r.blob()],a.filename,{type:a.kind==="pdf"?"application/pdf":"image/jpeg"});
 if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file],title:ar?a.ar:a.en});
 else{const url=URL.createObjectURL(file);const link=document.createElement("a");link.href=url;link.download=a.filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),3000);setMessage(t("File downloaded. Attach it in WhatsApp.","تم تنزيل الملف. أرفقه في واتساب."));}
 }
 }catch(e){if(!(e instanceof Error&&e.name==="AbortError"))setMessage(t("Unable to share. Try downloading instead.","تعذرت المشاركة، جرب التنزيل."));}
 finally{setSharing("");}
 }
 return <div className="shell"><Sidebar active="studio" projectId={project.id} email={email} shared={email==="Private link access"}/><main className="main project-dashboard">
 <a className="workspace-back" href={email==="Private link access"?"/shared":"/studio"}>{t("All projects","كل المشاريع")} ↗</a>
 <section className="dashboard-hero"><div className="hero-content"><div className="eyebrow">{t("PROJECT WORKSPACE","مساحة عمل المشروع")}</div><h1>{project.name}</h1><p>{marketing?t("Original project materials, ready to view and share.","مواد المشروع الأصلية للعرض والمشاركة."):t("Live availability, unit sizes, prices and payment plans in one place.","الإتاحات والأسعار والمساحات وأنظمة السداد في مكان واحد.")}</p></div></section>
 <nav className="project-tabs" aria-label={t("Project sections","أقسام المشروع")}><a href={base+"&view=overview"} aria-current={!marketing?"page":undefined}>{t("Overview","نظرة عامة")}</a><a href={base}>{t("Offer studio","الأوفرات")}</a><a href={"/plans?projectId="+encodeURIComponent(project.id)}>{t("Interactive plans","المخطط التفاعلي")}</a><a href={base+"&view=marketing"} aria-current={marketing?"page":undefined}>{t("Marketing library","المكتبة التسويقية")}</a></nav>
 {marketing?<><div className="dashboard-section"><h2>{t("Marketing library","المكتبة التسويقية")}</h2><span>{assets.length} {t("materials","ملفات")}</span></div>
 {message&&<p role="status" className="notice">{message}</p>}
 <div className="marketing-grid">{assets.map(a=><article className="panel marketing-card" key={a.key}>{a.kind==="image"?<img src={assetUrl(a)} alt={ar?a.ar:a.en} loading="lazy"/>:<div className="marketing-pdf" aria-hidden="true">PDF</div>}<h2>{ar?a.ar:a.en}</h2><div className="actionline"><a className="btn soft" target="_blank" rel="noopener noreferrer" href={a.direct?"https://drive.google.com/file/d/"+a.driveId+"/view":assetUrl(a)}>{t("View","عرض")}</a>{!a.direct&&<a className="btn outline" download={a.filename} href={assetUrl(a,true)}>{t("Download","تنزيل")}</a>}<button className="btn" type="button" disabled={!!sharing} onClick={()=>void share(a)}>{sharing===a.key?t("Preparing…","جاري التجهيز…"):t("Share","مشاركة")}</button></div>{a.direct&&<small className="muted">{t("Original large file in Drive; recipient access depends on Drive permissions.","ملف أصلي كبير على Drive، فتح الرابط حسب صلاحيات المشاركة.")}</small>}</article>)}</div>
 {!assets.length&&<section className="panel">{t("No verified marketing files have been linked for this project yet.","لم يتم ربط ملفات تسويقية مؤكدة لهذا المشروع بعد.")}</section>}
 <p className="muted">{t("Only verified materials are displayed. Videos and location links will appear when supplied.","المواد المؤكدة فقط هي المعروضة. الفيديوهات وروابط الموقع تظهر عند توفيرها.")}</p></>:<>
 <div className="dashboard-section"><h2>{t("Live inventory","المخزون المباشر")}</h2><button className="btn soft" disabled={inventory.refreshing} onClick={()=>void inventory.refresh()}>{t("Refresh","تحديث")}</button></div>
 {inventory.error&&<p className="notice" role="alert">{inventory.error}</p>}
 <p className="muted">{inventory.loading?t("Loading inventory…","جاري تحميل المخزون…"):inventory.error?t("Live data unavailable","البيانات المباشرة غير متاحة"):inventory.lastReadAt?new Date(inventory.lastReadAt).toLocaleTimeString(ar?"ar-EG":"en-EG"):""}</p>
 <div className="project-stat-grid">{[[t("Available","متاحة"),stats.available],[t("Reserved","محجوزة"),stats.reserved],[t("Other unavailable","غير متاحة أخرى"),stats.closed],[t("Total inventory","إجمالي المخزون"),stats.total]].map(([l,v])=><article className="metric" key={l}><div className="eyebrow">{l}</div><strong>{stale?"—":nf.format(Number(v))}</strong></article>)}</div>
 <div className="project-stat-grid range-grid">{[[t("Available prices (EGP)","أسعار المتاح (جنيه)"),stats.price],[t("Available areas (m²)","مساحات المتاح (م²)"),stats.area],[t("Total price / area (EGP/m²)","إجمالي السعر ÷ المساحة (جنيه/م²)"),stats.rate]].map(([l,v])=><article className="metric" key={String(l)}><div className="eyebrow">{String(l)}</div><strong>{stale?"—":range(v as number[]|null)}</strong></article>)}</div>
 <p className="muted">{t("Price / area is an indicative ratio, not the official metre rate; totals may include garden or garage fees.","نسبة السعر للمساحة استرشادية وليست سعر المتر الرسمي؛ قد يشمل الإجمالي حديقة أو جراج.")}</p>
 <div className="grid2"><section className="panel"><h2>{t("Available units by type","المتاح حسب النشاط")}</h2>{!stale&&stats.types.map(([type,count])=><div key={type} className="project-type-row"><span>{type||t("Unspecified","غير محدد")}</span><b>{count}</b><div><i style={{width:count/Math.max(1,stats.available)*100+"%"}}/></div></div>)}{!stale&&!stats.available&&<p>{t("No available units","لا توجد وحدات متاحة")}</p>}</section><section className="panel"><h2>{t("Payment plans","أنظمة السداد")}</h2>{project.paymentPlans.map(p=><div className="detailrow" key={p.id}><span>{p.name}<small style={{display:"block"}}>{p.downPaymentPct}% {t("down","مقدم")} · {p.months} {t("months","شهر")}</small></span><b>{p.installmentIntervalMonths===3?t("Quarterly","ربع سنوي"):t("Monthly","شهري")}</b></div>)}</section></div></>}
 </main></div>;
}
