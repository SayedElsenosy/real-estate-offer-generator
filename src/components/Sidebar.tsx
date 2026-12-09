"use client";
import Link from "next/link";
import {useLayoutEffect,useRef} from "react";
import { useLanguage } from "@/components/LanguageProvider";

export function Sidebar({ email, active, shared = false, isAdmin = false, projectId = "" }: { email?: string | null; shared?: boolean; isAdmin?: boolean; projectId?:string; active: "home" | "studio" | "plans" | "admin" | "search" }) {
  const {language,setLanguage,tr}=useLanguage();
  const items = [{ href: shared ? "/shared" : "/studio", text: "Overview", key: "home" }, { href: "/studio"+(projectId?"?projectId="+encodeURIComponent(projectId):""), text: "Offer Studio", key: "studio" }, { href: "/plans"+(projectId?"?projectId="+encodeURIComponent(projectId):""), text: "Interactive Plans", key: "plans" }, { href: "/studio?view=search"+(projectId?"&projectId="+encodeURIComponent(projectId):""), text: language==="ar"?"البحث الذكي":"Smart search", key: "search" }, { href: "/admin", text: language==="ar"?"الإدارة":"Admin", key: "admin" }] as const;
  const menuRef=useRef<HTMLElement>(null);
  const indicatorRef=useRef<HTMLSpanElement>(null);
  // Workspace routes may remount this component. Restore the previous
  // item position so the mobile pill still slides across route changes.
  useLayoutEffect(()=>{
    const menu=menuRef.current,pill=indicatorRef.current;
    if(!menu||!pill)return;
    const mobile=window.matchMedia("(max-width:760px)");
    const reduced=window.matchMedia("(prefers-reduced-motion:reduce)");
    const storageKey="offer-atelier-mobile-nav-active";
    let previous:string|null=null,frame=0,secondFrame=0;
    try{previous=sessionStorage.getItem(storageKey);sessionStorage.setItem(storageKey,active);}catch{}
    const link=(key:string|null)=>Array.from(menu.querySelectorAll<HTMLAnchorElement>("a[data-nav-key]")).find(a=>a.dataset.navKey===key);
    function position(a:HTMLAnchorElement|undefined,animate:boolean){
      if(!a||!pill)return;
      pill.style.transition=animate?"":"none";
      pill.style.width=a.offsetWidth+"px";
      pill.style.height=a.offsetHeight+"px";
      pill.style.transform="translate("+a.offsetLeft+"px,"+a.offsetTop+"px)";
      pill.style.opacity="1";
    }
    function sync(){if(mobile.matches)position(link(active),false);}
    if(mobile.matches){
      if(previous&&previous!==active&&link(previous)&&!reduced.matches){
        position(link(previous),false);
        frame=requestAnimationFrame(()=>{secondFrame=requestAnimationFrame(()=>position(link(active),true));});
      }else sync();
    }
    const resize=()=>{cancelAnimationFrame(frame);cancelAnimationFrame(secondFrame);sync();};
    window.addEventListener("resize",resize);
    mobile.addEventListener("change",resize);
    return()=>{cancelAnimationFrame(frame);cancelAnimationFrame(secondFrame);window.removeEventListener("resize",resize);mobile.removeEventListener("change",resize);};
  },[active,shared,language]);
  const paths = {home:"M3 10L12 3L21 10V21H15V14H9V21H3Z",studio:"M5 3H15L19 7V21H5ZM14 3V8H19M8 12H16M8 16H16",plans:"M3 5L9 3L15 5L21 3V19L15 21L9 19L3 21ZM9 3V19M15 5V21",search:"M10 3A7 7 0 1 0 10 17A7 7 0 1 0 10 3M15 15L21 21",admin:"M12 3V6M12 18V21M3 12H6M18 12H21M5.6 5.6L7.8 7.8M16.2 16.2L18.4 18.4M5.6 18.4L7.8 16.2M16.2 7.8L18.4 5.6M16 12A4 4 0 1 1 8 12A4 4 0 0 1 16 12Z"};
  return <aside className="sidebar">
    <Link href={shared ? "/shared" : "/studio"} className="brand" dir="ltr" aria-label="Offer Atelier" title="Offer Atelier"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 18L10 6H13L8 18M12 18L17 6H20L15 18"/></svg></Link>
    <div className="side-cap">{tr("REAL ESTATE PROPOSALS")}</div>
    <nav ref={menuRef} className="menu" aria-label={language==="ar"?"التنقل الرئيسي":"Main navigation"}><span ref={indicatorRef} className="mobile-nav-indicator" aria-hidden="true"/>{items.filter(item => isAdmin || item.key !== "admin").map(item => <Link key={item.key} data-nav-key={item.key} href={item.href} title={tr(item.text)} aria-label={tr(item.text)} aria-current={active===item.key?"page":undefined} className={active === item.key ? "active" : ""}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><path d={paths[item.key]}/></svg><span className="rail-label">{tr(item.text)}</span></Link>)}</nav>
    <button type="button" className="lang-toggle" aria-label={language==="ar"?"Switch to English":"التحويل إلى العربية"} title={language==="ar"?"English":"العربية"} onClick={()=>setLanguage(language==="ar"?"en":"ar")}>
      <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18Z"/></svg>
    </button>
    <div className="sidebar-bottom">{email ? <><div className="side-cap">{tr("SIGNED IN")}</div><div dir="ltr">{email}</div></> : "Neon PostgreSQL + Cloudflare"}<p>{tr("Independent property offers platform")}</p></div>
  </aside>;
}
