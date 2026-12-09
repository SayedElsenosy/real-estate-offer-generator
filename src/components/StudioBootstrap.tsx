"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import ArchitecturalPlan from "@/components/ArchitecturalPlan";
import { useLiveInventory } from "@/hooks/useLiveInventory";
import { readWorkspaceRoute,workspaceHref,workspaceProject,workspaceSessionHref,type WorkspaceRoute } from "@/lib/workspace-navigation";
import { Sidebar } from "@/components/Sidebar";
import {HomeProjectCards} from "@/components/HomeProjectCards";
import {PwaInstall} from "@/components/PwaInstall";
import {marketingOnlyProjects} from "@/lib/marketing-catalog";
import {FavoritesPanel} from "@/components/FavoritesPanel";
import {InventoryNotifications} from "@/components/InventoryNotifications";
import {FloatingAssistant} from "@/components/FloatingAssistant";
import {MarketingContentStudio} from "@/components/MarketingContentStudio";
import {ComparisonWorkspace} from "@/components/ComparisonWorkspace";
import {BudgetSearch} from "@/components/BudgetSearch";
import {ProjectHub} from "@/components/ProjectHub";
import Studio from "@/components/Studio";
import {studyEvent} from "@/lib/usage-study-client";
import { useLanguage } from "@/components/LanguageProvider";

type Bootstrap = {
  projects: Parameters<typeof Studio>[0]["projects"];
  email: string;
  isAdmin: boolean;
};
const RETRY_DELAYS_MS = [0, 400, 1200] as const;

