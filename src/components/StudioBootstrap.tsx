"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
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
  const router = useRouter();
  const { language } = useLanguage();
  const [retryKey, setRetryKey] = useState(0);
  const [requestedId, setRequestedId] = useState<string | null>(null);
  useEffect(() => { setRequestedId(landingOnly ? "" : new URLSearchParams(window.location.search).get("projectId") || ""); }, [landingOnly]);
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
            router.replace("/");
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
            setError(language === "ar"
              ? "تعذر تحميل المشاريع. تأكد من الاتصال وحاول مرة أخرى."
              : "Unable to load projects. Check your connection and try again.");
          }
        }
      }
    }
    void load();
    return () => controller.abort();
  }, [language, retryKey, router]);

  if (bootstrap && requestedId !== null) {
    const chosen = bootstrap.projects.find(p => p.id === requestedId);
    if (chosen) return <Studio key={chosen.id} projects={bootstrap.projects} email={bootstrap.email} initialProjectId={chosen.id} />;
    const ar = language === "ar";
    const palettes = ["mint", "sand", "blue", "rose", "sage"];
    return <div className="shell workspace-home">
      <Sidebar active="home" email={bootstrap.email} shared={bootstrap.email === "Private link access"} />
      <main className="main project-dashboard">
        <div className="dashboard-top"><span>OFFER ATELIER / {ar ? "المشاريع" : "WORKSPACE"}</span><span className="live-label"><i/> {ar ? "بيانات مباشرة" : "Live inventory"}</span></div>
        <section className="dashboard-hero">
          <div className="hero-content"><div className="eyebrow">{ar ? "مساحة عمل عقارية" : "REAL ESTATE WORKSPACE"}</div>
          <h1>{ar ? "كل مشاريعك في مكان واحد." : "Your projects, in one place."}</h1>
          <p>{ar ? "اختر مشروعًا لاستكشاف الوحدات والأسعار وإنشاء عرض مخصص." : "Explore live units, prices and payment plans. Create a tailored property offer."}</p></div>
          <div className="hero-count"><strong>{String(bootstrap.projects.length).padStart(2,"0")}</strong><span>{ar ? "مشاريع" : "Projects"}</span></div>
        </section>
        <div className="dashboard-section"><h2>{ar ? "اختر المشروع" : "Explore projects"}</h2><span>{ar ? "اختر للبدء" : "Choose to get started"}</span></div>
        <div className="project-grid">
          {bootstrap.projects.map((project,i) => <a className={"project-tile "+palettes[i%palettes.length]} key={project.id} href={"/studio?projectId="+encodeURIComponent(project.id)} style={{animationDelay:Math.min(i,8)*45+"ms"}}>
            <div className="project-tile-art" aria-hidden="true"><svg viewBox="0 0 180 90" fill="none"><path d="M28 75V37L64 19V75M64 19L100 37V75M100 75V11L139 29V75M139 29L156 20V75M16 75H166M39 41L54 34M39 52L54 45M39 63L54 56M76 39L89 45M76 51L89 57M112 29L127 36M112 42L127 49M112 55L127 62" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/></svg><span className="project-arrow">{ar ? "↖" : "↗"}</span></div>
            <div className="project-tile-body"><span className="eyebrow">{ar ? "المشروع" : "PROJECT"} / {String(i+1).padStart(2,"0")}</span><h2>{project.name}</h2><span className="project-open">{ar ? "عرض الوحدات والتفاصيل" : "Explore units & details"} <span aria-hidden="true">{ar ? "←" : "→"}</span></span></div>
          </a>)}
        </div>
        {!bootstrap.projects.length && <p className="panel">{ar ? "لا توجد مشاريع متاحة حاليًا." : "No projects available."}</p>}
      </main>
    </div>;
  }
  return <main className="main" role="status" aria-live="polite">
    <div className="panel" style={{ maxWidth: 680, margin: "56px auto" }}>
      <h1>{language === "ar" ? "استوديو عروض الوحدات" : "Property Offer Studio"}</h1>
      {error ? <>
        <p className="notice" role="alert">{error}</p>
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
