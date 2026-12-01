"use client";
import { useEffect,useState,type ReactNode } from "react";
import { AdminFrame,AdminOverview,adminSections,type AdminSection } from "@/components/AdminControlPanel";
import { FloorPlanEditor } from "@/components/FloorPlanEditor";
import { useLanguage } from "@/components/LanguageProvider";
import {FloatingAssistant} from "@/components/FloatingAssistant";
import {UsageAnalytics} from "@/components/UsageAnalytics";
import {InventoryNotifications} from "@/components/InventoryNotifications";
import {MarketingAdmin} from "@/components/MarketingAdmin";
import { ShareLinkButton } from "@/components/ShareLinkButton";

type Plan = { id: string; name: string; downPaymentPct: string; maintenancePct: string; discountPct:string; secondDownPaymentPct:string; secondDownOffsetMonths:number; quarterlyEndAtTerm:boolean; ordinaryInstallmentRebate:string; months: number; startOffsetMonths: number; installmentIntervalMonths: number; deliveryMonths: number | null; deliveryCollectionEnabled: boolean; deliveryCollectionPct: string };
type Shape = { unitCode: string; d: string };
type Floor = { id: string; name: string; floor: string | null; viewBox: string; shapes: Shape[] };
type Project = {
  id: string; name: string; spreadsheetId: string | null; sheetRange: string;
  companyName: string; logoUrl: string | null; paymentPlans: Plan[]; floorPlans: Floor[];
};
const blankPlan = { id: "", name: "", discountPct:"0", secondDownPaymentPct:"0", secondDownOffsetMonths:"0", quarterlyEndAtTerm:false, ordinaryInstallmentRebate:"0", downPaymentPct: "10", maintenancePct: "8", months: "80", startOffsetMonths: "1", installmentIntervalMonths: "1", deliveryMonths: "", deliveryCollectionEnabled: false, deliveryCollectionPct: "0" };
const blankFloor = { id: "", name: "", floor: "", viewBox: "0 0 1000 700", shapes: [] as Shape[] };
function extractPaths(source: string): { viewBox: string; shapes: Shape[] } {
  const document = new DOMParser().parseFromString(source, "image/svg+xml");
  if (document.querySelector("parsererror") || document.documentElement.localName !== "svg") throw Error("Invalid SVG file.");
  const root = document.documentElement;
  const viewBox = root.getAttribute("viewBox") || "0 0 1000 700";
  const paths: Shape[] = [];
  for (const node of Array.from(root.querySelectorAll("path[id],polygon[id],rect[id],path[data-unit-code],polygon[data-unit-code],rect[data-unit-code]"))) {
    const code = (node.getAttribute("data-unit-code") || node.getAttribute("id") || "").trim();
    let d = node.getAttribute("d") || "";
    if (node.localName === "polygon") {
      const pairs = (node.getAttribute("points") || "").trim().split(/\s+/);
      if (pairs.length >= 3) d = "M " + pairs.join(" L ") + " Z";
    }
    if (node.localName === "rect") {
      const x = Number(node.getAttribute("x") || 0), y = Number(node.getAttribute("y") || 0),
        w = Number(node.getAttribute("width")), h = Number(node.getAttribute("height"));
      if (w>0 && h>0) d = "M " + x + " " + y + " H " + (x+w) + " V " + (y+h) + " H " + x + " Z";
    }
    if (code && d && /^[\d\s,.+\-eEmlhvcsqtazMLHVCSQTAZ]+$/.test(d)) paths.push({unitCode:code,d});
  }
  if (!paths.length) throw Error("SVG has no supported shapes with unit IDs. Each path/polygon/rect needs id=UnitCode.");
  return { viewBox, shapes: paths };
}
export default function AdminPanel({ email, projects, logout }: { email: string; projects: Project[];logout?:ReactNode }) {
  const { tr,language } = useLanguage();
  const ar=language==="ar";
  const [section,setSection]=useState<AdminSection>("overview");
  const [notificationUnread,setNotificationUnread]=useState(0);
  const [visited,setVisited]=useState<AdminSection[]>(["overview"]);
  useEffect(()=>{const sync=()=>{const s=location.hash.slice(1) as AdminSection;if(adminSections.some(x=>x.id===s)){setSection(s);setVisited(v=>v.includes(s)?v:[...v,s]);}else{setSection("overview");setVisited(v=>v.includes("overview")?v:[...v,"overview"]);}};sync();window.addEventListener("hashchange",sync);return()=>window.removeEventListener("hashchange",sync);},[]);
  const [items, setItems] = useState(projects);
  const [id, setId] = useState(items.find(p=>p.id==="cairo-plaza")?.id || items[0]?.id || "");
  const [plan, setPlan] = useState(blankPlan);
  const [floor, setFloor] = useState(blankFloor);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const project = items.find(p => p.id === id);
  function go(s:AdminSection){if(busy)return;setSection(s);setVisited(v=>v.includes(s)?v:[...v,s]);history.replaceState(null,"",location.pathname+location.search+"#"+s);window.scrollTo({top:0,behavior:"instant"});}
  function selectProject(next:string){if(busy||next===id)return;setId(next);setPlan(blankPlan);setFloor(blankFloor);setNotice("");}
  function openProject(next:string,s:AdminSection){if(busy)return;selectProject(next);go(s);}
  const projectSection=["projects","payment","floorplans"].includes(section);
  function changeProject(key: "spreadsheetId" | "sheetRange" | "companyName" | "logoUrl", value: string) {
    setItems(old => old.map(p => p.id === id ? { ...p, [key]: value } : p));
  }
  async function readCompanyLogo(file:File) {
    setNotice("");
    if(!["image/png","image/jpeg"].includes(file.type) || file.size>6_000_000){
      setNotice(tr("Choose a PNG or JPEG logo under 6 MB."));return;
    }
    const objectUrl=URL.createObjectURL(file);
    try{
      const image=new Image();
      image.src=objectUrl;
      await image.decode();
      if(!image.naturalWidth||!image.naturalHeight)throw Error("Invalid image.");
      const factor=Math.min(1,500/Math.max(image.naturalWidth,image.naturalHeight));
      const canvas=document.createElement("canvas");
      canvas.width=Math.max(1,Math.round(image.naturalWidth*factor));
      canvas.height=Math.max(1,Math.round(image.naturalHeight*factor));
      const ctx=canvas.getContext("2d");if(!ctx)throw Error("Image processing is unavailable.");
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      let encoded=canvas.toDataURL(file.type,0.88);
      if(encoded.length>350000) encoded=canvas.toDataURL("image/jpeg",0.78);
      if(encoded.length>350000)throw Error("Logo remains too large. Choose a smaller picture.");
      changeProject("logoUrl",encoded);
      setNotice(tr("Logo prepared. Save project settings to keep it permanently."));
    }catch(e){setNotice(e instanceof Error?e.message:tr("Logo could not be loaded"));}
    finally{URL.revokeObjectURL(objectUrl);}
  }
  async function saveProject() {
    if (!project) return;
    setBusy(true); setNotice("");
    try {
      const r = await fetch("/api/projects", { method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, spreadsheetId: project.spreadsheetId || null, sheetRange: project.sheetRange,
          companyName: project.companyName, logoUrl: project.logoUrl || null }) });
      const result = await r.json();
      if (!r.ok) throw Error(result.error);
      setNotice(tr("Project configuration saved."));
    } catch (e) { setNotice(e instanceof Error ? tr(e.message) : tr("Save failed")); } finally { setBusy(false); }
  }
  async function savePlan() {
    setBusy(true); setNotice("");
    try {
      const r = await fetch("/api/plans", {method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({ ...plan, id:plan.id || undefined, projectId:id })});
      const result = await r.json();
      if (!r.ok) throw Error(result.error);
      const saved = result.plan as Plan;
      setItems(old => old.map(p => p.id === id ? {
        ...p, paymentPlans: plan.id ? p.paymentPlans.map(x => x.id === saved.id ? saved : x) : [...p.paymentPlans, saved]
      } : p));
      setNotice(tr("Payment plan saved."));
      setPlan(blankPlan);
    } catch(e){setNotice(e instanceof Error?e.message:"Save failed")}finally{setBusy(false)}
  }
  async function deletePlan(planId: string) {
    if (!window.confirm(tr("Confirm deletion of this payment plan? This cannot be undone."))) return;
    setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/plans", {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId:id, id:planId })
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || tr("Could not delete plan"));
      setItems(old => old.map(p => p.id === id ? { ...p, paymentPlans:p.paymentPlans.filter(x => x.id !== planId) } : p));
      if (plan.id === planId) setPlan(blankPlan);
      setNotice(tr("Payment plan deleted."));
    } catch (error) { setNotice(error instanceof Error ? error.message : tr("Could not delete plan")); }
    finally { setBusy(false); }
  }
  async function readSvg(file: File) {
    try {
      const parsed = extractPaths(await file.text());
      setFloor(p => ({...p, viewBox:parsed.viewBox, shapes:parsed.shapes, name:p.name || file.name.replace(/\.svg$/i,"")}));
      setNotice(tr("SVG parsed into ") + parsed.shapes.length + tr(" selectable shapes. Check IDs and floor before saving. Nested SVG transforms are not supported."));
    } catch(e){setNotice(e instanceof Error?tr(e.message):tr("Unable to parse SVG"))}
  }
  async function saveFloor() {
    if (!floor.shapes.length) return setNotice(tr("Please import SVG geometry first."));
    setBusy(true);setNotice("");
    try {
      const r=await fetch("/api/floors",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...floor,id:floor.id||undefined,projectId:id,floor:floor.floor||null})});
      const result=await r.json();if(!r.ok)throw Error(result.error);
      setNotice(tr("Interactive floor map saved. Reload this page to see the new floor configuration."));setFloor(blankFloor);
    }catch(e){setNotice(e instanceof Error?tr(e.message):tr("SVG save failed"))}finally{setBusy(false)}
  }
  return <AdminFrame email={email} section={section} onSection={go} busy={busy} logout={logout} notificationUnread={notificationUnread}>
    <FloatingAssistant activeProject={id} projectNames={items} admin/>
    <div hidden={section!=="notifications"}><InventoryNotifications projects={items} embedded onUnreadChange={setNotificationUnread}/></div>
    {visited.includes("overview")&&<div hidden={section!=="overview"}><AdminOverview projects={items} onSection={go} onProject={openProject}/></div>}
    {visited.includes("analytics")&&<div hidden={section!=="analytics"}><UsageAnalytics expanded/></div>}
    {visited.includes("marketing")&&<div hidden={section!=="marketing"}><MarketingAdmin projects={items} expanded/></div>}
    <div hidden={section!=="access"}>
    <details className="panel" open style={{marginBottom:20}}>
      <summary style={{cursor:"pointer",fontWeight:700}}>{tr("Private access link for other devices")}</summary>
      <p className="muted" style={{marginTop:12}}>{tr("Share the private link to open the studio and floor plans on another device without Google sign-in. The link does not grant administrator rights.")}</p>
      <ShareLinkButton />
    </details>
    </div>
    {notice && <div className={"notice" + ((notice.toLowerCase().includes("saved") || notice.startsWith("تم")) ? " good" : "")} style={{marginBottom:20}}>{notice}</div>}
    {projectSection&&<div className="panel admin-project-selector" style={{marginBottom:20}}><div className="between"><div><div className="eyebrow">{tr("ACTIVE PROJECT")}</div><h2 style={{marginTop:10,marginBottom:0}}>{project?.name || tr("No project")}</h2></div>
      <select className="field" style={{maxWidth:300}} value={id} disabled={busy} aria-label={ar?"المشروع الحالي":"Active project"} onChange={e=>selectProject(e.target.value)}>
        {items.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div></div>}
    {project && <>
    <div hidden={section!=="projects"} className="admin-config-section">
      <section className="panel"><div className="eyebrow">{tr("READ-ONLY INVENTORY SOURCE")}</div><h2 style={{marginTop:12}}>{tr("Google Drive / Google Sheets connection")}</h2>
        <p className="muted">{tr("Cairo Plaza reads the Excel file directly from Google Drive, using Sheet1. Other projects read native Google Sheets. Each account only needs Viewer/Reader access; no file is edited.")}</p>
        <div className="stack" style={{gap:13}}>
          <label className="fieldlabel">{tr("Google Drive file ID")}<input className="field" value={project.spreadsheetId || ""} placeholder="1AbCdEf..." onChange={e=>changeProject("spreadsheetId",e.target.value)}/></label>
          <label className="fieldlabel">{tr("Tab / range")}<input className="field" value={project.sheetRange} onChange={e=>changeProject("sheetRange",e.target.value)}/></label>
          <label className="fieldlabel">{tr("Company name on offers")}<input className="field" value={project.companyName} onChange={e=>changeProject("companyName",e.target.value)}/></label>
          <label className="fieldlabel">{tr("Upload company logo (PNG or JPEG)")}
            <input className="field" type="file" accept="image/png,image/jpeg"
              onChange={e=>{const file=e.target.files?.[0];if(file)void readCompanyLogo(file);}}/>
          </label>
          {project.logoUrl?.startsWith("data:image/") && <div style={{display:"flex",gap:12,alignItems:"center"}}>
            <img src={project.logoUrl} alt={tr("Company logo preview")}
              style={{maxWidth:120,maxHeight:80,objectFit:"contain",border:"1px solid #e2e8f0",padding:6,borderRadius:8}}/>
            <span className="muted">{tr("Uploaded logo will be embedded directly into PDF offers.")}</span>
          </div>}
          <label className="fieldlabel">{tr("Or use a permanent HTTPS logo URL")}
            <input className="field" placeholder={tr("Image URL (not a temporary Facebook link)")}
              value={project.logoUrl?.startsWith("data:image/")?"":project.logoUrl||""}
              onChange={e=>changeProject("logoUrl",e.target.value)}/>
          </label>
          <p className="muted">{tr("Temporary Facebook photo URLs expire. Upload the original logo once and save settings to keep it available in every offer.")}</p>
          <button className="btn" onClick={saveProject} disabled={busy}>{tr("Save project settings")}</button>
        </div>
        <div className="notice" style={{marginTop:18}}>{tr("Cairo Plaza: Excel Sheet1 (column A code, G area, E floor, L status, M total price). The other projects use their verified live sheet layouts.")}</div>
      </section>
    </div>
    {visited.includes("floorplans")&&<div hidden={section!=="floorplans"} className="admin-config-section">
      {id === "cairo-plaza"
        ? <section className="panel">
            <div className="eyebrow">{tr("OFFICIAL ARCHITECTURAL REFERENCE")}</div>
            <h2 style={{marginTop:12}}>{tr("Cairo Plaza — Engineering DWG")}</h2>
            <p className="muted">{tr("The engineering DWG is the only accepted source. Previous PDF-based floor backgrounds and draft polygons have been retired from the live application. The DWG geometry must be converted and checked before publishing new interactive floor plans.")}</p>
            <div className="notice">{tr("Awaiting verified DWG layer and unit-boundary extraction. Inventory and quotation calculations remain available; no inaccurate map is shown.")}</div>
          </section>
        : <FloorPlanEditor key={id} projectId={id} floors={project.floorPlans} />}

    </div>}
    <div hidden={section!=="payment"} className="admin-config-section">
      <section className="panel"><div className="eyebrow">{tr("FINANCIAL CONFIGURATION")}</div><h2 style={{marginTop:12}}>{tr("Payment plan manager")}</h2>
        <p className="muted">{tr("Define reusable payment structures, then select multiple scenarios when issuing an offer.")}</p>
        {project.paymentPlans.map(p=><div className="unit" key={p.id}>
          <span><b>{p.name}</b><small>{p.downPaymentPct}% {tr("Down payment %")} · {p.months} {tr("Total term including down payment (months)")} · {tr(p.installmentIntervalMonths===3?"Quarterly installments":"Monthly payments")} · {tr("First payment is the down payment")}{p.deliveryMonths ? " · "+tr("Delivery after")+" "+p.deliveryMonths+" "+tr("months") : ""}</small></span>
          <div className="actionline">
            <button className="btn soft" type="button" disabled={busy}
              onClick={()=>setPlan({id:p.id,name:p.name,discountPct:p.discountPct||"0",secondDownPaymentPct:p.secondDownPaymentPct||"0",secondDownOffsetMonths:String(p.secondDownOffsetMonths||0),quarterlyEndAtTerm:p.quarterlyEndAtTerm||false,ordinaryInstallmentRebate:p.ordinaryInstallmentRebate||"0",downPaymentPct:p.downPaymentPct,months:String(p.months),maintenancePct:p.maintenancePct,startOffsetMonths:String(p.startOffsetMonths),installmentIntervalMonths:String(p.installmentIntervalMonths||1),deliveryMonths:p.deliveryMonths ? String(p.deliveryMonths) : "",deliveryCollectionEnabled:p.deliveryCollectionEnabled,deliveryCollectionPct:p.deliveryCollectionPct})}>
              {tr("Edit")}
            </button>
            <button className="btn danger" type="button" disabled={busy} onClick={()=>void deletePlan(p.id)}>{tr("Delete")}</button>
          </div>
        </div>)}
        <div className="separator"/>
        <div className="stack" style={{gap:13}}>
          <label className="fieldlabel">{tr("Plan name")}<input className="field" placeholder={tr("Plan name")} value={plan.name} onChange={e=>setPlan({...plan,name:e.target.value})}/></label>
          <div className="twofields">
            <label className="fieldlabel">{tr("Down payment %")}<input className="field" type="number" min="0" max="100" step="0.01" value={plan.downPaymentPct} onChange={e=>setPlan({...plan,downPaymentPct:e.target.value})}/></label>
            <label className="fieldlabel">{tr("Total term including down payment (months)")}<input className="field" type="number" min="1" max="360" value={plan.months} onChange={e=>setPlan({...plan,months:e.target.value})}/></label>
            <label className="fieldlabel">{tr("Maintenance %")}<input className="field" type="number" min="0" max="100" step="0.01" value={plan.maintenancePct} onChange={e=>setPlan({...plan,maintenancePct:e.target.value})}/></label>
            <label className="fieldlabel">{tr("Next payment after down payment (months)")}<input className="field" type="number" min="0" max="120" value={plan.startOffsetMonths} onChange={e=>setPlan({...plan,startOffsetMonths:e.target.value})}/></label>
          </div>
          <label className="fieldlabel">{tr("Installment frequency")}
            <select className="field" value={plan.installmentIntervalMonths}
              onChange={event=>{
                const cadence=event.target.value;
                const first=cadence==="3"
                  ? String(Math.max(3,Number(plan.startOffsetMonths)||3))
                  : "1";
                setPlan({...plan,installmentIntervalMonths:cadence,startOffsetMonths:first});
              }}>
              <option value="1">{tr("Monthly — every month")}</option>
              <option value="3">{tr("Quarterly — every 3 months")}</option>
            </select>
          </label>
          <p className="notice">{tr("The down payment is the first payment within the term. Later installments follow the selected frequency. The schedule and PDF use the same cadence.")}</p>
          <div className="twofields">
            <label className="fieldlabel">{tr("Plan discount %")}<input className="field" type="number" min="0" max="99" step="0.01" value={plan.discountPct}
              onChange={e=>setPlan({...plan,discountPct:e.target.value})}/></label>
            <label className="fieldlabel">{tr("Second down payment %")}<input className="field" type="number" min="0" max="100" step="0.01" value={plan.secondDownPaymentPct}
              onChange={e=>setPlan({...plan,secondDownPaymentPct:e.target.value})}/></label>
            <label className="fieldlabel">{tr("Second down payment after (months)")}<input className="field" type="number" min="0" max="360" step="1" value={plan.secondDownOffsetMonths}
              onChange={e=>setPlan({...plan,secondDownOffsetMonths:e.target.value})}/></label>
            <label className="fieldlabel">{tr("Adjustment per regular installment (EGP)")}<input className="field" type="number" min="0" step="0.01" value={plan.ordinaryInstallmentRebate}
              onChange={e=>setPlan({...plan,ordinaryInstallmentRebate:e.target.value})}/></label>
          </div>
          <label className="fieldlabel" style={{display:"flex",gap:8,alignItems:"center"}}>
            <input type="checkbox" checked={plan.quarterlyEndAtTerm}
              onChange={e=>setPlan({...plan,quarterlyEndAtTerm:e.target.checked})}/>
            {tr("Final quarterly installment at the end of the term")}
          </label>
          <label className="fieldlabel">{tr("Delivery after (months)")}
            <input className="field" type="number" min="1" max={Math.max(1,Number(plan.months)-1)} step="1"
              value={plan.deliveryMonths}
              onChange={e=>setPlan({...plan,deliveryMonths:e.target.value})}/>
          </label>
          <label className="fieldlabel" style={{display:"flex",alignItems:"center",gap:9}}>
            <input type="checkbox" checked={plan.deliveryCollectionEnabled}
              onChange={e=>setPlan({...plan,deliveryCollectionEnabled:e.target.checked})}/>
            {tr("Split installments before and after delivery")}
          </label>
          {plan.deliveryCollectionEnabled && <>
            <label className="fieldlabel">{tr("Target paid by delivery (% of unit price, includes down payment)")}
              <input className="field" type="number" min={plan.downPaymentPct} max="100" step="0.01"
                value={plan.deliveryCollectionPct}
                onChange={e=>setPlan({...plan,deliveryCollectionPct:e.target.value})}/>
            </label>
          </>}
          <p className="muted">{tr("The pre-delivery percentage is distributed across the installments before delivery, with no separate payment at delivery. The remainder is distributed after delivery.")}</p>
          <div className="actionline"><button className="btn" disabled={busy||!plan.name} onClick={savePlan}>{tr(plan.id?"Update payment plan":"Add payment plan")}</button><button className="btn soft" onClick={()=>setPlan(blankPlan)}>{tr("New plan")}</button></div>
        </div>
      </section>
    </div></>}
    <div hidden={section!=="access"} className="admin-config-section">
      <section className="panel"><div className="eyebrow">{tr("SECURITY RULES")}</div><h2 style={{marginTop:12}}>{tr("Authorized-only processing")}</h2>
        <div className="pitem"><span>Google OAuth</span><b>{tr("Read-only Sheets")}</b></div>
        <div className="pitem"><span>{tr("Administrative changes")}</span><b>{tr("Allowlisted admins")}</b></div>
        <div className="pitem"><span>{tr("Unit prices")}</span><b>{tr("Verified live")}</b></div>
        <div className="pitem"><span>{tr("Issued offers")}</span><b>{tr("Not saved")}</b></div>
        <p className="muted">{tr("Company branding is loaded from the project settings. Public Facebook CDN logos and configured trusted logo hosts can be embedded in PDFs.")}</p>
      </section>
    </div>
  </AdminFrame>;
}
