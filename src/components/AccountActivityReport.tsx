"use client";
import {useEffect,useState} from "react";
import {useLanguage} from "@/components/LanguageProvider";
type AccountRow={id:string;name:string;email:string;disabled:boolean;visit_days:number;offer_days:number;last_active:string|null};
type Report={registered:number;active:number;returning:number;generators:number;period_start:string;period_end:string;first_data:string|null;page:number;days:number;rows:AccountRow[]|null};
export function AccountActivityReport(){
 const {language}=useLanguage(),ar=language==="ar",t=(en:string,arabic:string)=>ar?arabic:en;
 const [days,setDays]=useState(7),[page,setPage]=useState(1),[rev,setRev]=useState(0),[data,setData]=useState<Report|null>(null),[error,setError]=useState(false);
 const locale=ar?"ar-EG":"en-EG";
 const num=(n:number)=>new Intl.NumberFormat(locale).format(n);
 const date=(v:string)=>new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeZone:"UTC"}).format(new Date(v+"T00:00:00Z"));
 useEffect(()=>{
  const c=new AbortController();setData(null);setError(false);
  void fetch("/api/admin/account-overview?"+new URLSearchParams({days:String(days),page:String(page)}),{signal:c.signal,cache:"no-store"})
   .then(async res=>{if(!res.ok)throw Error();const result=await res.json();if(!c.signal.aborted)setData(result);})
   .catch(()=>{if(!c.signal.aborted)setError(true);});
  return()=>c.abort();
 },[days,page,rev]);
 return <section className="panel account-report" aria-labelledby="staff-account-report">
  <div className="admin-section-heading"><div><div className="eyebrow">{t("SALES TEAM","فريق المبيعات")}</div>
   <h2 id="staff-account-report">{t("Usage by user account","تقرير الاستخدام بالحساب")}</h2>
   <p className="muted">{t("Each sales account counts once, across browsers and devices. Admin and customer visits are not included.","كل حساب سيلز بيتحسب مرة واحدة حتى لو فتح من أكتر من متصفح أو جهاز. حسابات الإدارة وزيارات العملاء مش ضمن الأرقام دي.")}</p>
  </div><div className="actionline"><select className="field" aria-label={t("Report period","فترة التقرير")} value={days} onChange={e=>{setDays(Number(e.target.value));setPage(1);}}>
    <option value={1}>{t("Today","النهارده")}</option>{[7,30,90].map(d=><option key={d} value={d}>{t("Last","آخر")} {num(d)} {t("days","يوم")}</option>)}</select>
   <button className="btn soft" type="button" onClick={()=>setRev(n=>n+1)}>{t("Refresh","تحديث")}</button></div></div>
  {error?<p className="notice" role="alert">{t("The account report could not be loaded. Try refreshing.","تعذر تحميل تقرير الحسابات. جرّب تحديثه.")}</p>:!data?<p role="status" className="muted">{t("Loading account report…","جاري تحميل تقرير الحسابات…")}</p>:<>
   <p className="account-report-period">{date(data.period_start)} {t("to","إلى")} {date(data.period_end)} · {t("Cairo time","بتوقيت القاهرة")}
    {data.first_data&&<small>{t("Account tracking available from ","قياس النشاط بالحساب متاح من ")}{date(data.first_data)}</small>}</p>
   <div className="usage-kpis account-report-kpis">{[
    [t("Registered (all time)","حسابات مسجّلة (الإجمالي)"),data.registered],
    [t("Opened the workspace","حسابات فتحت السيستم"),data.active],
    [t("Opened on 2+ days","حسابات رجعت في يوم تاني"),data.returning],
    [t("Created a PDF or offer link","حسابات أنشأت PDF أو لينك"),data.generators]
   ].map(([label,n])=><div key={label} className="budget-value"><small>{label}</small><b>{num(Number(n))}</b></div>)}</div>
   {data.rows&&<><div className="account-report-table"><table><thead><tr><th>{t("Account","الحساب")}</th><th>{t("Days visited","أيام فتح السيستم")}</th><th>{t("Days with offers","أيام إنشاء أوفر")}</th><th>{t("Latest activity","آخر نشاط")}</th></tr></thead>
   <tbody>{data.rows.map(row=><tr key={row.id}><th scope="row"><b>{row.name}</b><small dir="ltr">{row.email}</small>{row.disabled&&<span className="account-state disabled">{t("Disabled","موقوف")}</span>}</th><td>{num(row.visit_days)}</td><td>{num(row.offer_days)}</td><td>{row.last_active?date(row.last_active):"—"}</td></tr>)}</tbody></table></div>
   {!data.rows.length&&<p className="muted">{t("No sales accounts on this page yet.","مفيش حسابات سيلز في الصفحة دي لسه.")}</p>}
   {data.registered>25&&<nav className="accounts-footer" aria-label={t("Report pages","صفحات التقرير")}><button type="button" className="btn soft" disabled={page===1} onClick={()=>setPage(n=>n-1)}>{t("Previous","السابق")}</button><span>{num(page)} / {num(Math.ceil(data.registered/25))}</span><button type="button" className="btn soft" disabled={page*25>=data.registered} onClick={()=>setPage(n=>n+1)}>{t("Next","التالي")}</button></nav>}</>}
  </>}
  <small className="muted">{t("PDFs count after rendering, not just preparation. This is account activity, not completed downloads or sales. Earlier browser activity is not assigned retroactively.","الـPDF بيتحسب بعد ما يتولّد، مش لمجرد طلب تجهيزه. ده نشاط حسابات، مش تأكيد تنزيل أو بيع. بيانات المتصفحات القديمة مش بننسبها للحسابات بأثر رجعي.")}</small>
 </section>;
}