// Retry only transient Worker failures. Never retry unauthorized access,
// cache personal project data publicly or expose OAuth/Drive credentials.
export default function StudioBootstrap({ landingOnly = false }: { landingOnly?: boolean } = {}) {

  const { language } = useLanguage();
  const [retryKey, setRetryKey] = useState(0);
  const [route,setRoute]=useState<WorkspaceRoute|null>(null);
  const lastProject=useRef("");
  const entryPath=useRef("");
  useEffect(()=>{
    entryPath.current=window.location.pathname;
    const sync=()=>{const next=readWorkspaceRoute(window.location.pathname,window.location.search);if(next.projectId&&!marketingOnlyProjects.some(p=>p.id===next.projectId))lastProject.current=next.projectId;setRoute(next);};
    sync();window.addEventListener("popstate",sync);
    return()=>window.removeEventListener("popstate",sync);
  },[]);
  function navigate(href:string,replace=false){
    const url=new URL(href,window.location.origin);
    if(url.origin!==window.location.origin)return;
    const next=readWorkspaceRoute(url.pathname,url.search);
    if(next.projectId&&!marketingOnlyProjects.some(p=>p.id===next.projectId))lastProject.current=next.projectId;
    const hrefInSession=workspaceSessionHref(entryPath.current||window.location.pathname,next);
    if(hrefInSession!==window.location.pathname+window.location.search){
      if(replace)window.history.replaceState(null,"",hrefInSession);
      else window.history.pushState(null,"",hrefInSession);
    }
    setRoute(next);
    if(!replace)window.scrollTo({top:0,behavior:"instant"});
  }
  function workspaceClick(e:MouseEvent<HTMLDivElement>){
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    const link=e.target instanceof Element?e.target.closest<HTMLAnchorElement>("a[href]"):null;
    if(!link||link.download||link.hasAttribute("download")||(link.target&&link.target!=="_self"))return;
    const url=new URL(link.href,window.location.origin);
    if(url.origin!==window.location.origin||!["/studio","/plans","/shared"].includes(url.pathname)||url.hash)return;
    e.preventDefault();e.stopPropagation();
    const key=link.dataset.navKey;
    if((key==="plans"||key==="studio")&&!url.searchParams.has("projectId")){
      const project=lastProject.current||bootstrap?.projects.find(p=>p.id==="cairo-plaza")?.id||bootstrap?.projects[0]?.id;
      if(project)url.searchParams.set("projectId",project);
    }
    navigate(url.pathname+url.search);
  }
  const [bootstrap, setBootstrap] = useState<Bootstrap | null>(null);
  const [error, setError] = useState("");
  useEffect(()=>{if(bootstrap)studyEvent("visit");},[bootstrap]);
  useEffect(()=>{if(bootstrap&&route)studyEvent("view_"+route.view,route.projectId||"");},[bootstrap,route?.view,route?.projectId]);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      for (let attempt = 0; attempt < RETRY_DELAYS_MS.length; attempt++) {
        if (attempt > 0) {
          await new Promise<void>(resolve => {
            window.setTimeout(resolve, RETRY_DELAYS_MS[attempt]);
          });
        }
        if (controller.signal.aborted) return;
        try {
          const response = await fetch("/api/studio/bootstrap", {
            cache: "no-store",
            credentials: "same-origin",
            signal: controller.signal
          });
          if (response.status === 401) {
            window.location.replace("/login");
            return;
          }
          if (!response.ok) {
            if ([429, 500, 502, 503, 504].includes(response.status) &&
                attempt + 1 < RETRY_DELAYS_MS.length) continue;
            throw new Error("Workspace request failed");
          }
          const payload: unknown = await response.json();
          if (!payload || typeof payload !== "object" ||
              !("projects" in payload) ||
              !Array.isArray(payload.projects) ||
              !("email" in payload) ||
              typeof payload.email !== "string") {
            throw new Error("Invalid workspace data");
          }
          if (!controller.signal.aborted) setBootstrap(payload as Bootstrap);
          return;
        } catch {
          if (controller.signal.aborted) return;
          if (attempt + 1 === RETRY_DELAYS_MS.length) {
            setError("workspace-unavailable");
          }
        }
      }
    }
    void load();
    return () => controller.abort();
  }, [retryKey, landingOnly]);

  function renderWorkspace(){
  if (bootstrap && route) {
    if(route.view==="content")return <><MarketingContentStudio key={JSON.stringify([route.projectId,route.unitCode,route.unitFloor,route.planId])} projects={bootstrap.projects} email={bootstrap.email} initialProject={route.projectId||lastProject.current} initialUnit={route.unitCode} initialFloor={route.unitFloor} initialPlan={route.planId}/></>;
    if(route.view==="compare")return <><ComparisonWorkspace email={bootstrap.email} projects={bootstrap.projects}/></>;
    if(route.view==="search")return <><BudgetSearch key={route.projectId} projects={bootstrap.projects} email={bootstrap.email} activeProject={bootstrap.projects.some(p=>p.id===route.projectId)?route.projectId:""}/></>;
    const library=route.view==="marketing"?marketingOnlyProjects.find(p=>p.id===route.projectId):undefined;
    if(library)return <><ProjectHub key={library.id} project={{...library,paymentPlans:[]}} email={bootstrap.email} marketing libraryOnly/></>;
    const projectId=workspaceProject(route,bootstrap.projects.map(p=>p.id),lastProject.current);
    const chosen=bootstrap.projects.find(p=>p.id===projectId);
    if(chosen&&route.view!=="home")return <><WorkspaceProject key={chosen.id} bootstrap={bootstrap} projectId={chosen.id} route={route} onProjectChange={id=>navigate(workspaceHref(route.view,id))}/></>;
    const ar = language === "ar";

    return <><main className="main project-dashboard">
        <div className="dashboard-top"><span>OFFER ATELIER / {ar ? "المشاريع" : "WORKSPACE"}</span><span className="live-label"><i/> {ar ? "بيانات مباشرة" : "Live inventory"}</span></div>
        <section className="dashboard-hero">
          <div className="hero-content"><div className="eyebrow">{ar ? "مساحة عمل عقارية" : "REAL ESTATE WORKSPACE"}</div>
          <h1>{ar ? "كل مشاريعك في مكان واحد." : "Your projects, in one place."}</h1>
          <p>{ar ? "اختر مشروعًا لاستكشاف الوحدات والأسعار وإنشاء عرض مخصص." : "Explore live units, prices and payment plans. Create a tailored property offer."}</p></div>
          <div className="hero-count"><strong>{String(bootstrap.projects.length).padStart(2,"0")}</strong><span>{ar ? "مشاريع" : "Projects"}</span></div>
        </section>
        <PwaInstall/><a className="btn soft" style={{marginTop:14,marginInlineEnd:8}} href="/studio?view=content">{ar?"استوديو المحتوى التسويقي":"Marketing content studio"}</a><a className="btn soft" style={{marginTop:14,marginInlineEnd:8}} href="/studio?view=compare">{ar?"المقارنة الاحترافية":"Professional comparison"}</a><a className="btn" style={{marginTop:14}} href="/studio?view=search">{ar?"البحث بالميزانية والمساعد الذكي":"Budget search & AI assistant"}</a><div className="dashboard-section"><h2>{ar ? "اختر المشروع" : "Explore projects"}</h2><span>{ar ? "اختر للبدء" : "Choose to get started"}</span></div>
        <HomeProjectCards projects={bootstrap.projects} ar={ar}/>
        <div className="dashboard-section"><h2>{ar?"مكتبات تسويقية إضافية":"Additional marketing libraries"}</h2></div>
        <HomeProjectCards projects={[...marketingOnlyProjects]} ar={ar} libraryOnly/>
        {!bootstrap.projects.length && <p className="panel">{ar ? "لا توجد مشاريع متاحة حاليًا." : "No projects available."}</p>}
      </main></>;
  }
  return <main className="main" role="status" aria-live="polite">
    <div className="panel" style={{ maxWidth: 680, margin: "56px auto" }}>
      <h1>{language === "ar" ? "استوديو عروض الوحدات" : "Property Offer Studio"}</h1>
      {error ? <>
        <p className="notice" role="alert">{language==="ar"?"تعذر تحميل المشاريع. تأكد من الاتصال وحاول مرة أخرى.":"Unable to load projects. Check your connection and try again."}</p>
        <button type="button" className="btn gold" onClick={() => {
          setError("");
          setRetryKey(key => key + 1);
        }}>{language === "ar" ? "إعادة المحاولة" : "Retry"}</button>
      </> : <p className="muted">{
        language === "ar" ? "جاري تحميل المشاريع وأنظمة السداد..." :
          "Loading your projects and payment plans..."
      }</p>}
    </div>
  </main>;
  }
  if(!bootstrap||!route)return renderWorkspace();
  const ar=language==="ar",shared=bootstrap.email==="Private link access";
  const projectId=workspaceProject(route,bootstrap.projects.map(p=>p.id),lastProject.current);
  const active=route.view==="plans"?"plans":route.view==="search"?"search":route.view==="home"||route.view==="compare"||route.view==="content"?"home":"studio";
  return <div className="shell workspace-shell" onClickCapture={workspaceClick}>
    <Sidebar active={active} isAdmin={bootstrap.isAdmin} email={bootstrap.email} shared={shared} projectId={projectId||lastProject.current}/>
    <div className="workspace-body">
      <header className="workspace-toolbar" dir={ar?"rtl":"ltr"}><a className="workspace-toolbar-home" href={workspaceHref("home","",shared)}>{ar?"كل المشاريع":"All projects"}</a><div className="workspace-toolbar-actions"><button type="button" className="btn outline" onClick={async()=>{try{const res=await fetch("/api/workspace-account",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode:"logout"})});if(res.ok)window.location.replace("/login");else window.alert(ar?"تعذر تسجيل الخروج. حاول مرة أخرى.":"Unable to sign out. Try again.");}catch{window.alert(ar?"تعذر تسجيل الخروج. حاول مرة أخرى.":"Unable to sign out. Try again.");}}}>{ar?"خروج":"Sign out"}</button><FavoritesPanel onNavigate={navigate}/><InventoryNotifications projects={bootstrap.projects} onNavigate={navigate} home={route.view==="home"}/></div></header>
      <p className="muted" style={{fontSize:11,margin:"4px 12px"}}>{ar?"يتم قياس استخدام المميزات بمعرّف متصفح عشوائي لتحسين الخدمة، دون تخزين بيانات العملاء أو الأوفرات.":"Feature usage is measured with a random browser ID; customer details and offers are not stored."}</p>{renderWorkspace()}
    </div>
    <FloatingAssistant activeProject={projectId||lastProject.current} projectNames={bootstrap.projects} onNavigate={navigate}/>
  </div>;
}

