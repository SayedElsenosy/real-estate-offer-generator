"use client";
import {useEffect,useRef,useState} from "react";
import {engagementEnabled,engagementKey,type EngagementKind} from "@/lib/offer-engagement";
export function useOfferEngagement(token:string,ready:boolean){
 // Choice and deduplication live only in this page's memory, not cookies or storage.
 const [consent,setConsent]=useState<"unset"|"yes"|"no">("unset"),[preview,setPreview]=useState(true);
 const sent=useRef(new Set<string>());
 useEffect(()=>{setPreview(new URLSearchParams(location.search).get("preview")==="1");},[]);
 useEffect(()=>{sent.current.clear();},[token]);
 function track(kind:EngagementKind,planId?:string){
 if(!token||!ready||!engagementEnabled(consent==="yes",preview,document.visibilityState==="visible"))return;
 const key=engagementKey(kind,planId);if(sent.current.has(key))return;sent.current.add(key);
 void fetch("/api/customer-offer/engagement",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token,kind,...(planId?{planId}:{})}),cache:"no-store",keepalive:true}).catch(()=>{});
 }
 useEffect(()=>{if(ready&&consent==="yes"&&!preview){track("open");const wake=()=>track("open");document.addEventListener("visibilitychange",wake);return()=>document.removeEventListener("visibilitychange",wake);}},[token,ready,consent,preview]);
 return {consent,setConsent,preview,track};
}
