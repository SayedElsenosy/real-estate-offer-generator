"use client";
import {useEffect,useState} from "react";
import {useLanguage} from "@/components/LanguageProvider";
export function AccountAdminOverview(){
 const {language}=useLanguage(),ar=language==="ar";
 const [stats,setStats]=useState<{registered:number;active:number;generators:number}|null>(null);
 useEffect(()=>{const stop=new AbortController();fetch("/api/admin/account-overview",{cache:"no-store",signal:stop.signal}).then(r=>{if(r.ok)return r.json();}).then(n=>{if(n)setStats(n);}).catch(()=>{});return()=>stop.abort();},[]);
 if(!stats)return null;
 return <section className="panel" style={{margin:"12px auto",maxWidth:1100}} aria-label={ar?"نشاط الحسابات":"Account activity"}>
 <strong>{ar?"نشاط حسابات المستخدمين":"Member account activity"}</strong>
 <p>{ar?`${stats.registered} حساب مسجّل · ${stats.active} فتحوا السيستم · ${stats.generators} عملوا أوفر (آخر ٧ أيام للنشاط)`:`${stats.registered} registered · ${stats.active} active · ${stats.generators} created offers (7-day activity)`}</p>
 </section>;
}
export function AccountLogout(){
 const {language}=useLanguage(),ar=language==="ar";
 const [error,setError]=useState(false);
 return <form onSubmit={e=>e.preventDefault()}><button type="button" className="btn outline" onClick={async()=>{try{const r=await fetch("/api/workspace-account",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode:"logout"})});if(!r.ok)throw Error();location.replace("/login");}catch{setError(true);}}}>{ar?"تسجيل الخروج":"Sign out"}</button>{error&&<span role="alert">{ar?"تعذر تسجيل الخروج":"Unable to sign out"}</span>}</form>;
}