/** One live inventory poll per selected project; lazy mounted tabs preserve choices. */
function WorkspaceProject({bootstrap,projectId,route,onProjectChange}:{bootstrap:Bootstrap;projectId:string;route:WorkspaceRoute;onProjectChange:(id:string)=>void}){
 const {language}=useLanguage(),ar=language==="ar";
 const includeFloors=!["cairo-plaza","nasa","vida","kawn","aqmar"].includes(projectId);
 const inventory=useLiveInventory(projectId,includeFloors);
 const [visited,setVisited]=useState<WorkspaceRoute["view"][]>([route.view]);
 if(!visited.includes(route.view))setVisited([...visited,route.view]);
 const [requested,setRequested]=useState({code:route.unitCode,floor:route.unitFloor,plan:route.planId||""});
 if(route.view==="studio"&&route.unitCode&&(requested.code!==route.unitCode||requested.floor!==route.unitFloor||requested.plan!==(route.planId||"")))setRequested({code:route.unitCode,floor:route.unitFloor,plan:route.planId||""});
 const tabs=[["overview",ar?"نظرة عامة":"Overview"],["studio",ar?"الأوفرات":"Offers"],["plans",ar?"المخطط التفاعلي":"Interactive plans"],["marketing",ar?"المكتبة التسويقية":"Marketing library"]] as const;
 return <div className="workspace-project">
 <nav className="project-tabs workspace-section-tabs" aria-label={ar?"أقسام المشروع":"Project sections"}>{tabs.map(([view,label])=><a key={view} href={workspaceHref(view,projectId)} aria-current={route.view===view?"page":undefined}>{label}</a>)}</nav>
 {(visited.includes("overview")||visited.includes("marketing"))&&<div hidden={route.view!=="overview"&&route.view!=="marketing"}><ProjectHub project={bootstrap.projects.find(p=>p.id===projectId)!} email={bootstrap.email} inventory={inventory} marketing={route.view==="marketing"}/></div>}
 {visited.includes("plans")&&<div hidden={route.view!=="plans"}><ArchitecturalPlan email={bootstrap.email} projects={bootstrap.projects} projectId={projectId} onProjectChange={onProjectChange} inventory={inventory}/></div>}
 {visited.includes("studio")&&<div hidden={route.view!=="studio"}><Studio key={JSON.stringify(requested)} email={bootstrap.email} projects={bootstrap.projects} initialProjectId={projectId} onProjectChange={onProjectChange} inventory={inventory} requestedUnitCode={requested.code} requestedUnitFloor={requested.floor} requestedPlanId={requested.plan}/></div>}
 </div>;
}
