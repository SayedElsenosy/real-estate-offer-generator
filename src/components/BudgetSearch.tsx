"use client";
import {useState,useRef,useEffect} from "react";
import {Sidebar} from "@/components/Sidebar";
import {useLanguage} from "@/components/LanguageProvider";
import {blankCriteria,budgetCriteria,aiIntent,type BudgetCriteria} from "@/lib/budget-criteria";
import {searchProject,sortMatches,type BudgetProject,type BudgetMatch,type BudgetUnit} from "@/lib/budget-search";
type Result={rows:BudgetMatch[];failed:string[];invalid:number;searched:number;criteria:BudgetCriteria;at:number};
export function BudgetSearch({projects,email,activeProject=""}:{projects:BudgetProject[];email:string;activeProject?:string}){
 const {language}=useLanguage(),t=(en:string,ar:string)=>language==="ar"?ar:en;
 const [criteria,setCriteria]=useState<BudgetCriteria>({...blankCriteria,projectIds:activeProject?[activeProject]:[]});
 const [text,setText]=useState(""),[clarification,setClarification]=useState(""),[review,setReview]=useState(false),[aiBusy,setAiBusy]=useState(false),[busy,setBusy]=useState(false),[result,setResult]=useState<Result|null>(null),[error,setError]=useState(""),[page,setPage]=useState(1),[progress,setProgress]=useState("");
 const abort=useRef<AbortController|null>(null),aiAbort=useRef<AbortController|null>(null);
 useEffect(()=>()=>{abort.current?.abort();aiAbort.current?.abort();},[]);
 const nf=new Intl.NumberFormat(language==="ar"?"ar-EG":"en-EG",{maximumFractionDigits:2});
 const money=(v:number|string)=>nf.format(Number(v))+t(" EGP"," جنيه");
 function update<K extends keyof BudgetCriteria>(key:K,value:BudgetCriteria[K]){setCriteria(c=>({...c,[key]:value}));setResult(null);setPage(1);}
 const options=[["all",t("All activities","كل الأنشطة")],["commercial",t("Commercial","تجاري")],["office",t("Office","إداري")],["clinic",t("Clinic / medical","طبي")],["residential",t("Residential","سكني")]] as const;
 const fields=[["maxDown",t("Maximum down payment (EGP)","أقصى مقدم (جنيه)")],["maxPayment",t("Maximum payment / period (EGP)","أقصى قسط للفترة (جنيه)")],["maxPrice",t("Maximum discounted sale price (EGP)","أقصى سعر بيع بعد الخصم (جنيه)")],["minArea",t("Minimum area (m²)","أقل مساحة (م²)")],["maxArea",t("Maximum area (m²)","أكبر مساحة (م²)")],["minYears",t("Minimum term (years)","أقل مدة سداد (سنوات)")]] as const;
 async function interpret(){
 if(!text.trim()||aiBusy||busy)return;
 const ac=new AbortController();aiAbort.current=ac;setAiBusy(true);setError("");setReview(false);setClarification("");setResult(null);
 try{const r=await fetch("/api/sales-assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text}),signal:ac.signal});const b=await r.json();if(!r.ok)throw Error(b.error||"AI unavailable");const p=aiIntent.parse(b);if(ac.signal.aborted)return;setCriteria(p.criteria);setClarification(p.clarification);setReview(true);}
 catch(e){if(!ac.signal.aborted)setError(e instanceof Error?e.message:"AI unavailable");}finally{if(!ac.signal.aborted)setAiBusy(false);}
 }
 async function search(){
 const parsed=budgetCriteria.safeParse(criteria);if(!parsed.success){setError(t("Check budget and area values, and choose a frequency if you set a payment cap.","راجع قيم الميزانية والمساحة، وحدد دورية القسط لو حددت حد أقصى."));return;}
 const c=parsed.data;
 if(c.maxDown===null&&c.maxPayment===null&&c.maxPrice===null&&c.minArea===null&&c.maxArea===null&&c.minYears===null&&c.category==="all"&&!c.floor&&!c.projectIds.length){setError(t("Choose at least one search condition.","حدد شرط بحث واحد على الأقل."));return;}
 const ac=new AbortController();abort.current?.abort();abort.current=ac;setBusy(true);setError("");setResult(null);setPage(1);setReview(false);setClarification("");
 try{
 // Refresh plan definitions as well as inventory for every search. No customer data is stored.
 const boot=await fetch("/api/studio/bootstrap",{cache:"no-store",signal:ac.signal});if(!boot.ok)throw Error("Could not refresh payment plans");
 const fresh=(await boot.json()).projects as BudgetProject[];
 const selected=fresh.filter(p=>!c.projectIds.length||c.projectIds.includes(p.id));
 if(!selected.length)throw Error("No selected project");
 const date=new Date(),rows:BudgetMatch[]=[],failed:string[]=[];let invalid=0,searched=0;
 // Sequential calls avoid exhausting the shared Google/Worker request quota.
 for(const p of selected){
 if(ac.signal.aborted)return;setProgress(p.name);
 try{
 const r=await fetch("/api/inventory?projectId="+encodeURIComponent(p.id),{cache:"no-store",signal:ac.signal});
 if(!r.ok)throw Error("Inventory unavailable");
 const data=await r.json() as {units:BudgetUnit[];lastReadAt:number};
 if(!Array.isArray(data.units)||!Number.isFinite(data.lastReadAt))throw Error("Invalid inventory");
 const out=searchProject(p,data.units,c,date,data.lastReadAt);rows.push(...out.results);invalid+=out.invalid;searched++;
 }catch{if(ac.signal.aborted)return;failed.push(p.name);}
 }
 if(!ac.signal.aborted)setResult({rows:sortMatches(rows,c.sort),failed,invalid,searched,criteria:c,at:Date.now()});
 }catch(e){if(!ac.signal.aborted)setError(e instanceof Error?e.message:"Search failed");}finally{if(!ac.signal.aborted){setBusy(false);setProgress("");}}
 }
 const visible=result?.rows.slice((page-1)*12,page*12)||[];
 return <div className="shell"><Sidebar active="search" email={email} projectId={activeProject} shared={email==="Private link access"}/><main className="main project-dashboard">
 <section className="dashboard-hero"><div className="hero-content"><div className="eyebrow">OFFER ATELIER AI</div><h1>{t("Find the right property","اعثر على الوحدة المناسبة")}</h1><p>{t("Match live inventory and actual payment schedules to your client's budget.","رشح من المخزون المباشر حسب ميزانية العميل وأنظمة السداد الفعلية.")}</p></div></section>
 <section className="panel budget-ai"><h2>{t("AI sales assistant","مساعد المبيعات الذكي")}</h2><p className="muted">{t("Describe the requirement without names, phone numbers or personal details. AI converts it into filters for your review.","اكتب احتياج العميل بدون أسماء أو أرقام شخصية. المساعد يحوله لشروط بحث تراجعها بنفسك.")}</p><textarea className="field" rows={3} maxLength={1000} disabled={busy||aiBusy} value={text} onChange={e=>setText(e.target.value)} placeholder={t("A clinic with 400,000 down and the longest term…","عايز عيادة بمقدم 400 ألف وأطول مدة سداد…")}/><button type="button" className="btn" disabled={!text.trim()||aiBusy||busy} onClick={()=>void interpret()}>{aiBusy?t("Interpreting…","جاري فهم الطلب…"):t("Understand request","فهم طلب العميل")}</button>
 {review&&<p role="status" className="notice">{t("Review the populated filters below before searching.","راجع شروط البحث اللي اتحددت تحت قبل ما تبدأ البحث.")} {clarification}</p>}</section>
 <section className="panel budget-form"><h2>{t("Budget and requirements","الميزانية والاحتياجات")}</h2><fieldset disabled={busy||aiBusy} className="budget-fieldset">
 <label className="fieldlabel">{t("Projects","المشاريع")}<div className="budget-projects"><button type="button" className={"btn "+(!criteria.projectIds.length?"":"soft")} aria-pressed={!criteria.projectIds.length} onClick={()=>update("projectIds",[])}>{t("All projects","كل المشاريع")}</button>{projects.map(p=><button key={p.id} type="button" className={"btn "+(criteria.projectIds.includes(p.id)?"":"soft")} aria-pressed={criteria.projectIds.includes(p.id)} onClick={()=>update("projectIds",criteria.projectIds.includes(p.id)?criteria.projectIds.filter(id=>id!==p.id):[...criteria.projectIds,p.id])}>{p.name}</button>)}</div></label>
 <div className="budget-inputs">{fields.map(([key,label])=><label className="fieldlabel" key={key}>{label}<input className="field" type="number" min="0" step="any" placeholder={t("No limit","بدون حد")} value={criteria[key]??""} onChange={e=>update(key,e.target.value===""?null:Number(e.target.value))}/></label>)}
 <label className="fieldlabel">{t("Activity","النشاط")}<select className="field" value={criteria.category} onChange={e=>update("category",e.target.value as BudgetCriteria["category"])}>{options.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
 <label className="fieldlabel">{t("Floor (optional)","الدور (اختياري)")}<input className="field" value={criteria.floor} onChange={e=>update("floor",e.target.value)} placeholder={t("Ground / Basement / exact floor","أرضي / بدروم / اسم الدور")}/></label>
 <label className="fieldlabel">{t("Payment budget frequency","دورية ميزانية القسط")}<select className="field" value={criteria.frequency} onChange={e=>update("frequency",e.target.value as BudgetCriteria["frequency"])}><option value="any">{t("All frequencies (without payment cap)","كل الدوريات (بدون حد قسط)")}</option><option value="monthly">{t("Monthly","شهري")}</option><option value="quarterly">{t("Quarterly","ربع سنوي")}</option></select></label>
 <label className="fieldlabel">{t("Sort results","ترتيب النتائج")}<select className="field" value={criteria.sort} onChange={e=>update("sort",e.target.value as BudgetCriteria["sort"])}><option value="payment">{t("Lowest payment","أقل قسط")}</option><option value="down">{t("Lowest down payment","أقل مقدم")}</option><option value="longest">{t("Longest term","أطول مدة")}</option><option value="price">{t("Lowest sale price","أقل سعر")}</option></select></label></div>
 <label className="budget-check"><input type="checkbox" checked={criteria.equivalent} onChange={e=>update("equivalent",e.target.checked)}/>{t("Include other payment frequencies using an equivalent savings budget","ضم أنظمة السداد بدورية مختلفة على أساس ميزانية ادخار مكافئة")}</label>
 <p className="muted">{t("The cap includes exceptional installments and second deposits in the applicable period. Maintenance is shown separately, not included in the payment cap.","الحد يشمل الأقساط الاستثنائية والمقدم الثاني في الفترة المعنية. الصيانة معروضة منفصلة ولا تدخل في حد القسط.")}</p>
 <div className="actionline"><button type="button" className="btn" onClick={()=>void search()}>{review?t("Confirm filters and search","تأكيد الشروط والبحث"):t("Search live inventory","بحث في المخزون المباشر")}</button><button type="button" className="btn soft" onClick={()=>{setCriteria({...blankCriteria});setResult(null);setReview(false);setClarification("");setError("");}}>{t("Reset","مسح الشروط")}</button></div></fieldset></section>
 {error&&<p role="alert" className="notice">{error}</p>}
 {busy&&<p role="status" className="notice">{t("Checking live inventory: ","جاري مراجعة المخزون: ")}{progress}</p>}
 {result&&<><div className="dashboard-section"><h2>{result.rows.length} {t("unit / plan matches","نتيجة وحدة ونظام سداد")}</h2><button className="btn soft" disabled={busy||aiBusy} onClick={()=>void search()}>{t("Refresh search","تحديث البحث")}</button></div>
 <p className="muted">{t("Checked projects","المشاريع التي تم فحصها")}: {result.searched} · {new Date(result.at).toLocaleTimeString()}</p>
 {result.failed.length>0&&<p className="notice">{t("Partial results; unavailable projects: ","نتائج جزئية، تعذر تحميل: ")}{result.failed.join(", ")}</p>}
 {result.invalid>0&&<p className="muted">{t("Excluded ambiguous units or invalid schedules: ","تم استبعاد وحدات ملتبسة أو خطط غير صالحة: ")}{result.invalid}</p>}
 {!result.rows.length&&<p className="panel">{t("No verified matches under these conditions. Adjust your filters.","لا توجد نتائج مؤكدة بهذه الشروط. عدّل شروط البحث.")}</p>}
 <div className="budget-results">{visible.map(r=><article className="panel budget-result" key={JSON.stringify([r.projectId,r.code,r.floor,r.planId])}><div className="between"><div><div className="eyebrow">{r.projectName}</div><h2>{r.code}</h2><p className="muted">{r.type||"—"} · {r.floor} · {r.area} m²</p></div><span className="pill">{r.months/12} {t("years","سنة")}</span></div><b>{r.planName}</b><div className="budget-inputs">{[[t("Sale price","سعر البيع"),money(r.price)],[t("Down payment","المقدم"),money(r.down)],[t("Peak actual payment / period","أعلى التزام فعلي للفترة"),money(r.peakPayment)+" / "+(r.interval===3?t("quarter","ربع سنة"):t("month","شهر"))],[t("Maintenance (separate)","الصيانة (منفصلة)"),money(r.maintenance)]].map(([k,v])=><div className="budget-value" key={k}><small>{k}</small><b>{v}</b></div>)}</div>
 {Number(r.secondDown)>0&&<p className="muted">{t("Second down payment: ","مقدم ثاني: ")}{money(r.secondDown)}</p>}
 {r.equivalent&&<p className="notice">{t("Equivalent budget: ","ميزانية ادخار مكافئة: ")}{money(r.budgetPayment)} {result.criteria.frequency==="monthly"?t("per month","شهريًا"):t("per quarter","ربع سنوي")} — {t("actual payment dates differ.","مواعيد الدفع الفعلية مختلفة.")}</p>}
 <a className="btn" href={"/studio?"+new URLSearchParams({projectId:r.projectId,unitCode:r.code,unitFloor:r.floor,planId:r.planId})}>{t("Open unit and prepare offer","فتح الوحدة وتجهيز الأوفر")}</a><small className="muted">{t("Availability and price rechecked when issuing the offer.","الإتاحة والسعر يتم التحقق منهما مجددًا عند إصدار الأوفر.")}</small></article>)}</div>
 {result.rows.length>12&&<div className="marketing-pagination"><button className="btn soft" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>{t("Previous","السابق")}</button><span>{page} / {Math.ceil(result.rows.length/12)}</span><button className="btn soft" disabled={page*12>=result.rows.length} onClick={()=>setPage(p=>p+1)}>{t("Next","التالي")}</button></div>}</>}
 </main></div>;
}
