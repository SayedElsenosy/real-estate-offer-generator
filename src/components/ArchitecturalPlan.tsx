"use client";

import { useMemo, useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import type { useLiveInventory } from "@/hooks/useLiveInventory";
import { Sidebar } from "@/components/Sidebar";
import { CairoPlazaInteractiveMap } from "@/components/CairoPlazaInteractiveMap";
import { KawnInteractiveMap } from "@/components/KawnInteractiveMap";
import { NasaInteractiveMap } from "@/components/NasaInteractiveMap";
import { AqmarInteractiveMap } from "@/components/AqmarInteractiveMap";
import { VidaInteractiveMap } from "@/components/VidaInteractiveMap";
import { UnitSourceDetails } from "@/components/UnitSourceDetails";
import { dynamicUnitShapes,partitionKey } from "@/lib/dynamic-unit-geometry";
import { inventoryMapState } from "@/lib/inventory-map-state";
import { unitKey } from "@/lib/unit-code";

type Project={id:string;name:string};
type Unit={code:string;floor:string;status:string;area:string;price:string;type?:string};
type Shape={unitCode:string;d:string};
type Floor={id:string;name:string;floor:string|null;viewBox:string;shapes:Shape[];backgroundData?:string|null;reviewStatus:string};
type Result={units?:Unit[];floorPlans?:Floor[];error?:string};
const floorOptions:[string,string,string][]=[
  ["-1","Basement", "البدروم"],["0","Ground", "الأرضي"],["1","First", "الأول"],["2","Second", "الثاني"],
  ["3","Third", "الثالث"],["4","Fourth", "الرابع"],["5","Fifth", "الخامس"],["6","Sixth", "السادس"],["7","Seventh","السابع"]
];
function stateOf(status:string):string{
  const state=inventoryMapState(status);
  return state==="available"?"#32a56f":state==="reserved"?"#efb954":"#94a3b8";
}
export default function ArchitecturalPlan({email,projects,projectId,onProjectChange,inventory}:{email:string;projects:Project[];projectId:string;onProjectChange:(id:string)=>void;inventory:ReturnType<typeof useLiveInventory>}){
  const setProjectId=onProjectChange;
  const [floorNumber,setFloorNumber]=useState("0");
  const {language} = useLanguage();
  const t=(en:string,ar:string)=>language==="ar"?ar:en;
  const {units:liveUnits,floorPlans,loading,refreshing,error,refresh,lastReadAt} =
    inventory;
  const result:Result|null = loading||error ? null : {units:liveUnits,floorPlans};
  const [selected,setSelected]=useState("");
  const [zoom,setZoom]=useState(1);
  const current=projects.find(p=>p.id===projectId);
  const isCairo=projectId==="cairo-plaza";
  const isNasa=projectId==="nasa";
  const isVida=projectId==="vida";
  const isAqmar=projectId==="aqmar";
  const isKawn=projectId==="kawn";
  const approved=useMemo(()=> (result?.floorPlans||[]).filter(f=>
    f.reviewStatus==="APPROVED"&&Array.isArray(f.shapes)&&f.shapes.length>0
  ),[result]);
  const otherFloor=approved.find(f=>String(f.floor||"")===floorNumber)||approved[0];
  const floorRows=useMemo(()=> (result?.units||[]).filter(u=>String(u.floor).trim().toLowerCase()===String(otherFloor?.floor||"").trim().toLowerCase()),[result,otherFloor]);
  const units=useMemo(()=>{
    const m=new Map<string,Unit[]>();for(const unit of floorRows){const k=partitionKey(unit.code);m.set(k,[...(m.get(k)||[]),unit]);}return m;
  },[floorRows]);
  const displayedShapes=useMemo(()=>dynamicUnitShapes((otherFloor?.shapes||[]).map(s=>({...s,code:s.unitCode})),floorRows).map(s=>({...s,unitCode:s.code})),[otherFloor,floorRows]);
  const currentShape=displayedShapes.find(s=>partitionKey(s.unitCode)===partitionKey(selected));
  const currentMatches=currentShape?units.get(partitionKey(currentShape.unitCode))||[]:[];
  const currentStock=currentMatches.length===1?currentMatches[0]:undefined;
  const box=otherFloor?.viewBox.split(/\s+/).map(Number)||[0,0,1000,700];
  return <div className="shell">
    <Sidebar active="plans" projectId={projectId} email={email} shared={email==="Private link access"}/>
    <main className="main">
      <header className="header-line">
        <div>
          <div className="eyebrow">{t("ENGINEERING / ARCHITECTURAL PLANS","الهندسة / المخططات المعمارية")}</div>
          <h1>{current?.name} — {t("Interactive floor plans","المخططات التفاعلية")}</h1>
          <p className="muted">{t("View engineering floorplans with live unit availability. Select a unit to see its price, area and status.","المخطط الهندسي في الخلفية، وحدود الوحدات فوقه مع حالتها من المخزون المباشر. اضغط على أي وحدة لمشاهدة تفاصيلها.")}</p>
        </div>
        <button type="button" className="btn soft" disabled={loading||refreshing||!projectId}
          onClick={()=>void refresh()}>{loading||refreshing?t("Refreshing…","جاري التحديث..."):t("Refresh inventory","تحديث المخزون")}</button>
      </header>
      <section className="panel" style={{marginBottom:16}}>
        <div className="between" style={{gap:14,flexWrap:"wrap"}}>
          <label className="fieldlabel" style={{minWidth:240,flex:1}}>{t("Project","المشروع")}
            <select className="field" value={projectId}
              onChange={e=>{setProjectId(e.target.value);setSelected("");setFloorNumber("0");setZoom(1);}}>
              {projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          {!isVida&&!isAqmar&&<label className="fieldlabel" style={{minWidth:230,flex:1}}>{t("Floor","الدور")}
            <select className="field" value={floorNumber}
              onChange={e=>{setFloorNumber(e.target.value);setSelected("");setZoom(1);}}>
              {isCairo||isNasa||isKawn?floorOptions.filter(([value])=>isKawn?value!=="-1":isNasa?value!=="6"&&value!=="7":value!=="7").map(([value,en,ar])=><option value={value} key={value}>{t(en,ar)}</option>):
                (approved.length?approved:result?.floorPlans||[]).map(f=>
                  <option key={f.id} value={f.floor||""}>{f.name}</option>)}
            </select>
          </label>}
        </div>
        <p className="muted" style={{marginTop:12}}>
          {current?.name||"No project selected"} · {loading?t("Loading live inventory…","جاري تحميل المخزون…"):error?t("Inventory unavailable","المخزون غير متاح"):(result?.units?.length||0)+" "+t("inventory units","وحدة من المخزون")}
        </p>
        {error&&<div className="notice" role="alert">
          {t("Inventory could not be refreshed: ","تعذر قراءة المخزون: ")}{error}. {t("Status colors are disabled until the live source is available.","سيتم إيقاف تلوين الحالات لحين عودة المصدر المباشر.")}
        </div>}
      </section>
      {isCairo&&result&&!error&&
        <CairoPlazaInteractiveMap floor={floorNumber} inventory={result.units||[]}
          selected={selected} onSelect={setSelected}/>}
      {isNasa&&result&&!error&&
        <NasaInteractiveMap floor={floorNumber} inventory={result.units||[]}
          selected={selected} onSelect={setSelected}/>}
      {isVida&&result&&!error&&<VidaInteractiveMap units={result.units||[]}/>}
      {isAqmar&&result&&!error&&<AqmarInteractiveMap units={result.units||[]}/>}
      {isKawn&&result&&!error&&<KawnInteractiveMap floor={floorNumber} inventory={result.units||[]} selected={selected} onSelect={setSelected}/>}
      {(isCairo||isNasa||isVida||isKawn||isAqmar)&&!result&&!error&&<section className="panel">{t("Loading inventory and floor plans…","جاري تحميل المخزون والمخططات…")}</section>}
      {!isCairo&&!isNasa&&!isVida&&!isKawn&&!isAqmar&&otherFloor&&result&&!error&&<section className="panel">
        <div className="between" style={{flexWrap:"wrap",gap:10}}>
          <h2>{t("Floor plan","مخطط")} {otherFloor.name}</h2>
          <div className="actionline">
            <button className="btn soft" onClick={()=>setZoom(v=>Math.max(1,v/1.25))}>−</button>
            <span>{Math.round(zoom*100)}%</span>
            <button className="btn soft" onClick={()=>setZoom(v=>Math.min(4,v*1.25))}>+</button>
          </div>
        </div>
        <div style={{overflow:"auto",maxHeight:"74vh",background:"#fff",borderRadius:12}}>
          <svg viewBox={otherFloor.viewBox}
            style={{display:"block",width:zoom*100+"%",minWidth:650}}>
            {otherFloor.backgroundData&&<image href={otherFloor.backgroundData}
              x={box[0]} y={box[1]} width={box[2]} height={box[3]} preserveAspectRatio="none"/>}
            {displayedShapes.map(s=>{
              const matches=units.get(partitionKey(s.unitCode))||[];
              const unit=matches.length===1?matches[0]:null;
              const color=unit?stateOf(unit.status):"#e35d70";
              return <path key={s.unitCode} d={s.d} fill={color} fillOpacity={selected===s.unitCode?0.8:0.42}
                stroke={selected===s.unitCode?"#c5923a":"#203852"} strokeWidth={2}
                strokeDasharray={s.dynamicPartition?"5 3":undefined} role="button" tabIndex={0} style={{cursor:"pointer"}}
                onClick={()=>setSelected(s.unitCode)}
                onKeyDown={e=>{if(e.key==="Enter"){setSelected(s.unitCode);}}}>
                <title>{s.unitCode}{s.dynamicPartition?" · "+t("Approximate sales split","تقسيم بيعي تقريبي"):""}</title>
              </path>;
            })}
          </svg>
        </div>
        {currentShape&&<div className="notice" style={{marginTop:10}}>
          <b>{currentShape.unitCode}</b>{currentShape.dynamicPartition?" · "+t("Approximate sales split, not engineering-approved","تقسيم بيعي تقريبي غير معتمد هندسيًا"):""} · {currentStock?.status||t("Not in inventory","غير موجودة بالمخزون")}
          {" · "}{t("Unit Type","نوع الوحدة")}: {currentStock?.type?.trim()||"—"}
          {" · "}{currentStock?.area||"—"} {t("sqm","م²")} · {currentStock?.price||"—"} EGP
        </div>}
        {currentStock && <UnitSourceDetails projectId={projectId} code={currentStock.code} floor={currentStock.floor}/>}
      </section>}
      {!isCairo&&!isNasa&&!isVida&&!isKawn&&!isAqmar&&!loading&&!error&&!otherFloor&&<section className="panel">
        <h2>{t("No approved unit outlines for this project yet","لا توجد حدود وحدات معتمدة لهذا المشروع حتى الآن")}</h2>
        <p>{t("An administrator can upload its engineering floorplan in settings.","يمكن إضافة المخطط الأصلي من إعدادات النظام.")}</p>
      </section>}
    </main>
  </div>;
}
