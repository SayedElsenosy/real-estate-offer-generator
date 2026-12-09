"use client";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {useLanguage} from "@/components/LanguageProvider";
type User={id:string;name:string;email:string;role:"member"|"admin";created_at:string;last_login_at:string|null;disabled:boolean;pending:boolean;protected:boolean;sessions:number;last_visit:string|null;offer_days:number};
type History={action:string;at:string;actor:string};
type Draft={name:string;email:string;role:User["role"]};
const empty:Draft={name:"",email:"",role:"member"};
const api="/api/admin/accounts";
export function AdminAccounts(){
 const {language}=useLanguage(),ar=language==="ar",t=(en:string,arabic:string)=>ar?arabic:en;
 const [query,setQuery]=useState(""),[filter,setFilter]=useState("all"),[page,setPage]=useState(1),[rev,setRev]=useState(0);
 const [data,setData]=useState<{rows:User[];total:number}|null>(null),[listError,setListError]=useState(false);
 const [selected,setSelected]=useState<User|null>(null),[creating,setCreating]=useState(false),[draft,setDraft]=useState<Draft>(empty),[history,setHistory]=useState<History[]|null>(null);
 const [busy,setBusy]=useState(false),[msg,setMsg]=useState(""),[error,setError]=useState(false),[link,setLink]=useState(""),[copied,setCopied]=useState(false);
 const [confirm,setConfirm]=useState<"status"|"sessions"|"password"|null>(null);
 const lang=ar?"ar-EG":"en-EG";
 const detail=useRef<HTMLElement>(null);
 useEffect(()=>{if((creating||selected)&&window.matchMedia("(max-width:1100px)").matches)detail.current?.scrollIntoView({block:"start"});},[creating,selected?.id]);
 function date(d:string|null,day=false){if(!d)return "—";return day?new Intl.DateTimeFormat(lang,{dateStyle:"medium",timeZone:"UTC"}).format(new Date(d+"T00:00:00Z")):new Intl.DateTimeFormat(lang,{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Cairo"}).format(new Date(d));}
 function issueMessage(key:string){return ({
  forbidden:t("Only the workspace owner can manage accounts.","إدارة الحسابات متاحة لمالك السيستم بس."),
  email:t("This email is already in use, or the account is no longer available.","الإيميل ده مستخدم بالفعل، أو الحساب مبقاش متاح."),
  protected:t("The owner account is protected.","حساب المالك محمي."),
  "unavailable-account":t("This action is not available for that account.","الإجراء ده مش متاح للحساب ده."),
  invalid:t("Check the information and try again.","راجع البيانات وحاول تاني."),
 } as Record<string,string>)[key]||t("Could not save the change. Try again.","التغيير ما اتحفظش. جرّب تاني.");}
 useEffect(()=>{
  const c=new AbortController();
  const tm=setTimeout(async()=>{
   setListError(false);
   try{
    const res=await fetch(api+"?"+new URLSearchParams({q:query,status:filter,page:String(page)}),{signal:c.signal,cache:"no-store"});
    if(!res.ok)throw Error();
    const next=await res.json() as {rows:User[];total:number};
    if(c.signal.aborted)return;
    if(page>1&&!next.rows.length){setPage(p=>p-1);return;}
    setData(next);
    setSelected(s=>s?(next.rows.find(u=>u.id===s.id)||s):null);
   }catch{if(!c.signal.aborted)setListError(true);}
  },query?220:0);
  return()=>{clearTimeout(tm);c.abort();};
 },[query,filter,page,rev]);
 useEffect(()=>{
  const id=selected?.id;if(!id)return;
  const c=new AbortController();
  fetch(api+"?id="+encodeURIComponent(id),{signal:c.signal,cache:"no-store"}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(b=>{if(!c.signal.aborted)setHistory(b.history);}).catch(()=>{if(!c.signal.aborted)setHistory([]);});
  return()=>c.abort();
 },[selected?.id,rev]);
 function open(u:User|null){
  setSelected(u);setCreating(!u);setDraft(u?{name:u.name,email:u.email,role:u.role}:empty);setHistory(null);setLink("");setCopied(false);setMsg("");setError(false);setConfirm(null);
 }
 function close(){
  setSelected(null);setCreating(false);setLink("");setCopied(false);setMsg("");setConfirm(null);
 }
 async function write(action:Record<string,unknown>){
  setBusy(true);setMsg("");setError(false);setLink("");setCopied(false);setConfirm(null);
  try{
   const res=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(action),cache:"no-store"});
   const b=await res.json();
   if(!res.ok){setError(true);setMsg(issueMessage(b.error));return;}
   if(b.link&&/^\/login#password=[A-Za-z0-9_-]{43}$/.test(b.link))setLink(new URL(b.link,location.origin).href);
   if(action.action==="edit")setSelected(u=>u?{...u,...draft}:null);
   if(action.action==="status")setSelected(u=>u?{...u,disabled:!action.enabled,sessions:0}:null);
   if(action.action==="sessions")setSelected(u=>u?{...u,sessions:0}:null);
   if(action.action==="create"){setPage(1);setQuery("");setFilter("all");}
   setMsg(t("Change saved.","اتحفظ التغيير."));setRev(v=>v+1);
  }catch{setError(true);setMsg(issueMessage(""));}
  finally{setBusy(false);}
 }
 function submit(e:FormEvent){e.preventDefault();void write(creating?{action:"create",...draft}:{action:"edit",id:selected?.id,...draft});}
 function confirmAction(){
  if(!selected||!confirm)return;
  void write(confirm==="status"?{action:"status",id:selected.id,enabled:selected.disabled}:{action:confirm,id:selected.id});
 }
 const showEditor=creating||!!selected;
 const statuses={all:t("All statuses","كل الحالات"),active:t("Active","نشط"),disabled:t("Disabled","موقوف"),pending:t("Not activated","بانتظار التفعيل")};
 const accountStatus=(u:User)=>u.disabled?"disabled":u.pending?"pending":"active";
 const controlLabels={create:t("Account created","إنشاء الحساب"),edit:t("Details updated","تعديل البيانات"),enable:t("Account enabled","إعادة التفعيل"),disable:t("Account suspended","إيقاف الحساب"),sessions:t("Sessions revoked","إنهاء الجلسات"),password:t("Password link issued","إنشاء لينك كلمة السر")};
 const confirmCopy=confirm==="status"?selected?.disabled?t("Allow this account to sign in again?","تسمح للحساب ده يدخل تاني؟"):t("Suspend this account and sign it out on every device?","توقف الحساب وتخرّجه من كل الأجهزة؟"):confirm==="sessions"?t("Sign this user out on every device?","تخرّج الحساب ده من كل الأجهزة؟"):t("Create a 24-hour link? When used, it signs the account out everywhere.","تنشئ لينك صالح ٢٤ ساعة؟ لما يتستخدم، الحساب هيخرج من كل الأجهزة.");
 return <div className="accounts-layout">
  <section className="panel accounts-list">
   <div className="admin-section-heading"><div><h2>{t("User directory","دليل المستخدمين")}</h2><p className="muted">{data?new Intl.NumberFormat(lang).format(data.total)+" "+t("matching accounts","حساب مطابق"):t("Manage access in one place.","تابع الحسابات وتحكّم في صلاحياتها.")}</p></div><button type="button" className="btn gold" disabled={busy} onClick={()=>open(null)}>{t("New account","إضافة حساب")}</button></div>
   <div className="accounts-filters"><input className="field" placeholder={t("Search by name or email","ابحث بالاسم أو الإيميل")} aria-label={t("Search accounts","بحث الحسابات")} value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}}/><select className="field" value={filter} aria-label={t("Status","الحالة")} onChange={e=>{setFilter(e.target.value);setPage(1);}}>{Object.entries(statuses).map(([k,label])=><option key={k} value={k}>{label}</option>)}</select></div>
   {listError?<p role="alert" className="notice">{t("Accounts could not be loaded.","الحسابات ما اتحمّلتش.")} <button type="button" className="btn soft" onClick={()=>setRev(n=>n+1)}>{t("Retry","جرّب تاني")}</button></p>:!data?<p role="status">{t("Loading…","جاري التحميل…")}</p>:data.rows.length===0?<p className="muted">{t("No matching accounts.","مفيش حسابات مطابقة.")}</p>:
    <ul className="accounts-rows">{data.rows.map(u=><li key={u.id}><button type="button" aria-pressed={selected?.id===u.id} className="account-row" disabled={busy} onClick={()=>open(u)}>
    <span className="account-avatar" aria-hidden="true">{u.name.slice(0,1).toUpperCase()}</span><span className="account-ident"><b>{u.name}</b><small><bdi>{u.email}</bdi></small></span><span className={"account-state "+accountStatus(u)}>{statuses[accountStatus(u)]}</span><span className="account-role">{u.protected?t("Owner","المالك"):u.role==="admin"?t("Admin","أدمن"):t("Member","مستخدم")}</span></button></li>)}</ul>}
   <div className="accounts-footer"><button type="button" className="btn soft" disabled={page===1} onClick={()=>setPage(n=>n-1)}>{t("Previous","السابق")}</button><span>{t("Page","صفحة")} {new Intl.NumberFormat(lang).format(page)}</span><button type="button" className="btn soft" disabled={!data||page*25>=data.total} onClick={()=>setPage(n=>n+1)}>{t("Next","التالي")}</button></div>
  </section>
  {showEditor&&<section ref={detail} className="panel accounts-details" aria-label={t("Account details","تفاصيل الحساب")}>
   <div className="admin-section-heading"><h2>{creating?t("Create an account","إنشاء حساب"):t("Account details","تفاصيل الحساب")}</h2><button type="button" className="btn soft" disabled={busy} onClick={close}>{t("Close","إغلاق")}</button></div>
   <form className="accounts-form" onSubmit={submit}>
    <label>{t("Full name","الاسم الكامل")}<input className="field" value={draft.name} maxLength={120} required disabled={busy||selected?.protected} onChange={e=>setDraft(d=>({...d,name:e.target.value}))}/></label>
    <label>{t("Email","البريد الإلكتروني")}<input className="field" value={draft.email} dir="ltr" type="email" maxLength={254} required disabled={busy||selected?.protected} onChange={e=>setDraft(d=>({...d,email:e.target.value}))}/></label>
    <label>{t("Permissions","الصلاحية")}<select className="field" value={draft.role} disabled={busy||selected?.protected} onChange={e=>setDraft(d=>({...d,role:e.target.value as User["role"]}))}><option value="member">{t("Member","مستخدم عادي")}</option><option value="admin">{t("Admin","أدمن")}</option></select></label>
    {selected?.protected?<p className="muted">{t("The owner’s account cannot be suspended or changed here.","حساب المالك محمي من التعديل أو الإيقاف من الصفحة دي.")}</p>:<button className="btn gold" disabled={busy||creating&&!!link} type="submit">{creating?t("Create and generate setup link","إنشاء الحساب ولينك التفعيل"):t("Save details","حفظ البيانات")}</button>}
   </form>
   {msg&&<p className="notice" role={error?"alert":"status"}>{msg}</p>}
   {link&&<div className="account-link-box"><strong>{t("Private link, valid for 24 hours","لينك خاص صالح ٢٤ ساعة")}</strong><p>{t("Share privately with the account holder only. The link works once.","ابعته لصاحب الحساب على الخاص بس. اللينك بيشتغل مرة واحدة.")}</p><input className="field" readOnly dir="ltr" aria-label={t("Private password link","لينك كلمة السر الخاص")} value={link} onFocus={e=>e.currentTarget.select()}/><button type="button" className="btn soft" onClick={()=>{void navigator.clipboard?.writeText(link).then(()=>setCopied(true)).catch(()=>{});}}>{copied?t("Copied","اتنسخ"):t("Copy link","انسخ اللينك")}</button></div>}
   {selected&&<>
   <dl className="account-facts"><div><dt>{t("Created","اتسجّل يوم")}</dt><dd>{date(selected.created_at)}</dd></div><div><dt>{t("Last sign-in","آخر تسجيل دخول")}</dt><dd>{date(selected.last_login_at)}</dd></div><div><dt>{t("Last workspace visit","آخر يوم فتح فيه السيستم")}</dt><dd>{date(selected.last_visit,true)}</dd></div><div><dt>{t("Active sessions","الجلسات النشطة")}</dt><dd>{selected.sessions}</dd></div><div><dt>{t("Days with offers","أيام إنشاء أوفرات")}</dt><dd>{selected.offer_days}</dd></div></dl>
   {!selected.protected&&<div className="account-actions">
    <button type="button" className="btn soft" disabled={busy||selected.disabled} onClick={()=>setConfirm("password")}>{selected.pending?t("New setup link","لينك تفعيل جديد"):t("Reset password","تغيير كلمة السر")}</button>
    <button type="button" className="btn soft" disabled={busy} onClick={()=>setConfirm("sessions")}>{t("Sign out all devices","خروج من كل الأجهزة")}</button>
    <button type="button" className="btn outline" disabled={busy} onClick={()=>setConfirm("status")}>{selected.disabled?t("Reactivate","إعادة تفعيل"):t("Suspend","إيقاف الحساب")}</button>
   </div>}
   {confirm&&<div className="account-confirm"><p>{confirmCopy}</p><button type="button" className="btn gold" disabled={busy} onClick={confirmAction}>{t("Confirm","تأكيد")}</button> <button type="button" className="btn soft" onClick={()=>setConfirm(null)}>{t("Cancel","إلغاء")}</button></div>}
   <div className="account-history"><h3>{t("Recent admin changes","آخر تعديلات الإدارة")}</h3>{history===null?<p className="muted">{t("Loading…","جاري التحميل…")}</p>:!history.length?<p className="muted">{t("No changes recorded yet.","مفيش تعديلات متسجّلة لسه.")}</p>:<ul>{history.map((h,i)=><li key={h.at+":"+i}><b>{controlLabels[h.action as keyof typeof controlLabels]||h.action}</b><small>{h.actor} · {date(h.at)}</small></li>)}</ul>}</div>
   </>}
  </section>}
 </div>;
}
