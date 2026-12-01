"use client";
import {useState} from "react";
import {useComparison} from "@/hooks/useComparison";
import {comparisonKey,type ComparisonRef} from "@/lib/comparison";
import {useLanguage} from "@/components/LanguageProvider";
import {Sidebar} from "@/components/Sidebar";
import {ComparisonView} from "@/components/ComparisonView";
export function ComparisonAddButton({item}:{item:ComparisonRef}){
 const {language}=useLanguage(),ar=language==="ar",{items,toggle}=useComparison();
 const selected=items.some(x=>comparisonKey(x)===comparisonKey(item));
 return <button type="button" className="btn soft" aria-pressed={selected} disabled={!selected&&items.length>=3} onClick={()=>toggle(item)}>{selected?(ar?"إزالة من المقارنة الاحترافية":"Remove from professional comparison"):(ar?"إضافة للمقارنة الاحترافية":"Add to professional comparison")} ({items.length}/3)</button>;
}
export function ComparisonWorkspace({email,projects}:{email:string;projects:{id:string;name:string;paymentPlans?:{id:string;name:string}[]}[]}){
 const {language}=useLanguage(),ar=language==="ar",t=(en:string,a:string)=>ar?a:en,{items,toggle,clear}=useComparison();
 const [result,setResult]=useState<{key:string;path:string}|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(""),[copied,setCopied]=useState(false);
 const key=JSON.stringify(items),path=result?.key===key?result.path:"";
 async function generate(){if(items.length<2||busy)return;setBusy(true);setError("");setCopied(false);setResult(null);
 try{const r=await fetch("/api/comparison/create",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({items,language})});const data=await r.json();if(!r.ok||typeof data.path!=="string"||!data.path.startsWith("/comparison#"))throw Error();setResult({key,path:data.path});}catch{setError(t("Could not create comparison. Verify availability and selected plans.","تعذر إنشاء المقارنة. راجع إتاحة الوحدات وأنظمة السداد المختارة."));}finally{setBusy(false);}}
 return <div className="shell"><Sidebar active="home" email={email} shared={email==="Private link access"}/><main className="main"><header><div className="eyebrow">OFFER ATELIER / COMPARISON</div><h1>{t("Professional comparison","المقارنة الاحترافية")}</h1><p className="muted">{t("Select two or three unit/plan options from Studio or Rafiq. Saved only for this browser session.","اختار من وحدتين إلى ثلاث وحدات أو أنظمة سداد من الأوفرات أو رفيق. الاختيارات محفوظة في جلسة المتصفح فقط.")}</p></header>
 <section className="panel comparison-controls"><div className="actionline"><a className="btn soft" href="/studio?view=search">{t("Find options","البحث عن وحدات")}</a><a className="btn soft" href="/studio">{t("Projects","المشاريع")}</a><button className="btn soft" disabled={!items.length||busy} onClick={()=>{clear();setResult(null);}}>{t("Clear","مسح الاختيارات")}</button></div>
 {items.map(item=><div className="between" key={comparisonKey(item)} style={{padding:"12px 0",borderBottom:"1px solid #dce6df"}}><div><b>{projects.find(p=>p.id===item.projectId)?.name||item.projectId} · {item.unitCode}</b><small style={{display:"block"}}>{item.unitFloor} · {projects.find(p=>p.id===item.projectId)?.paymentPlans?.find(p=>p.id===item.planId)?.name||item.planId}</small></div><button className="btn soft" disabled={busy} onClick={()=>toggle(item)}>{t("Remove","إزالة")}</button></div>)}
 <button className="btn gold" style={{marginTop:12}} disabled={items.length<2||busy} onClick={()=>void generate()}>{busy?t("Checking…","جاري التحقق…"):t("Create live comparison","إنشاء المقارنة المباشرة")} ({items.length}/3)</button>
 {error&&<p role="alert" className="notice">{error}</p>}
 {path&&<div className="stack" style={{marginTop:12}}><p className="muted">{t("Private link valid for 7 days. Anyone with the link can view these selected options only.","رابط خاص صالح لمدة 7 أيام. أي شخص لديه الرابط يمكنه مشاهدة الاختيارات المحددة فقط.")}</p><input className="field" readOnly dir="ltr" value={location.origin+path} onFocus={e=>e.target.select()}/><div className="actionline"><button className="btn soft" onClick={async()=>{try{await navigator.clipboard.writeText(location.origin+path);setCopied(true);}catch{setCopied(false);}}}>{copied?t("Copied","تم النسخ"):t("Copy link","نسخ الرابط")}</button><a className="btn soft" href={path} target="_blank" rel="noreferrer">{t("Customer view","معاينة العميل")}</a><a className="btn" href={"https://wa.me/?text="+encodeURIComponent(location.origin+path)} target="_blank" rel="noreferrer">{t("Share via WhatsApp","مشاركة واتساب")}</a></div></div>}
 </section>{path&&<ComparisonView key={path} fragment={path.slice(path.indexOf("#")+1)}/>}</main></div>;
}
