"use client";
import {useMemo,useState} from "react";
import Link from "next/link";
import {useLanguage} from "@/components/LanguageProvider";
import {UnitSourceDetails} from "@/components/UnitSourceDetails";
import {aqmarUnitReference} from "@/lib/aqmar-unit-reference";
import {inventoryMapState} from "@/lib/inventory-map-state";
import {AQMAR_SITE_WIDTH,AQMAR_SITE_HEIGHT,aqmarSiteBuildings,aqmarBuildingType,aqmarFloorReference,parseAqmarCode,type AqmarBuildingId} from "@/lib/aqmar-site-map";
type Unit={code:string;floor:string;status:string;area:string;price:string;type?:string};
const natural=(a:string,b:string)=>a.localeCompare(b,undefined,{numeric:true});
const key=(u:Unit)=>JSON.stringify([u.code,u.floor]);
const artwork=(key:string)=>"/api/aqmar/artwork?"+new URLSearchParams({key});
function OriginalArtwork({asset,alt}:{asset:string;alt:string}){
 const [failed,setFailed]=useState(false);
 return failed?<div className="notice">{alt} — <button className="btn soft" onClick={()=>setFailed(false)}>Retry / إعادة المحاولة</button></div>:<img src={artwork(asset)} onError={()=>setFailed(true)} alt={alt} style={{width:"100%",display:"block",borderRadius:10}}/>;
}
export function AqmarInteractiveMap({units}:{units:Unit[]}){
 const {language}=useLanguage(),t=(en:string,ar:string)=>language==="ar"?ar:en;
 const [building,setBuilding]=useState<AqmarBuildingId>(1),[floor,setFloor]=useState(""),[wing,setWing]=useState(""),[selectedKey,setSelectedKey]=useState("");
 const [mapFailed,setMapFailed]=useState(false);
 const parsed=useMemo(()=>units.map(unit=>({unit,parts:parseAqmarCode(unit.code)})),[units]);
 const byBuilding=useMemo(()=>{const m=new Map<AqmarBuildingId,Unit[]>();for(const p of parsed)if(p.parts){const id=p.parts.building;m.set(id,[...(m.get(id)||[]),p.unit]);}return m;},[parsed]);
 const available=(u:Unit)=>inventoryMapState(u.status)==="available";
 const reserved=(u:Unit)=>inventoryMapState(u.status)==="reserved";
 const buildingRows=parsed.filter(x=>x.parts?.building===building);
 const wings=[...new Set(buildingRows.map(x=>x.parts!.wing).filter(Boolean))].sort(natural);
 const wingRows=buildingRows.filter(x=>!wing||x.parts!.wing===wing);
 const floors=[...new Set(wingRows.map(x=>x.unit.floor))].sort(natural);
 const shown=wingRows.filter(x=>!floor||x.unit.floor===floor).sort((a,b)=>natural(a.unit.code,b.unit.code));
 const matched=shown.filter(x=>key(x.unit)===selectedKey);
 const selected=matched.length===1?matched[0]:null;
 const selectedType=aqmarBuildingType(building);
 const unitRef=selected?aqmarUnitReference(selected.unit):null;
 const ref=selected&&selected.parts?aqmarFloorReference(building,selected.parts.floor):null;
 const selectBuilding=(id:AqmarBuildingId)=>{setBuilding(id);setWing("");setFloor("");setSelectedKey("");};
 const money=(s:string)=>Number.isFinite(Number(s))?Number(s).toLocaleString(language==="ar"?"ar-EG":"en-EG",{maximumFractionDigits:2})+" EGP":s;
 return <div className="stack">
 <section className="panel">
 <div className="eyebrow">AQMAR / ORIGINAL MASTERPLAN</div>
 <h2>{t("Choose a building on the original masterplan","اختار المبنى من الماستر بلان الأصلي")}</h2>
 <p className="muted">{t("Colors reflect the current sheet; a gray building has no available or reserved rows, not a verified complete unit census.","الألوان حسب الشيت الحالي؛ المبنى الرمادي ليس له وحدات متاحة أو محجوزة في الشيت، وليس حصرًا هندسيًا لكل الوحدات.")}</p>
 <div style={{display:"flex",gap:14,flexWrap:"wrap",margin:"12px 0"}}>
 {[[ "#32a56f",t("Has available units","به وحدات متاحة")],["#efb954",t("Reserved only","محجوز فقط")],["#94a3b8",t("No active inventory","لا يوجد مخزون نشط")]].map(([color,label])=><span key={label} style={{display:"inline-flex",alignItems:"center",gap:5}}><i style={{width:10,height:10,borderRadius:10,background:color}}/>{label}</span>)}
 </div>
 <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,320px),1fr))",gap:16,alignItems:"start"}}>
 <div>
 {mapFailed?<div className="notice">{t("Original masterplan unavailable. Select a building below.","الماستر بلان غير متاح حاليًا. اختار المبنى من القائمة.")}<button className="btn soft" onClick={()=>setMapFailed(false)}>{t("Retry","إعادة المحاولة")}</button></div>:<svg viewBox={`0 0 ${AQMAR_SITE_WIDTH} ${AQMAR_SITE_HEIGHT}`} role="group" aria-label={t("AQMAR numbered masterplan","ماستر بلان أقمار المرقم")} style={{width:"100%",display:"block",background:"#fff",borderRadius:12}}>
 <image href={artwork("site")} x={0} y={0} width={AQMAR_SITE_WIDTH} height={AQMAR_SITE_HEIGHT} onError={()=>setMapFailed(true)}/>
 {aqmarSiteBuildings.map(s=>{const rows=byBuilding.get(s.id)||[],count=rows.filter(available).length,color=count?"#32a56f":rows.some(reserved)?"#efb954":"#94a3b8",active=s.id===building;return <g key={s.id}>
 <ellipse role="button" tabIndex={0} aria-label={t("Building ","مبنى ")+s.id+" · "+count} aria-pressed={active} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} fill={color} fillOpacity={active?.32:.18} stroke={active?"#b56d14":color} strokeWidth={active?5:2} style={{cursor:"pointer"}} onClick={()=>selectBuilding(s.id)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();selectBuilding(s.id);}}}><title>{t("Building ","مبنى ")}{s.id} · {count} {t("available","متاحة")}</title></ellipse>
 </g>;})}</svg>}
 <p className="muted">{t("Interactive hit areas are approximate sales references, not engineering boundaries.","مناطق النقر تقريبية للبيع وليست حدودًا هندسية معتمدة.")}</p>
 </div>
 <div>
 <label className="fieldlabel">{t("Building","المبنى")}<select className="field" value={String(building)} onChange={e=>selectBuilding(e.target.value==="H"?"H":Number(e.target.value))}>{aqmarSiteBuildings.map(s=><option key={s.id} value={s.id}>{s.id} — {(byBuilding.get(s.id)||[]).filter(available).length} {t("available","متاحة")}</option>)}</select></label>
 <p className="muted">{selectedType!==null?t("Architectural type ","النوع المعماري ")+selectedType:t("Architectural type not yet verified","النوع المعماري قيد المطابقة")} · {buildingRows.length} {t("live rows","وحدة من الشيت")}</p>
 {wings.length>0&&<label className="fieldlabel">{t("Wing","الجناح")}<select className="field" value={wing} onChange={e=>{setWing(e.target.value);setFloor("");setSelectedKey("");}}><option value="">{t("All wings","كل الأجنحة")}</option>{wings.map(w=><option key={w}>{w}</option>)}</select></label>}
 <label className="fieldlabel">{t("Floor","الدور")}<select className="field" value={floor} onChange={e=>{setFloor(e.target.value);setSelectedKey("");}}><option value="">{t("All floors","كل الأدوار")}</option>{floors.map(f=><option key={f}>{f}</option>)}</select></label>
 <h3>{t("Live units","الوحدات المباشرة")} ({shown.length})</h3>
 <div style={{maxHeight:360,overflowY:"auto",display:"grid",gap:7}}>{shown.map(({unit:u},i)=><button type="button" key={key(u)+":"+i} className={"unit"+(selectedKey===key(u)?" active":"")} aria-pressed={selectedKey===key(u)} onClick={()=>setSelectedKey(key(u))} style={{textAlign:"start"}}><span><b>{u.code}</b><small>{u.floor} · {u.type||"—"} · {u.area} m²</small></span><span><small>{available(u)?t("Available","متاحة"):reserved(u)?t("Reserved","محجوزة"):u.status}</small><small>{money(u.price)}</small></span></button>)}
 {!shown.length&&<p className="muted">{t("No units in the current sheet for this selection.","لا توجد وحدات في الشيت الحالي لهذا الاختيار.")}</p>}</div>
 {selectedKey&&matched.length>1&&<p className="notice">{t("Duplicate live code; cannot safely select it.","كود مكرر في الشيت؛ لا يمكن اختياره بأمان.")}</p>}
 </div>
 </div>
 </section>
 {selected&&<section className="panel">
 <h2>{selected.unit.code} · {selected.unit.floor}</h2>
 <p>{selected.unit.type} · {selected.unit.area} m² · {money(selected.unit.price)} · {selected.unit.status}</p>
 {unitRef&&<><h3>{t("Original unit-type drawing","رسمة نموذج الوحدة الأصلية")}</h3><OriginalArtwork key={unitRef.asset} asset={unitRef.asset} alt={t("Original brochure unit plan","مخطط نموذج الوحدة من البروشور")}/><p className="muted">{t("Identical or mirrored units may share this original plan.","قد تشترك وحدات متطابقة أو معكوسة في نفس الرسمة الأصلية.")}</p></>}
 {ref?<><h3>{t("Original floor reference","مرجع الدور الأصلي")}</h3><OriginalArtwork key={ref} asset={"floor-"+ref} alt={t("Original brochure floor layout","توزيع الدور من البروشور الأصلي")}/><p className="muted">{t("This shows the architectural floor type, not a verified outline of the selected unit.","هذه رسمة النوع المعماري للدور، وليست تحديدًا معتمدًا لحدود الوحدة المختارة.")}</p></>:<div className="notice">{t("No verified original floor reference for this code yet.","لم تتم مطابقة رسمة أصلية مؤكدة لهذا الكود بعد.")}</div>}
 {available(selected.unit)&&<Link className="btn gold" href={"/studio?"+new URLSearchParams({projectId:"aqmar",unitCode:selected.unit.code,unitFloor:selected.unit.floor})}>{t("Create offer","إصدار أوفر")}</Link>}
 <UnitSourceDetails projectId="aqmar" code={selected.unit.code} floor={selected.unit.floor}/>
 </section>}
 </div>;
}
