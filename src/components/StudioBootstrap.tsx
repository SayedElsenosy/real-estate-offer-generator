"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import ArchitecturalPlan from "@/components/ArchitecturalPlan";
import { useLiveInventory } from "@/hooks/useLiveInventory";
import { readWorkspaceRoute,workspaceHref,workspaceProject,type WorkspaceRoute } from "@/lib/workspace-navigation";
import { Sidebar } from "@/components/Sidebar";
import {PwaInstall} from "@/components/PwaInstall";
import {marketingOnlyProjects} from "@/lib/marketing-catalog";
import {FloatingAssistant} from "@/components/FloatingAssistant";
import {BudgetSearch} from "@/components/BudgetSearch";
import {ProjectHub} from "@/components/ProjectHub";
import Studio from "@/components/Studio";
import { useLanguage } from "@/components/LanguageProvider";

type Bootstrap = {
  projects: Parameters<typeof Studio>[0]["projects"];
  email: string;
};
const RETRY_DELAYS_MS = [0, 400, 1200] as const;

// Retry only transient Worker failures. Never retry unauthorized access,
// cache personal project data publicly or expose OAuth/Drive credentials.
export default function StudioBootstrap({ landingOnly = false }: { landingOnly?: boolean } = {}) {

  const { language } = useLanguage();
  const [retryKey, setRetryKey] = useState(0);
  const [route,setRoute]=useState<WorkspaceRoute|null>(null);
  const lastProject=useRef("");
  useEffect(()=>{
    const sync=()=>{const next=readWorkspaceRoute(window.location.pathname,window.location.search);if(next.projectId&&!marketingOnlyProjects.some(p=>p.id===next.projectId))lastProject.current=next.projectId;setRoute(next);};
    sync();window.addEventListener("popstate",sync);
    return()=>window.removeEventListener("popstate",sync);
  },[]);
  function navigate(href:string,replace=false){
    const url=new URL(href,window.location.origin);
    if(url.origin!==window.location.origin)return;
    const next=readWorkspaceRoute(url.pathname,url.search);
    if(next.projectId&&!marketingOnlyProjects.some(p=>p.id===next.projectId))lastProject.current=next.projectId;
    if(url.pathname+url.search!==window.location.pathname+window.location.search){
      if(replace)window.history.replaceState(null,"",url.pathname+url.search);
      else window.history.pushState(null,"",url.pathname+url.search);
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
    if((key==="plans"||key==="studio")&&!url.searchParams.has("projectId")&&lastProject.current){
      url.searchParams.set("projectId",lastProject.current);
    }
    navigate(url.pathname+url.search);
  }
  const [bootstrap, setBootstrap] = useState<Bootstrap | null>(null);
  const [error, setError] = useState("");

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
            window.location.replace(landingOnly ? "/access" : "/");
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
    if(route.view==="search")return <div onClickCapture={workspaceClick}><BudgetSearch key={route.projectId} projects={bootstrap.projects} email={bootstrap.email} activeProject={bootstrap.projects.some(p=>p.id===route.projectId)?route.projectId:""}/></div>;
    const library=route.view==="marketing"?marketingOnlyProjects.find(p=>p.id===route.projectId):undefined;
    if(library)return <div onClickCapture={workspaceClick}><ProjectHub key={library.id} project={{...library,paymentPlans:[]}} email={bootstrap.email} marketing libraryOnly/></div>;
    const projectId=workspaceProject(route,bootstrap.projects.map(p=>p.id),lastProject.current);
    const chosen=bootstrap.projects.find(p=>p.id===projectId);
    if(chosen&&route.view!=="home")return <div onClickCapture={workspaceClick}><WorkspaceProject key={chosen.id} bootstrap={bootstrap} projectId={chosen.id} route={route} onProjectChange={id=>navigate(workspaceHref(route.view,id))}/></div>;
    const ar = language === "ar";
    const palettes = ["mint", "sand", "blue", "rose", "sage"];
    return <div onClickCapture={workspaceClick}><div className="shell workspace-home">
      <Sidebar active="home" email={bootstrap.email} shared={bootstrap.email === "Private link access"} />
      <main className="main project-dashboard">
        <div className="dashboard-top"><span>OFFER ATELIER / {ar ? "المشاريع" : "WORKSPACE"}</span><span className="live-label"><i/> {ar ? "بيانات مباشرة" : "Live inventory"}</span></div>
        <section className="dashboard-hero">
          <div className="hero-content"><div className="eyebrow">{ar ? "مساحة عمل عقارية" : "REAL ESTATE WORKSPACE"}</div>
          <h1>{ar ? "كل مشاريعك في مكان واحد." : "Your projects, in one place."}</h1>
          <p>{ar ? "اختر مشروعًا لاستكشاف الوحدات والأسعار وإنشاء عرض مخصص." : "Explore live units, prices and payment plans. Create a tailored property offer."}</p></div>
          <div className="hero-count"><strong>{String(bootstrap.projects.length).padStart(2,"0")}</strong><span>{ar ? "مشاريع" : "Projects"}</span></div>
        </section>
        <PwaInstall/><a className="btn" style={{marginTop:14}} href="/studio?view=search">{ar?"البحث بالميزانية والمساعد الذكي":"Budget search & AI assistant"}</a><div className="dashboard-section"><h2>{ar ? "اختر المشروع" : "Explore projects"}</h2><span>{ar ? "اختر للبدء" : "Choose to get started"}</span></div>
        <div className="project-grid">
          {bootstrap.projects.map((project,i) => <a className={"project-tile "+palettes[i%palettes.length]} key={project.id} href={workspaceHref("overview",project.id)} style={{animationDelay:Math.min(i,8)*45+"ms"}}>
            <div className="project-tile-art" aria-hidden="true"><svg viewBox="0 0 180 90" fill="none"><path d="M28 75V37L64 19V75M64 19L100 37V75M100 75V11L139 29V75M139 29L156 20V75M16 75H166M39 41L54 34M39 52L54 45M39 63L54 56M76 39L89 45M76 51L89 57M112 29L127 36M112 42L127 49M112 55L127 62" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/></svg><span className="project-arrow">{ar ? "↖" : "↗"}</span></div>
            <div className="project-tile-body"><span className="eyebrow">{ar ? "المشروع" : "PROJECT"} / {String(i+1).padStart(2,"0")}</span><h2>{project.name}</h2><span className="project-open">{ar ? "عرض الوحدات والتفاصيل" : "Explore units & details"} <span aria-hidden="true">{ar ? "←" : "→"}</span></span></div>
          </a>)}
        </div>
        <div className="dashboard-section"><h2>{ar?"مكتبات تسويقية إضافية":"Additional marketing libraries"}</h2></div><div className="project-grid">{marketingOnlyProjects.map(p=><a className="project-tile" key={p.id} href={workspaceHref("marketing",p.id)}><div className="project-tile-body"><span className="eyebrow">{ar?"مكتبة تسويقية فقط":"MARKETING ONLY"}</span><h2>{p.name}</h2><span className="project-open">{ar?"عرض المواد":"Explore materials"} ↗</span></div></a>)}</div>
        {!bootstrap.projects.length && <p className="panel">{ar ? "لا توجد مشاريع متاحة حاليًا." : "No projects available."}</p>}
      </main>
    </div></div>;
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
  return <>{renderWorkspace()}{bootstrap&&route&&<FloatingAssistant activeProject={bootstrap.projects.some(p=>p.id===route.projectId)?route.projectId:lastProject.current} projectNames={bootstrap.projects} onNavigate={navigate}/>}</>;
}

/** One live inventory poll per selected project, reused across both views. */
function WorkspaceProject({bootstrap,projectId,route,onProjectChange}:{bootstrap:Bootstrap;projectId:string;route:WorkspaceRoute;onProjectChange:(id:string)=>void}){
 const includeFloors=!["cairo-plaza","nasa","vida","kawn"].includes(projectId);
 const inventory=useLiveInventory(projectId,includeFloors);
 if(route.view==="overview"||route.view==="marketing")return <ProjectHub project={bootstrap.projects.find(p=>p.id===projectId)!} email={bootstrap.email} inventory={inventory} marketing={route.view==="marketing"}/>;
 if(route.view==="plans")return <ArchitecturalPlan email={bootstrap.email} projects={bootstrap.projects} projectId={projectId} onProjectChange={onProjectChange} inventory={inventory}/>;
 return <Studio key={route.unitCode+"|"+route.unitFloor+"|"+(route.planId||"")} email={bootstrap.email} projects={bootstrap.projects} initialProjectId={projectId} onProjectChange={onProjectChange} inventory={inventory} requestedUnitCode={route.unitCode} requestedUnitFloor={route.unitFloor} requestedPlanId={route.planId}/>;
}
