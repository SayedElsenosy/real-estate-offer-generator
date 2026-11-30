"use client";

import { memo, useMemo, useState } from "react";
import { unitKey } from "@/lib/unit-code";
import { dynamicUnitShapes } from "@/lib/dynamic-unit-geometry";
import { cairoCodeKey,cairoFloorMatches,matchCairoGeometry } from "@/lib/cairo-geometry-match";
import { useLanguage } from "@/components/LanguageProvider";
import { UnitSourceDetails } from "@/components/UnitSourceDetails";
import basement from "@/data/cairo-svg-floor--1.json";
import ground from "@/data/cairo-svg-floor-0.json";
import first from "@/data/cairo-svg-floor-1.json";
import second from "@/data/cairo-svg-floor-2.json";
import third from "@/data/cairo-svg-floor-3.json";
import fourth from "@/data/cairo-svg-floor-4.json";
import fifth from "@/data/cairo-svg-floor-5.json";
import sixth from "@/data/cairo-svg-floor-6.json";

type Shape = {code:string;d?:string;x?:number;y?:number;status:"EXTRACTED"|"REVIEW"|"UNRESOLVED";printed?:number|null;area?:number|null;ratio?:number|null;reason?:string};
type FloorData = {floor:string;name:string;units:Shape[]};
type LiveUnit = {code:string;floor:string;status:string;area:string;price:string;project?:string;type?:string};
const data:Record<string,FloorData> = {
  "-1":basement,"0":ground,"1":first,"2":second,"3":third,
  "4":fourth,"5":fifth,"6":sixth
} as unknown as Record<string,FloorData>;
const colors = {
  available:{fill:"#32a56f",en:"Available",ar:"متاحة"},
  reserved:{fill:"#efb954",en:"Reserved",ar:"محجوزة"},
  closed:{fill:"#94a3b8",en:"Unavailable",ar:"غير متاحة"},
  soldout:{fill:"#e35d70",en:"Not in live inventory",ar:"غير موجودة في المخزون"}
} as const;
type SaleStatus=keyof typeof colors;
function stateOf(value:string):SaleStatus{
  const text=value.normalize("NFKC").trim().toLowerCase().replace(/[\s_\-]+/g,"");
  if(["available","avail","forsale","متاح","متاحة","متوفر","متوفرة"].includes(text))return "available";
  if(["reserved","booked","booking","محجوز","محجوزة"].includes(text))return "reserved";
  return "closed";
}
function amount(value?:string){const n=Number(String(value||"").replace(/[,\s]/g,""));return Number.isFinite(n)&&n>0?n.toLocaleString("en-EG")+" EGP":"—";}
export const CairoPlazaInteractiveMap = memo(function CairoPlazaInteractiveMap({floor,inventory,selected,onSelect}:{
  floor:string;inventory:LiveUnit[];selected:string;onSelect:(code:string)=>void;
}){
  const {language}=useLanguage();
  const t=(en:string,ar:string)=>language==="ar"?ar:en;
  const [zoom,setZoom]=useState(1);
  const [search,setSearch]=useState("");
  const [filter,setFilter]=useState<SaleStatus|"all">("all");
  const model=data[floor]||data["0"];
  const floorName=t(model.name,({"Basement":"البدروم","Ground":"الأرضي","First":"الأول","Second":"الثاني","Third":"الثالث","Fourth":"الرابع","Fifth":"الخامس","Sixth":"السادس"} as Record<string,string>)[model.name]||model.name);
  const {units,unmatched}=useMemo(()=>{
    const rows=inventory.filter(u=>cairoFloorMatches(u.code,u.floor,floor));
    const shapes=dynamicUnitShapes(model.units,rows,cairoCodeKey);
    const {assignments,unmatched}=matchCairoGeometry(shapes,rows,floor);
    const units=shapes.map(shape=>{
      const live=assignments.get(shape);
      const sale:SaleStatus=live?stateOf(live.status):"soldout";
      return {shape,live,sale};
    });
    return {units,unmatched};
  },[inventory,model,floor]);
  const chosen=units.find(x=>unitKey(x.shape.code)===unitKey(selected));
  const query=unitKey(search);
  const matchesSearch=(item:typeof units[number])=>!query||unitKey(item.shape.code).includes(query)||unitKey(item.live?.code||"").includes(query);
  const filtered=units.filter(item=>matchesSearch(item)&&(filter==="all"||item.sale===filter));
  const counts=units.reduce((acc,item)=>(acc[item.sale]++,acc),{available:0,reserved:0,closed:0,soldout:0} as Record<SaleStatus,number>);
  const selectedStroke="#d09d43";
  return <section className="panel" style={{marginBottom:20}}>
    <div style={{display:"flex",gap:16,justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",marginBottom:14}}>
      <div>
        <div className="eyebrow">{t("CAIRO PLAZA / ENGINEERING FLOORPLAN","كايرو بلازا / المخطط الهندسي")}</div>
        <h2 style={{margin:"8px 0"}}>{t("Architectural plan","المخطط المعماري")} — {floorName}</h2>
        <p className="muted" style={{margin:0}}>{t("Click a unit outline for its live details. All units are shown as selectable shapes, with no marker dots.","اضغط على حدود أي وحدة لعرض تفاصيلها من المخزون الحي. جميع الوحدات معروضة كمضلعات، بدون نقاط منفصلة.")}</p>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:8}}>
        <button type="button" className="btn soft" onClick={()=>setZoom(v=>Math.max(1,Math.round((v-0.25)*100)/100))} aria-label={t("Zoom out","تصغير المخطط")}>−</button>
        <strong style={{minWidth:50,textAlign:"center"}}>{Math.round(zoom*100)}%</strong>
        <button type="button" className="btn soft" onClick={()=>setZoom(v=>Math.min(3,Math.round((v+0.25)*100)/100))} aria-label={t("Zoom in","تكبير المخطط")}>+</button>
        <button type="button" className="btn soft" onClick={()=>setZoom(1)}>{t("Reset zoom","إعادة الضبط")}</button>
      </div>
    </div>
    <div style={{display:"flex",gap:9,alignItems:"center",flexWrap:"wrap",marginBottom:14}}>
      <input className="field" style={{width:260,maxWidth:"100%"}} placeholder={t("Search unit code","ابحث بكود الوحدة")} value={search} onChange={e=>setSearch(e.target.value)}/>
      <button type="button" onClick={()=>setFilter("all")} style={{padding:"7px 12px",borderRadius:99,border:"1px solid #d4dce6",background:filter==="all"?"#e1ebf5":"white",cursor:"pointer"}}>{t("All units","كل الوحدات")} ({units.length})</button>
      {(Object.keys(colors) as SaleStatus[]).map(status=>
        <button type="button" key={status} onClick={()=>setFilter(filter===status?"all":status)}
          style={{display:"inline-flex",alignItems:"center",gap:6,padding:"7px 10px",borderRadius:99,border:filter===status?"2px solid #1b2e49":"1px solid #d4dce6",background:"#fff",cursor:"pointer"}}>
          <span style={{width:10,height:10,borderRadius:"50%",background:colors[status].fill}}/>
          {t(colors[status].en,colors[status].ar)} ({counts[status]})
        </button>)}
    </div>
    <div style={{border:"1px solid #dbe3eb",borderRadius:14,background:"white",overflow:"auto",maxHeight:"75vh",position:"relative"}}>
      <svg viewBox="0 0 214 155" role="img" aria-label={t("Cairo Plaza floor plan ","مخطط كايرو بلازا ") + floorName}
        style={{display:"block",width:(zoom*100)+"%",minWidth:680,height:"auto",touchAction:"pan-x pan-y"}}>
        <image href={"/cairo-cad/floor-"+floor+".svg"} x={0} y={0} width={214} height={155} preserveAspectRatio="none"/>
        {units.map(item=>{
          const {shape,sale,live}=item;
          const isSelected=chosen?.shape.code===shape.code||Boolean(live&&chosen?.live===live);
          const visible=matchesSearch(item)&&(filter==="all"||sale===filter);
          if(!shape.d)return null; // Validation ensures all source units have polygons.
          return <path key={shape.code} d={shape.d} role="button" tabIndex={0}
            fill={isSelected?selectedStroke:colors[sale].fill}
            fillOpacity={isSelected?0.78:visible?0.38:0.08}
            stroke={isSelected?"#aa6c17":shape.status==="REVIEW"?"#785b2b":"#12263e"}
            strokeWidth={isSelected?0.8:shape.status==="REVIEW"?0.33:0.20}
            strokeLinejoin="round" strokeDasharray={shape.dynamicPartition?"0.8 0.5":undefined} style={{cursor:"pointer",outline:"none"}}
            onClick={()=>onSelect(shape.code)}
            onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onSelect(shape.code);}}}>
              <title>{live?.code||shape.code}{shape.dynamicPartition?" · "+t("Approximate sales split","تقسيم بيعي تقريبي"):""} — {t(colors[sale].en,colors[sale].ar)}{shape.status==="REVIEW"?t(" (engineering review pending)"," (حدود قيد الاعتماد الهندسي)"):""}</title>
          </path>;
        })}
      </svg>
    </div>
    <div style={{fontSize:12,color:"#64748b",marginTop:9}}>
      {t("The CAD engineering drawing is used as a reference. Unit outlines remain subject to final visual verification. Areas, prices and availability come from the live inventory, not polygon measurements.","الخريطة أصلها مخطط CAD الهندسي. الحدود المستخرجة مرجعية حتى المراجعة البصرية النهائية؛ مساحات البيع والأسعار وحالات التوفر تأتي من جدول المخزون، وليس من مساحة المضلع.")}
    </div>
    {unmatched.length>0&&<div className="notice" style={{marginTop:14}}><strong>{t("Live units awaiting verified geometry","وحدات موجودة في الشيت تحتاج مراجعة الربط الهندسي")} ({unmatched.length})</strong><div style={{display:"flex",flexWrap:"wrap",gap:8,marginTop:8}}>{unmatched.map((u,i)=><span key={u.code+"-"+i} dir="ltr" className="pill">{u.code}</span>)}</div><p>{t("These units remain available in the studio; no inaccurate outlines are drawn.","الوحدات موجودة في الاستوديو؛ لا يتم رسم حدود غير مؤكدة.")}</p><a className="btn soft" href="/studio?projectId=cairo-plaza">{t("Open Offer Studio","فتح استوديو العروض")}</a></div>}
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))",gap:12,marginTop:16}}>
      <div style={{background:"#f1f5f9",borderRadius:14,padding:16}}>
        <strong>{t("Units","الوحدات")}: {model.units.length}</strong>
        <p style={{margin:"8px 0 0",color:"#64748b"}}>{t("Clickable SVG outlines","حدود SVG قابلة للضغط")}: {model.units.filter(s=>!!s.d).length} • {t("Marker dots: 0","بدون علامات: 0")}</p>
        {search&&<p style={{fontSize:13,marginTop:8}}>{t("Search results","نتائج البحث")}: {filtered.length}</p>}
        {query&&filtered.length>0&&<div style={{display:"flex",gap:5,flexWrap:"wrap",marginTop:10}}>
          {filtered.slice(0,12).map(({shape})=><button type="button" key={shape.code}
            style={{border:"1px solid #cbd5e1",background:"white",borderRadius:6,padding:"5px 7px",cursor:"pointer",fontSize:11}}
            onClick={()=>onSelect(shape.code)}>{shape.code}</button>)}
        </div>}
      </div>
      <div style={{border:"1px solid #dbe3eb",borderRadius:14,padding:16,background:"#fff"}}>
        {chosen?<div>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10}}>
            <div className="eyebrow">{t("Selected unit details","تفاصيل الوحدة المختارة")}</div>
            <button type="button" className="btn soft" onClick={()=>onSelect("")}>{t("Close","إغلاق")} ×</button>
          </div>
          <h2 dir="ltr" style={{margin:"10px 0",textAlign:"right"}}>{chosen.live?.code||chosen.shape.code}</h2>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
            <div><small className="muted">{t("Floor","الدور")}</small><div>{model.name}</div></div>
            <div><small className="muted">{t("Status","الحالة")}</small><div style={{fontWeight:600,color:colors[chosen.sale].fill}}>{t(colors[chosen.sale].en,colors[chosen.sale].ar)}</div></div>
            <div><small className="muted">{t("Unit Type","نوع الوحدة")}</small><div>{chosen.live?.type?.trim()||"—"}</div></div>
            <div><small className="muted">{t("Area from inventory","المساحة من الشيت")}</small><div>{chosen.live?.area?chosen.live.area+" sqm":"—"}</div></div>
            <div><small className="muted">{t("Current price","السعر الحالي")}</small><div dir="ltr" style={{textAlign:"right",fontWeight:700}}>{amount(chosen.live?.price)}</div></div>
          </div>
          <UnitSourceDetails projectId="cairo-plaza" code={chosen.live?.code||""} floor={chosen.live?.floor}/>
          <p style={{margin:"12px 0 0",fontSize:12,color:"#64748b"}}>
            {chosen.shape.dynamicPartition?t("Automatic sales split: approximate, not an approved engineering boundary.","تقسيم بيعي تلقائي تقريبي وليس حدًا هندسيًا معتمدًا."):chosen.shape.status==="UNRESOLVED"?t("This unit outline needs engineering review.","حدود هذه الوحدة تحتاج استكمال المراجعة الهندسية."):
             chosen.shape.status==="REVIEW"?t("Selectable outline; wall divisions or measured area still need engineering approval.","المضلع ظاهر للتفاعل؛ مساحته أو فاصل الجدران يحتاج اعتمادًا هندسيًا نهائيًا."):t("Outline extracted from engineering SVG.","حدود الوحدة مستخرجة من ملف SVG الهندسي.")}
          </p>
        </div>:<div style={{color:"#64748b"}}><h3>{t("Unit details","تفاصيل الوحدة")}</h3>{t("Click a unit to view its code, price, area and live status.","اضغط على أي وحدة في المخطط لعرض كودها وسعرها ومساحتها وحالتها الحالية.")}</div>}
      </div>
    </div>
  </section>;
});
