"use client";
import {useState} from "react";
import {useLanguage} from "@/components/LanguageProvider";
export function ShareLinkButton(){
 const {language}=useLanguage(),ar=language==="ar";
 const [link,setLink]=useState(""),[copied,setCopied]=useState(false);
 async function copy(){
  const url=location.origin+"/login";
  setLink(url);
  try{await navigator.clipboard.writeText(url);setCopied(true);}catch{setCopied(false);}
 }
 return <div style={{display:"grid",gap:8,maxWidth:560}}>
  <button type="button" className="btn outline" onClick={copy}>{ar?(copied?"تم نسخ لينك التسجيل":"انسخ لينك التسجيل للفريق"):(copied?"Signup link copied":"Copy team signup link")}</button>
  {link&&<input readOnly dir="ltr" value={link} aria-label={ar?"لينك التسجيل":"Signup link"} onFocus={e=>e.currentTarget.select()}/>}
 </div>;
}
