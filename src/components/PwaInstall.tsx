"use client";
import {useEffect,useState} from "react";
import {useLanguage} from "@/components/LanguageProvider";
type InstallEvent=Event & {prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>};
export function PwaInstall(){
 const [prompt,setPrompt]=useState<InstallEvent|null>(null),[help,setHelp]=useState(false),[installed,setInstalled]=useState(false);
 const {language}=useLanguage(),ar=language==="ar";
 useEffect(()=>{
 if(!window.isSecureContext)return;
 const standalone=()=>window.matchMedia("(display-mode: standalone)").matches||!!(navigator as Navigator & {standalone?:boolean}).standalone;
 setInstalled(standalone());
 const capture=(e:Event)=>{e.preventDefault();setPrompt(e as InstallEvent);};
 const done=()=>{setInstalled(true);setPrompt(null);setHelp(false);};
 window.addEventListener("beforeinstallprompt",capture);window.addEventListener("appinstalled",done);
 if("serviceWorker" in navigator)void navigator.serviceWorker.register("/atelier-sw.js",{scope:"/"}).catch(()=>{});
 return()=>{window.removeEventListener("beforeinstallprompt",capture);window.removeEventListener("appinstalled",done);};
 },[]);
 if(installed)return null;
 return <div className="pwa-install"><button type="button" className="btn soft" onClick={async()=>{if(prompt){try{await prompt.prompt();await prompt.userChoice;}finally{setPrompt(null);}}else setHelp(v=>!v);}}>{ar?"تثبيت التطبيق":"Install app"}</button>{help&&<div className="notice">{ar?"على Android افتح قائمة Chrome واختر تثبيت التطبيق أو إضافة للشاشة الرئيسية. على iPhone افتح Safari ثم مشاركة ← إضافة إلى الشاشة الرئيسية.":"Android: Chrome menu → Install app or Add to Home screen. iPhone: Safari → Share → Add to Home Screen."}</div>}</div>;
}
