"use client";
import {useState} from "react";
import {useLanguage} from "@/components/LanguageProvider";
export function AccountLogout(){
 const {language}=useLanguage(),ar=language==="ar";
 const [error,setError]=useState(false);
 return <form onSubmit={e=>e.preventDefault()}><button type="button" className="btn outline" onClick={async()=>{try{const r=await fetch("/api/workspace-account",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode:"logout"})});if(!r.ok)throw Error();location.replace("/login");}catch{setError(true);}}}>{ar?"تسجيل الخروج":"Sign out"}</button>{error&&<span role="alert">{ar?"تعذر تسجيل الخروج":"Unable to sign out"}</span>}</form>;
}
