"use client";
import {studyEvent} from "@/lib/usage-study-client";
import {useEffect,useRef,useState} from "react";
import {ComparisonAddButton} from "@/components/ComparisonWorkspace";
import {useRafiqDictation} from "@/hooks/useRafiqDictation";
import {salesMatchKey,salesOfferHref,salesWhatsAppText} from "@/lib/rafiq-sales-actions";
import {useLanguage} from "@/components/LanguageProvider";
import {scopedProjects,categoryUse,needsQualification} from "@/lib/project-search-scope";
import {factIntent,factAnswer,type FactKind} from "@/lib/assistant-project-facts";
import {FollowUnitButton} from "@/components/FollowUnitButton";
import {FavoriteButton} from "@/components/FavoritesPanel";
import type {BudgetProject,BudgetUnit} from "@/lib/budget-search";
import {followupIntent,formatTerm,normalizeQuery} from "@/lib/assistant-intent";
import {aiIntent,type BudgetCriteria} from "@/lib/budget-criteria";
import {runLiveBudgetSearch,type LiveBudgetResult} from "@/lib/live-budget-client";
import type {BudgetMatch} from "@/lib/budget-search";
type Message={id:number;role:"user"|"assistant";content:string;criteria?:BudgetCriteria;result?:LiveBudgetResult;factProject?:string;factKind?:FactKind;chooseFact?:FactKind;error?:boolean};
const hasFilter=(c:BudgetCriteria)=>!!(c.projectIds.length||c.category!=="all"||c.floor||c.maxDown!==null||c.maxPayment!==null||c.maxPrice!==null||c.minArea!==null||c.maxArea!==null||c.minYears!==null||c.sort==="longest");
export function FloatingAssistant({activeProject="",projectNames=[],onNavigate,admin=false}:{activeProject?:string;projectNames?:{id:string;name:string}[];onNavigate?:(href:string)=>void;admin?:boolean}){
 const {language}=useLanguage(),ar=language==="ar",t=(en:string,a:string)=>ar?a:en;
 const [open,setOpen]=useState(false),[showGreeting,setShowGreeting]=useState(true),[messages,setMessages]=useState<Message[]>([]),[draft,setDraft]=useState(""),[busy,setBusy]=useState(false),[progress,setProgress]=useState(""),[criteria,setCriteria]=useState<BudgetCriteria|null>(null),[expanded,setExpanded]=useState<number[]>([]);
 const [compare,setCompare]=useState<BudgetMatch[]>([]),[shareText,setShareText]=useState<string|null>(null),[copied,setCopied]=useState(false);
 const voice=useRafiqDictation(open&&!busy,language,value=>setDraft(old=>[old.trim(),value.trim()].filter(Boolean).join(" ").slice(0,1000)));
 const searched=useRef(false),lastFact=useRef(""),pendingFact=useRef<FactKind|null>(null);
 const request=useRef<AbortController|null>(null),seq=useRef(0),end=useRef<HTMLDivElement>(null),input=useRef<HTMLTextAreaElement>(null),launcher=useRef<HTMLButtonElement>(null);
 const add=(m:Omit<Message,"id">)=>setMessages(old=>[...old,{...m,id:++seq.current}].slice(-40));
 const nf=new Intl.NumberFormat(ar?"ar-EG":"en-EG",{maximumFractionDigits:2});
 const money=(v:string|number)=>nf.format(Number(v))+t(" EGP"," جنيه");
 useEffect(()=>()=>request.current?.abort(),[]);
 useEffect(()=>{const timer=window.setTimeout(()=>setShowGreeting(false),10000);return()=>window.clearTimeout(timer);},[]);
 useEffect(()=>{if(open)setShowGreeting(false);},[open]);
 useEffect(()=>{if(open)end.current?.scrollIntoView({block:"nearest"});},[messages,open,progress]);
 useEffect(()=>{if(!open)return;input.current?.focus({preventScroll:true});const key=(e:KeyboardEvent)=>{if(e.key==="Escape"){setOpen(false);launcher.current?.focus();}};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key);},[open]);
 function clear(){searched.current=false;lastFact.current="";pendingFact.current=null;request.current?.abort();request.current=null;setMessages([]);setCriteria(null);setDraft("");setBusy(false);setProgress("");setExpanded([]);setCompare([]);setShareText(null);setCopied(false);}
 function close(){setOpen(false);launcher.current?.focus();}
 function go(href:string){setOpen(false);if(onNavigate)onNavigate(href);else window.location.assign(href);}
 function describe(c:BudgetCriteria){
 const lines:string[]=[];
 const scope=scopedProjects(projectNames,c);
 lines.push(t("Projects: ","المشاريع: ")+(scope.length?scope.map(p=>p.name).join(", "):t("No compatible project","لا يوجد مشروع مطابق لنوع الوحدة")));
 if(c.category!=="all")lines.push(t("Activity: ","النشاط: ")+({commercial:t("Commercial","تجاري"),office:t("Office","إداري"),clinic:t("Medical","طبي"),residential:t("Residential","سكني"),apartment:t("Apartment","شقة"),duplex:t("Duplex","دوبلكس"),villa:t("Villa","فيلا"),all:t("All","الكل")}[c.category]));
 if(c.floor)lines.push(t("Floor: ","الدور: ")+(c.floor==="ground"?t("Ground","أرضي"):c.floor==="basement"?t("Basement","بدروم"):c.floor));
 if(c.maxDown!==null)lines.push(t("Maximum down: ","أقصى مقدم: ")+money(c.maxDown));
 if(c.maxPayment!==null)lines.push(t("Maximum payment: ","أقصى قسط: ")+money(c.maxPayment)+" "+(c.frequency==="quarterly"?t("quarterly","ربع سنوي"):t("monthly","شهري")));
 else if(c.frequency!=="any")lines.push(c.frequency==="quarterly"?t("Quarterly payments","أقساط ربع سنوية"):t("Monthly payments","أقساط شهرية"));
 if(c.maxPrice!==null)lines.push(t("Maximum price: ","أقصى سعر: ")+money(c.maxPrice));
 if(c.minArea!==null)lines.push(t("Minimum area: ","أقل مساحة: ")+c.minArea+" m²");
 if(c.maxArea!==null)lines.push(t("Maximum area: ","أكبر مساحة: ")+c.maxArea+" m²");
 if(c.minYears!==null)lines.push(t("Minimum years: ","أقل مدة: ")+c.minYears);
 if(c.equivalent)lines.push(t("Equivalent savings budget included","يشمل ميزانية ادخار مكافئة"));
 if(c.sort==="longest")lines.push(t("Longest term first","الأطول مدة أولًا"));
 return lines.join("\n");
 }
 async function send(value=draft){
 const text=value.trim();if(!text||busy||request.current)return;
 studyEvent("rafiq");
 const ac=new AbortController();request.current=ac;setBusy(true);setDraft("");setProgress(t("Understanding…","بفهم طلبك…"));
 const history=messages.filter(m=>!m.error&&!m.result).slice(-8).map(m=>({role:m.role,content:m.content.slice(0,1000)}));
 add({role:"user",content:text});
 try{
 const factual=factIntent(text,projectNames,lastFact.current||(criteria?.projectIds.length===1?criteria.projectIds[0]:activeProject));
 if(factual){if(!factual.projectId){pendingFact.current=factual.kind;add({role:"assistant",content:t("Which project do you mean?","تقصد أنهي مشروع؟"),chooseFact:factual.kind});return;}await loadFacts(factual.projectId,factual.kind,ac);return;}
 const skip=!!criteria&&/^(?:اعرض|وريني|هات|ابحث|دور)(?:لي|لى)?(?:\s+(?:كل|جميع))?(?:\s+(?:المتاح|الوحدات|النتايج|النتائج))?$|^(?:اي ميزانيه|بدون ميزانيه|مش مهم الميزانيه|مش فارق|مش محدد|اي حاجه|show all|any budget)$/.test(normalizeQuery(text));
 const local=skip&&criteria?{criteria,clarification:""}:followupIntent(text,criteria,projectNames);
 const r=local?null:await fetch("/api/sales-assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text,history,previousCriteria:criteria,activeProject,language}),signal:ac.signal});
 const b=local??await r!.json();if(r&&!r.ok)throw Error(b.error||"AI unavailable");
 const parsed=aiIntent.parse(b);if(ac.signal.aborted)return;
 if(parsed.clarification.trim()){if(hasFilter(parsed.criteria))setCriteria(parsed.criteria);add({role:"assistant",content:parsed.clarification});}
 else if(hasFilter(parsed.criteria)){
 const c=parsed.criteria;setCriteria(c);
 const scope=scopedProjects(projectNames,c);
 if(!scope.length&&projectNames.length){
 const family=categoryUse(c.category)==="residential"?t("residential","سكنية"):t("business","تجارية/إدارية/طبية");
 add({role:"assistant",content:t("The selected project does not match the requested activity. Choose a "+family+" project.","المشروع المحدد مش مناسب لنوع الوحدة. اختار من المشاريع "+family+".")});
 }else if(!skip&&!searched.current&&needsQualification(c)){
 const names=scope.map(p=>p.name).join("، ");
 add({role:"assistant",content:t("I can look in "+names+". What down payment, installment budget or approximate area suits your client? You can also see all available options.","هندور في "+names+". العميل معاه مقدم في حدود كام، أو القسط المناسب ليه كام؟ ولو عنده مساحة معينة قولّي. ممكن كمان تعرض كل المتاح من غير ميزانية."),criteria:c});
 }else{
 add({role:"assistant",content:t("Searching with these requirements:","هدور بالشروط دي:")+"\n"+describe(c)});await runSearch(c,ac);
 }
 }
 else add({role:"assistant",content:t("Tell me the project, activity, budget or preferred payment term.","قولي المشروع أو النشاط أو الميزانية أو مدة السداد اللي محتاجها.")});
 }catch{if(!ac.signal.aborted)add({role:"assistant",content:t("I couldn't reach the AI right now. Retry or open manual search.","المساعد مش قادر يرد دلوقتي. جرب تاني أو افتح البحث اليدوي."),error:true});}
 finally{if(request.current===ac){request.current=null;setBusy(false);setProgress("");}}
 }
 async function loadFacts(projectId:string,kind:FactKind,ac:AbortController){
 setProgress(t("Reading verified project details…","براجع بيانات المشروع المعتمدة…"));
 const r=await fetch("/api/studio/bootstrap",{cache:"no-store",signal:ac.signal});if(!r.ok)throw Error("Projects unavailable");const projects=(await r.json()).projects as BudgetProject[];
 const project=projects.find(p=>p.id===projectId);if(!project)throw Error("Unknown project");
 let units:BudgetUnit[]|null=null;
 if(kind==="overview"||kind==="availability")try{const r=await fetch("/api/inventory?"+new URLSearchParams({projectId,includeFloors:"0"}),{cache:"no-store",signal:ac.signal});if(r.ok){const d=await r.json();if(Array.isArray(d.units))units=d.units;}}catch{if(ac.signal.aborted)return;}
 if(ac.signal.aborted)return;lastFact.current=projectId;pendingFact.current=null;add({role:"assistant",content:factAnswer(project,kind,units,ar),factProject:projectId,factKind:kind});
 }
 async function chooseFact(projectId:string,kind:FactKind){if(busy||request.current)return;const ac=new AbortController();request.current=ac;setBusy(true);try{await loadFacts(projectId,kind,ac);}catch{if(!ac.signal.aborted)add({role:"assistant",content:t("Project information unavailable.","تعذر تحميل بيانات المشروع."),error:true});}finally{if(request.current===ac){request.current=null;setBusy(false);setProgress("");}}}
 async function runSearch(c:BudgetCriteria,ac:AbortController){
 setCriteria(c);setProgress(t("Checking inventory…","براجع الإتاحات…"));
 try{
 const result=await runLiveBudgetSearch(c,ac.signal,p=>setProgress(t("Checking ","براجع ")+p),"rafiq");
 if(ac.signal.aborted)return;
 if(result.searched>0)searched.current=true;
 const message=result.searched===0?t("No projects could be checked. Please retry.","مقدرتش أراجع أي مشروع. جرب تاني."):result.rows.length?t("I found ","لقيت ")+new Set(result.rows.map(r=>JSON.stringify([r.projectId,r.code,r.floor]))).size+t(" matching units, with "," وحدة مناسبة، بإجمالي ")+result.rows.length+t(" payment plan options."," اختيار لنظام السداد."):t("No verified matches with these filters. We can adjust the budget or term.","ملقتش نتائج مؤكدة بالشروط دي. ممكن نغير الميزانية أو المدة.");
 add({role:"assistant",content:message,result});
 }catch{if(!ac.signal.aborted)add({role:"assistant",content:t("Live search failed. Please retry.","البحث المباشر فشل. جرب تاني."),error:true});}
 }
 async function search(c:BudgetCriteria){
 if(busy||request.current)return;
 const ac=new AbortController();request.current=ac;setBusy(true);
 try{await runSearch(c,ac);}
 finally{if(request.current===ac){request.current=null;setBusy(false);setProgress("");}}
 }

 function offer(r:BudgetMatch){go(salesOfferHref(r));}
 function toggleCompare(r:BudgetMatch){setCompare(old=>old.some(x=>salesMatchKey(x)===salesMatchKey(r))?old.filter(x=>salesMatchKey(x)!==salesMatchKey(r)):old.length<3?[...old,r]:old);}
 function prepareMessage(r:BudgetMatch){setShareText(salesWhatsAppText(r,ar));setCopied(false);}
 async function copyMessage(){if(!shareText)return;try{await navigator.clipboard.writeText(shareText);setCopied(true);}catch{setCopied(false);}}
 return <div className={"floating-ai"+(admin?" floating-ai-admin":"")}>
 {!open&&showGreeting&&<button type="button" className="rafiq-greeting" onClick={()=>setOpen(true)} aria-label={t("Chat with Rafiq","اتكلم مع رفيق")}>{t("I'm Rafiq, your smart assistant. Here for you anytime.","أنا رفيق، المساعد الذكي بتاعك، في خدمتك في أي وقت")}</button>}
 <button ref={launcher} className="floating-ai-launcher" type="button" aria-label={t("Open AI sales chat","فتح شات المساعد الذكي")} aria-expanded={open} aria-controls="atelier-ai-chat" onClick={()=>setOpen(v=>!v)} title={t("AI sales assistant","مساعد المبيعات الذكي")}>
 {open?<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M6 9l6 6 6-6"/></svg>:<img className="rafiq-avatar-image" src="/rafiq-avatar.svg" alt=""/>}
 <span className="floating-ai-dot" aria-hidden="true"/></button>
 {open&&<section className="floating-ai-window" id="atelier-ai-chat" role="dialog" aria-label={t("Chat with Rafiq","شات رفيق")} dir={ar?"rtl":"ltr"}>
 <header className="floating-ai-header"><div className="floating-ai-avatar" aria-hidden="true"><img src="/rafiq-avatar.svg" alt=""/></div><div><strong>{t("Rafiq","رفيق")}</strong><small>{t("Your real estate sales assistant","مساعدك الذكي للمبيعات العقارية")}</small></div><div className="floating-ai-actions"><button type="button" onClick={clear} aria-label={t("New conversation","محادثة جديدة")} title={t("New conversation","محادثة جديدة")}>＋</button><button type="button" onClick={close} aria-label={t("Minimize chat","تصغير الشات")}>−</button></div></header>
 <div className="floating-ai-scroll" role="log" aria-live="polite">
 {!messages.length&&<><div className="floating-ai-bubble assistant">{t("Hi! I'm Rafiq, your smart assistant. Tell me what your customer needs and I'll help find available units and payment plans.","أهلاً! أنا رفيق، المساعد الذكي بتاعك. قولي العميل محتاج إيه، وأنا أساعدك تلاقي الوحدات المتاحة وأنظمة السداد المناسبة.")}</div><div className="floating-ai-prompts">{[t("A clinic with 400,000 down and the longest term","عايز عيادة بمقدم 400 ألف وأطول مدة"),t("An apartment with 500,000 down","عايز شقة بمقدم 500 ألف"),t("A ground-floor shop","عايز محل أرضي")].map(v=><button type="button" key={v} onClick={()=>void send(v)} disabled={busy}>{v}</button>)}</div></>}
 {messages.map(m=><div key={m.id} className={"floating-ai-message "+m.role}><div className={"floating-ai-bubble "+m.role}>{m.content}</div>
 {m.chooseFact&&<div className="floating-ai-prompts">{projectNames.map(p=><button key={p.id} type="button" disabled={busy} onClick={()=>void chooseFact(p.id,m.chooseFact!)}>{p.name}</button>)}</div>}
 {m.factProject&&<div className="floating-ai-prompts"><button type="button" onClick={()=>go("/studio?view=overview&projectId="+encodeURIComponent(m.factProject!))}>{t("Project overview","تفاصيل المشروع")}</button><button type="button" onClick={()=>go("/studio?view=marketing&projectId="+encodeURIComponent(m.factProject!))}>{t("Original materials","الماتريال الأصلية")}</button></div>}
 {m.criteria&&<div className="floating-ai-match"><div className="floating-ai-criteria">{describe(m.criteria)}</div><button className="btn" type="button" disabled={busy} onClick={()=>void search(m.criteria!)}>{t("Show all matching units","عرض كل المتاح بدون ميزانية")}</button></div>}
 {m.result&&<div className="floating-ai-results">{m.result.failed.length>0&&<p className="notice">{t("Could not check: ","تعذر فحص: ")}{m.result.failed.join(", ")}</p>}{m.result.invalid>0&&<small>{t("Invalid schedules or ambiguous units excluded.","تم استبعاد الخطط غير الصالحة أو الوحدات الملتبسة.")}</small>}
 {m.result.rows.slice(0,expanded.includes(m.id)?30:3).map(r=><article className="floating-ai-match" key={JSON.stringify([r.projectId,r.code,r.floor,r.planId])}><small>{r.projectName} · {r.type||"—"} · {r.floor}</small><b>{r.code} · {r.area} m²</b><small>{r.planName}</small><dl><dt>{t("Sale price","سعر البيع")}</dt><dd>{money(r.price)}</dd><dt>{t("Down payment","المقدم")}</dt><dd>{money(r.down)}</dd><dt>{t("Peak payment","أعلى قسط فعلي")}</dt><dd>{money(r.peakPayment)} / {r.interval===3?t("quarter","ربع سنة"):t("month","شهر")}</dd><dt>{t("Term","المدة")}</dt><dd>{formatTerm(r.months,ar)}</dd><dt>{t("Maintenance","الصيانة")}</dt><dd>{money(r.maintenance)}</dd>{Number(r.secondDown)>0&&<><dt>{t("Second down","مقدم ثاني")}</dt><dd>{money(r.secondDown)}</dd></>}{r.equivalent&&<><dt>{t("Equivalent savings","ادخار مكافئ")}</dt><dd>{money(r.budgetPayment)} / {m.result?.criteria.frequency==="quarterly"?t("quarter","ربع سنة"):t("month","شهر")}</dd></>}</dl><button className="btn" onClick={()=>offer(r)}>{t("Prepare offer","تجهيز الأوفر")}</button><button type="button" className="btn soft" onClick={()=>prepareMessage(r)}>{t("Prepare WhatsApp message","تجهيز رسالة واتساب")}</button><button type="button" className="btn soft" aria-pressed={compare.some(x=>salesMatchKey(x)===salesMatchKey(r))} disabled={compare.length>=3&&!compare.some(x=>salesMatchKey(x)===salesMatchKey(r))} onClick={()=>toggleCompare(r)}>{compare.some(x=>salesMatchKey(x)===salesMatchKey(r))?t("Remove from comparison","إزالة من المقارنة"):t("Add to comparison","إضافة للمقارنة")} ({compare.length}/3)</button><ComparisonAddButton item={{projectId:r.projectId,unitCode:r.code,unitFloor:r.floor,planId:r.planId}}/><button type="button" className="btn soft" onClick={()=>go("/studio?"+new URLSearchParams({view:"content",projectId:r.projectId,unitCode:r.code,unitFloor:r.floor,planId:r.planId}))}>{t("Create marketing content","إنشاء محتوى تسويقي")}</button><button type="button" className="btn soft" onClick={()=>go("/studio?view=compare")}>{t("Open professional comparison","فتح المقارنة الاحترافية")}</button><FavoriteButton unit={{projectId:r.projectId,code:r.code,floor:r.floor}}/><FollowUnitButton item={{project:r.projectId,unit:r.code,floor:r.floor}}/></article>)}
 {m.result.rows.length>3&&!expanded.includes(m.id)&&<button type="button" className="btn soft" onClick={()=>setExpanded(old=>[...old,m.id])}>{t("Show more matches","عرض نتائج أكتر")}</button>}
 {m.result.rows.length>30&&expanded.includes(m.id)&&<small>{t("Showing the first 30 matches; refine filters for more specific results.","معروض أول 30 نتيجة؛ ضيق شروط البحث لنتائج أدق.")}</small>}
 <small>{t("Checked at ","تم الفحص الساعة ")}{new Date(m.result.at).toLocaleTimeString()} · {t("Maintenance separate; price and availability rechecked at offer generation.","الصيانة منفصلة، والسعر والإتاحة يتراجعوا وقت إصدار الأوفر.")}</small></div>}
 {m.error&&<button type="button" className="btn soft" onClick={()=>go("/studio?view=search")}>{t("Manual search","البحث اليدوي")}</button>}
 </div>)}
 {compare.length>0&&<section className="floating-ai-match" aria-label={t("Compare payment options","مقارنة الاختيارات")}>
 <div className="between"><b>{t("Compare options","مقارنة الاختيارات")} ({compare.length}/3)</b><button type="button" className="btn soft" onClick={()=>setCompare([])}>{t("Clear","مسح")}</button></div>
 <div style={{overflowX:"auto"}}><table style={{width:"100%",fontSize:12,borderCollapse:"collapse"}}><thead><tr><th>{t("Option","الاختيار")}</th>{compare.map(r=><th key={salesMatchKey(r)} style={{minWidth:105,padding:6}}>{r.projectName}<br/>{r.code}<br/><small>{r.planName}</small></th>)}</tr></thead><tbody>{[
 [t("Area","المساحة"),(r:BudgetMatch)=>r.area+" m²"],
 [t("Price","السعر"),(r:BudgetMatch)=>money(r.price)],
 [t("Down payment","المقدم"),(r:BudgetMatch)=>money(r.down)],
 [t("Second down","المقدم الثاني"),(r:BudgetMatch)=>money(r.secondDown)],
 [t("Peak scheduled payment","أعلى دفعة مجدولة"),(r:BudgetMatch)=>money(r.peakPayment)+" / "+(r.interval===3?t("3 months","3 شهور"):t("month","شهر"))],
 [t("Term","المدة"),(r:BudgetMatch)=>formatTerm(r.months,ar)],
 [t("Maintenance","الصيانة"),(r:BudgetMatch)=>money(r.maintenance)]
 ].map(([label,get])=><tr key={String(label)}><th style={{textAlign:"start",padding:6}}>{String(label)}</th>{compare.map(r=><td key={salesMatchKey(r)} style={{padding:6,textAlign:"end"}}>{(get as (r:BudgetMatch)=>string)(r)}</td>)}</tr>)}</tbody></table></div>
 {compare.map(r=><button type="button" key={salesMatchKey(r)} className="btn soft" onClick={()=>offer(r)}>{t("Prepare offer","تجهيز أوفر")} {r.projectName} · {r.code} · {r.planName}</button>)}
 <small>{t("Search snapshots; price and availability are rechecked before offer generation.","النتائج وقت البحث، ويتم تأكيد السعر والإتاحة قبل إصدار الأوفر.")}</small></section>}
 {shareText!==null&&<section className="floating-ai-match"><div className="between"><b>{t("Review customer message","راجع رسالة العميل")}</b><button type="button" className="btn soft" onClick={()=>setShareText(null)}>{t("Close","إغلاق")}</button></div><textarea rows={9} value={shareText} maxLength={4000} aria-label={t("Editable WhatsApp message","رسالة واتساب قابلة للتعديل")} onChange={e=>{setShareText(e.target.value);setCopied(false);}} style={{width:"100%",boxSizing:"border-box",padding:9,border:"1px solid #cfdfd3",borderRadius:9,resize:"vertical",font:"inherit",fontSize:13}}/><button type="button" className="btn soft" disabled={!shareText.trim()} onClick={()=>void copyMessage()}>{copied?t("Copied","تم النسخ"):t("Copy message","نسخ الرسالة")}</button><a className="btn" href={"https://wa.me/?text="+encodeURIComponent(shareText)} target="_blank" rel="noopener noreferrer">{t("Open WhatsApp to share","فتح واتساب للمشاركة")}</a><small>{t("Choose the recipient and send it yourself.","اختار العميل وأرسل الرسالة بنفسك.")}</small></section>}
 {busy&&<div className="floating-ai-bubble assistant" role="status">{progress||t("Working…","جاري البحث…")} <span className="floating-ai-typing">•••</span></div>}<div ref={end}/></div>
 <div className="rafiq-voice-note" role="status" style={{padding:"0 12px",fontSize:11,color:"#557467"}}>{voice.listening?t("Listening… tap the microphone to stop.","بسمعك… اضغط الميكروفون للإيقاف."):voice.error?t("Voice input unavailable. Check microphone permission or type your request.","الإدخال الصوتي غير متاح. راجع إذن الميكروفون أو اكتب طلبك."):null}</div><form className="floating-ai-composer" onSubmit={e=>{e.preventDefault();void send();}}><textarea ref={input} rows={2} maxLength={1000} value={draft} onChange={e=>setDraft(e.target.value)} placeholder={t("Ask me about a property…","اسألني عن أي وحدة…")} aria-label={t("Chat message","رسالة الشات")} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send();}}}/><button type="button" disabled={busy||!voice.supported} aria-pressed={voice.listening} aria-label={voice.listening?t("Stop dictation","إيقاف التسجيل"):t("Dictate your request","قول طلبك بالصوت")} title={voice.supported?t("Browser speech recognition; review the transcript before sending.","تحويل الصوت إلى نص عبر المتصفح؛ راجع النص قبل الإرسال."):t("Speech recognition not supported; use keyboard dictation.","المتصفح لا يدعم الإملاء الصوتي؛ استخدم ميكروفون لوحة المفاتيح.")} onClick={voice.toggle} style={{background:voice.listening?"#ad3f42":"#1b5748"}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/></svg></button><button type="submit" disabled={busy||voice.listening||!draft.trim()} aria-label={t("Send message","إرسال الرسالة")}><svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11l18-8-8 18-2-8-8-2Zm8 2L21 3"/></svg></button></form>
 <footer>{t("Use client requirements only, not personal details.","اكتب احتياج العميل فقط، بدون بيانات شخصية.")}</footer></section>}
 </div>;
}
