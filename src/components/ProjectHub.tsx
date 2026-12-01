"use client";
import {useEffect,useMemo,useState} from "react";
import {Sidebar} from "@/components/Sidebar";
import {useLanguage} from "@/components/LanguageProvider";
import {projectSummary} from "@/lib/project-summary";
import {marketingFolders,type MarketingAsset} from "@/lib/marketing-catalog";
import type {useLiveInventory} from "@/hooks/useLiveInventory";
type Plan={id:string;name:string;months:number;downPaymentPct:string;maintenancePct:string;installmentIntervalMonths?:number;discountPct?:string};
type Project={id:string;name:string;paymentPlans:Plan[]};
export function ProjectHub({project,email,inventory,marketing=false,libraryOnly=false}:{project:Project;email:string;inventory?:ReturnType<typeof useLiveInventory>;marketing?:boolean;libraryOnly?:boolean}){
 const {language}=useLanguage(),ar=language==="ar",t=(en:string,a:string)=>ar?a:en;
 const stats=useMemo(()=>projectSummary(inventory?.units||[]),[inventory?.units]);
 const [message,setMessage]=useState(""),[sharing,setSharing]=useState("");
 const [assets,setAssets]=useState<MarketingAsset[]>([]),[libraryLoading,setLibraryLoading]=useState(false),[libraryError,setLibraryError]=useState(""),[retry,setRetry]=useState(0);
 useEffect(()=>{
 if(!marketing)return;
 const ac=new AbortController();setAssets([]);setLibraryLoading(true);setLibraryError("");
 fetch("/api/marketing?projectId="+encodeURIComponent(project.id),{cache:"no-store",signal:ac.signal}).then(async r=>{if(!r.ok)throw Error("Library unavailable");const b=await r.json();if(!Array.isArray(b.assets))throw Error("Invalid library");if(!ac.signal.aborted)setAssets(b.assets);}).catch(()=>{if(!ac.signal.aborted)setLibraryError("unavailable");}).finally(()=>{if(!ac.signal.aborted)setLibraryLoading(false);});
 return()=>ac.abort();
 },[project.id,marketing,retry]);
 const [kind,setKind]=useState<"all"|"image"|"pdf"|"video"|"design">("all"),[query,setQuery]=useState(""),[page,setPage]=useState(1),[folder,setFolder]=useState("");
 const folders=[...new Set(assets.map(a=>a.folder).filter((v):v is string=>!!v))].sort();
 const matches=assets.filter(a=>(kind==="all"||a.kind===kind)&&(!folder||a.folder===folder)&&[a.en,a.ar,a.filename,a.folder||""].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
 const pageSize=12,visible=matches.slice((page-1)*pageSize,page*pageSize);
 const driveView=(a:MarketingAsset)=>"https://drive.google.com/file/d/"+encodeURIComponent(a.driveId)+"/view";
 const driveDownload=(a:MarketingAsset)=>"https://drive.google.com/uc?export=download&id="+encodeURIComponent(a.driveId);
 const previewable=(a:MarketingAsset)=>a.kind==="image"&&(!a.direct||(["image/jpeg","image/png"].includes(a.mime||"")&&!!a.size&&a.size<=3000000));
 const base="/studio?projectId="+encodeURIComponent(project.id);
 const nf=new Intl.NumberFormat(ar?"ar-EG":"en-EG",{maximumFractionDigits:1});
 const range=(r:number[]|null)=>r?r.map(v=>nf.format(v)).join(" – "):"—";
 const stale=!inventory||inventory.loading||!!inventory.error;
 const assetUrl=(a:MarketingAsset,download=false)=>"/api/marketing?projectId="+encodeURIComponent(project.id)+"&asset="+encodeURIComponent(a.key)+(download?"&download=1":"");
 async function share(a:MarketingAsset){
 setSharing(a.key);setMessage("");
 try{
 if(a.direct){
 const url=driveView(a);
 if(navigator.share)await navigator.share({title:ar?a.ar:a.en,url});
 else window.open("https://wa.me/?text="+encodeURIComponent((ar?a.ar:a.en)+"\n"+url),"_blank","noopener,noreferrer");
 }else{
 const r=await fetch(assetUrl(a));if(!r.ok)throw Error("download");
 const file=new File([await r.blob()],a.filename,{type:a.mime||(a.kind==="pdf"?"application/pdf":"image/jpeg")});
 if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file],title:ar?a.ar:a.en});
 else{const url=URL.createObjectURL(file);const link=document.createElement("a");link.href=url;link.download=a.filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),3000);setMessage(t("File downloaded. Attach it in WhatsApp.","تم تنزيل الملف. أرفقه في واتساب."));}
 }
 }catch(e){if(!(e instanceof Error&&e.name==="AbortError"))setMessage(t("Unable to share. Try downloading instead.","تعذرت المشاركة، جرب التنزيل."));}
 finally{setSharing("");}
 }
 return <div className="shell"><Sidebar active="studio" projectId={libraryOnly?"":project.id} email={email} shared={email==="Private link access"}/><main className="main project-dashboard">
 <a className="workspace-back" href={email==="Private link access"?"/shared":"/studio"}>{t("All projects","كل المشاريع")} ↗</a>
 <section className="dashboard-hero"><div className="hero-content"><div className="eyebrow">{t("PROJECT WORKSPACE","مساحة عمل المشروع")}</div><h1>{project.name}</h1><p>{marketing?t("Original project materials, ready to view and share.","مواد المشروع الأصلية للعرض والمشاركة."):t("Live availability, unit sizes, prices and payment plans in one place.","الإتاحات والأسعار والمساحات وأنظمة السداد في مكان واحد.")}</p></div></section>
 {!libraryOnly&&<nav className="project-tabs" aria-label={t("Project sections","أقسام المشروع")}><a href={base+"&view=overview"} aria-current={!marketing?"page":undefined}>{t("Overview","نظرة عامة")}</a><a href={base}>{t("Offer studio","الأوفرات")}</a><a href={"/plans?projectId="+encodeURIComponent(project.id)}>{t("Interactive plans","المخطط التفاعلي")}</a><a href={base+"&view=marketing"} aria-current={marketing?"page":undefined}>{t("Marketing library","المكتبة التسويقية")}</a></nav>}
 {!libraryOnly&&<a className="btn soft" style={{marginTop:12}} href={base+"&view=content"}>{t("Create marketing content","إنشاء محتوى تسويقي")}</a>}
 {marketing?<><div className="dashboard-section"><h2>{t("Marketing library","المكتبة التسويقية")}</h2><span>{libraryLoading?"…":assets.length} {t("materials","ملفات")}</span></div>
 {libraryLoading&&<p role="status" className="muted">{t("Loading materials…","جاري تحميل المكتبة…")}</p>}{libraryError&&<div className="notice" role="alert">{t("Could not load library","تعذر تحميل المكتبة")} <button className="btn soft" onClick={()=>setRetry(v=>v+1)}>{t("Retry","إعادة المحاولة")}</button></div>}
 {message&&<p role="status" className="notice">{message}</p>}
 <div className="marketing-toolbar"><div className="marketing-filters">{(["all","image","pdf","video","design"] as const).filter(k=>k==="all"||assets.some(a=>a.kind===k)).map(k=><button key={k} type="button" className={"btn "+(kind===k?"":"soft")} aria-pressed={kind===k} onClick={()=>{setKind(k);setPage(1);}}>{k==="all"?t("All","الكل"):k==="image"?t("Images","الصور"):k==="pdf"?t("Documents","البروشورات والمستندات"):k==="video"?t("Videos","الفيديوهات"):t("Design files","ملفات التصميم")} ({assets.filter(a=>k==="all"||a.kind===k).length})</button>)}</div>
 <div className="twofields"><input className="field" aria-label={t("Search materials","البحث في المواد")} placeholder={t("Search by file or folder name","ابحث باسم الملف أو المجلد")} value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}}/><select className="field" aria-label={t("Folder","المجلد")} value={folder} onChange={e=>{setFolder(e.target.value);setPage(1);}}><option value="">{t("All folders","كل المجلدات")}</option>{folders.map(f=><option key={f}>{f}</option>)}</select></div>
 <div className="actionline">{(marketingFolders[project.id]||[]).map((id,i)=><a className="btn outline" key={id} href={"https://drive.google.com/drive/folders/"+id} target="_blank" rel="noopener noreferrer">{t("Original folder","المجلد الأصلي")} {(marketingFolders[project.id]||[]).length>1?i+1:""}</a>)}</div></div>
 <div className="marketing-grid">{visible.map(a=><article className="panel marketing-card" key={a.key}>
 {previewable(a)?<a className="marketing-image-link" target="_blank" rel="noopener noreferrer" href={a.direct?driveView(a):assetUrl(a)}><img src={assetUrl(a)+(a.direct?"&preview=1":"")} alt={a.filename} loading="lazy" decoding="async" onError={e=>{e.currentTarget.style.display="none";}}/><span className="marketing-image-fallback">{t("View image","عرض الصورة")}</span></a>:<a className="marketing-pdf" target="_blank" rel="noopener noreferrer" href={a.direct?driveView(a):assetUrl(a)}>{a.kind==="video"?"▶":a.kind==="image"?t("Image","صورة"):a.kind==="design"?"AI":"PDF"}</a>}
 <h2 title={a.filename}>{ar?a.ar:a.en}</h2>{(a.folder||a.size)?<small className="muted">{a.folder||t("Project folder","مجلد المشروع")}{a.size?" · "+(a.size/1048576).toFixed(1)+" MB":""}</small>:null}
 <div className="actionline"><a className="btn soft" target="_blank" rel="noopener noreferrer" href={a.direct?driveView(a):assetUrl(a)}>{a.kind==="video"?t("Play","تشغيل"):t("View","عرض")}</a>{a.direct?<a className="btn outline" target="_blank" rel="noopener noreferrer" href={driveDownload(a)}>{t("Download","تنزيل")}</a>:<a className="btn outline" download={a.filename} href={assetUrl(a,true)}>{t("Download","تنزيل")}</a>}<button className="btn" type="button" disabled={!!sharing} onClick={()=>void share(a)}>{sharing===a.key?t("Preparing…","جاري التجهيز…"):t("Share","مشاركة")}</button></div></article>)}</div>
 {!libraryLoading&&!libraryError&&!matches.length&&<section className="panel">{assets.length?t("No matching files.","لا توجد ملفات مطابقة."):t("No verified marketing files have been linked for this project yet.","لم يتم ربط ملفات تسويقية مؤكدة لهذا المشروع بعد.")}</section>}
 {matches.length>pageSize&&<div className="marketing-pagination"><button type="button" className="btn soft" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>{t("Previous","السابق")}</button><span>{page} / {Math.ceil(matches.length/pageSize)}</span><button type="button" className="btn soft" disabled={page*pageSize>=matches.length} onClick={()=>setPage(p=>p+1)}>{t("Next","التالي")}</button></div>}
 <p className="muted">{t("Original files are preserved. Drive access rules still apply to shared links. Financial workbooks are excluded.","الملفات الأصلية محفوظة. روابط المشاركة تخضع لصلاحيات Drive. شيتات البيانات المالية خارج المكتبة.")}</p></>:<>
 <div className="dashboard-section"><h2>{t("Live inventory","المخزون المباشر")}</h2><button className="btn soft" disabled={!inventory||inventory.refreshing} onClick={()=>void inventory?.refresh()}>{t("Refresh","تحديث")}</button></div>
 {inventory?.error&&<p className="notice" role="alert">{inventory.error}</p>}
 <p className="muted">{inventory?.loading?t("Loading inventory…","جاري تحميل المخزون…"):inventory?.error?t("Live data unavailable","البيانات المباشرة غير متاحة"):inventory?.lastReadAt?new Date(inventory.lastReadAt).toLocaleTimeString(ar?"ar-EG":"en-EG"):""}</p>
 <div className="project-stat-grid">{[[t("Available","متاحة"),stats.available],[t("Reserved","محجوزة"),stats.reserved],[t("Other unavailable","غير متاحة أخرى"),stats.closed],[t("Total inventory","إجمالي المخزون"),stats.total]].map(([l,v])=><article className="metric" key={l}><div className="eyebrow">{l}</div><strong>{stale?"—":nf.format(Number(v))}</strong></article>)}</div>
 <div className="project-stat-grid range-grid">{[[t("Available prices (EGP)","أسعار المتاح (جنيه)"),stats.price],[t("Available areas (m²)","مساحات المتاح (م²)"),stats.area],[t("Total price / area (EGP/m²)","إجمالي السعر ÷ المساحة (جنيه/م²)"),stats.rate]].map(([l,v])=><article className="metric" key={String(l)}><div className="eyebrow">{String(l)}</div><strong>{stale?"—":range(v as number[]|null)}</strong></article>)}</div>
 <p className="muted">{t("Price / area is an indicative ratio, not the official metre rate; totals may include garden or garage fees.","نسبة السعر للمساحة استرشادية وليست سعر المتر الرسمي؛ قد يشمل الإجمالي حديقة أو جراج.")}</p>
 <div className="grid2"><section className="panel"><h2>{t("Available units by type","المتاح حسب النشاط")}</h2>{!stale&&stats.types.map(([type,count])=><div key={type} className="project-type-row"><span>{type||t("Unspecified","غير محدد")}</span><b>{count}</b><div><i style={{width:count/Math.max(1,stats.available)*100+"%"}}/></div></div>)}{!stale&&!stats.available&&<p>{t("No available units","لا توجد وحدات متاحة")}</p>}</section><section className="panel"><h2>{t("Payment plans","أنظمة السداد")}</h2>{project.paymentPlans.map(p=><div className="detailrow" key={p.id}><span>{p.name}<small style={{display:"block"}}>{p.downPaymentPct}% {t("down","مقدم")} · {p.months} {t("months","شهر")}</small></span><b>{p.installmentIntervalMonths===3?t("Quarterly","ربع سنوي"):t("Monthly","شهري")}</b></div>)}</section></div></>}
 </main></div>;
}
