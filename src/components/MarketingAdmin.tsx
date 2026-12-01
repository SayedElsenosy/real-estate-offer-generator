"use client";
import {useEffect,useState} from "react";
import {useLanguage} from "@/components/LanguageProvider";
import type {LibraryItem} from "@/lib/marketing-library";
export function MarketingAdmin({projects,expanded=false}:{projects:{id:string;name:string}[];expanded?:boolean}){
 const {language}=useLanguage(),t=(en:string,ar:string)=>language==="ar"?ar:en;
 const options=[...projects,{id:"panorama",name:"PANORAMA"},{id:"company",name:"ELAF DEVELOPMENTS"}];
 const [id,setId]=useState(projects[0]?.id||"vida"),[items,setItems]=useState<LibraryItem[]>([]),[query,setQuery]=useState(""),[url,setUrl]=useState(""),[title,setTitle]=useState(""),[folder,setFolder]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[page,setPage]=useState(1),[status,setStatus]=useState("all"),[reload,setReload]=useState(0);
 useEffect(()=>{
 const ac=new AbortController();setItems([]);setBusy(true);setMessage("");setPage(1);
 fetch("/api/admin/marketing?projectId="+encodeURIComponent(id),{cache:"no-store",signal:ac.signal}).then(async r=>{const b=await r.json();if(!r.ok)throw Error(b.error);if(!ac.signal.aborted)setItems(b.assets);}).catch(e=>{if(!ac.signal.aborted)setMessage(e.message);}).finally(()=>{if(!ac.signal.aborted)setBusy(false);});
 return()=>ac.abort();
 },[id,reload]);
 const filtered=items.filter(a=>(status==="all"||(status==="hidden")===a.hidden)&&[a.en,a.ar,a.filename,a.folder||""].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
 async function change(method:"POST"|"PATCH",body:object){
 setBusy(true);setMessage("");
 try{const r=await fetch("/api/admin/marketing",{method,headers:{"Content-Type":"application/json"},body:JSON.stringify({projectId:id,...body})});const b=await r.json();if(!r.ok)throw Error(b.error);setItems(b.assets);setPage(1);setMessage(t("Library updated","تم تحديث المكتبة"));if(method==="POST"){setUrl("");setTitle("");setFolder("");}}
 catch(e){setMessage(e instanceof Error?e.message:"Error");}finally{setBusy(false);}
 }
 return <details open={expanded||undefined} className="panel" style={{marginBottom:20}}><summary style={{cursor:"pointer",fontWeight:700}}>{t("Marketing library manager","إدارة المكتبة التسويقية")}</summary>
 <p className="muted">{t("Add original Drive files, remove them from the library or restore them. Original files and Drive permissions are never changed.","أضف ملفات Drive الأصلية أو احذفها من المكتبة أو استرجعها. لا يتم حذف الملفات الأصلية أو تغيير صلاحياتها.")}</p>
 <label className="fieldlabel">{t("Project","المشروع")}<select className="field" value={id} disabled={busy} onChange={e=>{setId(e.target.value);setQuery("");setStatus("all");}}>{options.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
 <form className="stack" onSubmit={e=>{e.preventDefault();if(!busy&&url.trim())void change("POST",{url,title,folder});}}>
 <label className="fieldlabel">{t("Google Drive file link","رابط الملف على Google Drive")}<input className="field" required value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://drive.google.com/file/d/…/view"/></label>
 <div className="twofields"><label className="fieldlabel">{t("Display name (optional)","اسم العرض (اختياري)")}<input className="field" value={title} onChange={e=>setTitle(e.target.value)}/></label><label className="fieldlabel">{t("Folder/category (optional)","القسم (اختياري)")}<input className="field" value={folder} onChange={e=>setFolder(e.target.value)}/></label></div>
 <button className="btn" type="submit" disabled={busy||!url.trim()}>{t("Add to library","إضافة للمكتبة")}</button></form>
 <div className="dashboard-section"><h2>{t("Manage files","إدارة الملفات")}</h2><button type="button" className="btn soft" disabled={busy} onClick={()=>setReload(v=>v+1)}>{t("Refresh","تحديث")}</button></div>
 <div className="twofields"><input className="field" placeholder={t("Search files","بحث عن ملف")} value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}}/><select className="field" value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="all">{t("All","الكل")}</option><option value="active">{t("Visible","ظاهر")}</option><option value="hidden">{t("Removed","محذوف من المكتبة")}</option></select></div>
 {message&&<p role="status" className="notice">{message}</p>}<p className="muted">{items.filter(a=>!a.hidden).length} {t("visible","ظاهر")} · {items.filter(a=>a.hidden).length} {t("removed","محذوف")} {busy?" · …":""}</p>
 {filtered.slice((page-1)*15,page*15).map(a=><div className="detailrow marketing-admin-row" key={a.driveId}><span style={{overflowWrap:"anywhere"}}><b>{a.en}</b><small style={{display:"block"}}>{a.folder||""} · {a.kind} · {a.hidden?t("Removed","محذوف"):t("Visible","ظاهر")}</small></span><div className="actionline"><a className="btn soft" href={"https://drive.google.com/file/d/"+encodeURIComponent(a.driveId)+"/view"} target="_blank" rel="noopener noreferrer">{t("View","عرض")}</a><button type="button" className="btn outline" disabled={busy} onClick={()=>{if(a.hidden||window.confirm(t("Remove this file from the library? The original stays in Drive.","حذف الملف من المكتبة فقط؟ الملف الأصلي سيظل على Drive.")))void change("PATCH",{driveId:a.driveId,hidden:!a.hidden});}}>{a.hidden?t("Restore","استرجاع"):t("Remove","حذف")}</button></div></div>)}
 {!busy&&!filtered.length&&<p className="muted">{t("No matching files","لا توجد ملفات مطابقة")}</p>}
 {filtered.length>15&&<div className="marketing-pagination"><button type="button" className="btn soft" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>{t("Previous","السابق")}</button><span>{page} / {Math.ceil(filtered.length/15)}</span><button type="button" className="btn soft" disabled={page*15>=filtered.length} onClick={()=>setPage(p=>p+1)}>{t("Next","التالي")}</button></div>}
 </details>;
}
