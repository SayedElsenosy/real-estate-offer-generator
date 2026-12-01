"use client";
import {useEffect,useState} from "react";
import {useLanguage} from "@/components/LanguageProvider";
type Follow={project:string;unit:string;floor:string};
const keyBytes=(s:string)=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
export function PushControls({follows}:{follows:Follow[]}){
 const {language}=useLanguage(),ar=language==="ar",t=(en:string,a:string)=>ar?a:en;
 const [supported,setSupported]=useState(false),[enabled,setEnabled]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 useEffect(()=>{const ok=typeof window!=="undefined"&&"Notification" in window&&"serviceWorker" in navigator&&"PushManager" in window;setSupported(ok);if(ok)void navigator.serviceWorker.getRegistration("/").then(r=>r?.pushManager.getSubscription()).then(s=>setEnabled(!!s)).catch(()=>{});},[]);
 async function enable(){
 setBusy(true);setMessage("");
 try{
 const permission=await Notification.requestPermission();if(permission!=="granted")throw Error(t("Notification permission was not granted.","لم يتم السماح بالإشعارات."));
 await navigator.serviceWorker.register("/atelier-sw.js",{scope:"/"});
 const reg=await navigator.serviceWorker.ready;
 const r=await fetch("/api/push",{cache:"no-store"});if(!r.ok)throw Error();const {publicKey}=await r.json();
 const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(publicKey)});
 const json=sub.toJSON();const saved=await fetch("/api/push",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind:"subscribe",endpoint:sub.endpoint,p256dh:json.keys?.p256dh,auth:json.keys?.auth,language,follows})});if(!saved.ok)throw Error();
 setEnabled(true);setMessage(t("Push notifications enabled.","تم تفعيل إشعارات الموبايل."));
 }catch(e){setMessage(e instanceof Error&&e.message?e.message:t("Unable to enable push.","تعذر تفعيل الإشعارات."));}finally{setBusy(false);}
 }
 async function disable(){
 setBusy(true);setMessage("");
 try{const r=await navigator.serviceWorker.getRegistration("/"),sub=await r?.pushManager.getSubscription();if(sub){const response=await fetch("/api/push",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind:"disable",endpoint:sub.endpoint})});if(!response.ok)throw Error();await sub.unsubscribe();}setEnabled(false);setMessage(t("Push disabled.","تم إيقاف إشعارات الموبايل."));}catch{setMessage(t("Could not disable push. Retry or change browser permissions.","تعذر إيقاف الإشعارات. حاول مجددًا أو عدّل صلاحيات المتصفح."));}finally{setBusy(false);}
 }
 if(!supported)return <p className="muted">{t("This browser does not currently support web push. On iPhone, add the site to your Home Screen first.","المتصفح لا يدعم الإشعارات حاليًا. على iPhone ضيف الموقع للشاشة الرئيسية أولًا.")}</p>;
 return <div className="stack"><small>{follows.length?t("Push follows apply after updating the subscription.","اضغط تحديث متابعة إشعارات الموبايل بعد تغيير الوحدات المتابعة."):t("Push for all projects.","الإشعارات لكل المشاريع.")}</small><button type="button" className="btn" disabled={busy} onClick={()=>void enable()}>{enabled?t("Update push follows","تحديث متابعة إشعارات الموبايل"):t("Enable phone notifications","تفعيل إشعارات الموبايل")}</button>{enabled&&<button type="button" className="btn soft" disabled={busy} onClick={()=>void disable()}>{t("Disable phone notifications","إيقاف إشعارات الموبايل")}</button>}{message&&<p role="status" className="muted">{message}</p>}</div>;
}
