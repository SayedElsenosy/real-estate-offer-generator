"use client";
import {useMemo,useState} from "react";
import {useLanguage} from "@/components/LanguageProvider";
import {evaluateNegotiation,type NegotiationBudget} from "@/lib/negotiation";
import type {BudgetPlan,BudgetUnit} from "@/lib/budget-search";
export function NegotiationCalculator({projectId,unit,plans,onChoose}:{projectId:string;unit:BudgetUnit;plans:BudgetPlan[];onChoose:(id:string)=>void}){
 const {language}=useLanguage(),ar=language==="ar",t=(en:string,a:string)=>ar?a:en;
 const [open,setOpen]=useState(false),[down,setDown]=useState(""),[payment,setPayment]=useState(""),[frequency,setFrequency]=useState<1|3>(3);
 const money=(value:string|number)=>new Intl.NumberFormat(ar?"ar-EG":"en-EG",{maximumFractionDigits:2}).format(Number(value))+t(" EGP"," جنيه");
 const result=useMemo(()=>{if(!open||(!down.trim()&&!payment.trim()))return null;try{return evaluateNegotiation(projectId,unit,plans,{down,payment,frequency} as NegotiationBudget,new Date());}catch{return "invalid" as const;}},[open,down,payment,frequency,projectId,unit,plans]);
 return <section style={{marginTop:16,border:"1px solid #dce6df",borderRadius:12,padding:12}}>
 <button className="btn soft" type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)} style={{width:"100%"}}>{t("Negotiation calculator","حاسبة التفاوض الذكية")} {open?"−":"+"}</button>
 {open&&<div style={{display:"grid",gap:10,marginTop:12}}>
 <p className="muted" style={{fontSize:12,margin:0}}>{t("Compare the customer's limits with existing approved payment plans only. No custom discounts or terms are created.","قارن حدود ميزانية العميل بأنظمة السداد المعتمدة فقط، بدون إنشاء خصومات أو شروط غير معتمدة.")}</p>
 <label className="fieldlabel">{t("Maximum initial down payment (EGP)","أقصى مقدم عند التعاقد (جنيه)")}<input className="field" type="number" min="0" step=".01" inputMode="decimal" value={down} onChange={e=>setDown(e.target.value)} placeholder={t("Optional","اختياري")}/></label>
 <label className="fieldlabel">{t("Maximum scheduled payments (EGP)","أقصى دفعات مجدولة (جنيه)")}<input className="field" type="number" min="0" step=".01" inputMode="decimal" value={payment} onChange={e=>setPayment(e.target.value)} placeholder={t("Optional","اختياري")}/></label>
 <label className="fieldlabel">{t("Budget period","فترة الميزانية")}<select className="field" value={frequency} onChange={e=>setFrequency(e.target.value==="1"?1:3)}><option value={1}>{t("One month","شهر")}</option><option value={3}>{t("Three months","3 شهور")}</option></select></label>
 <small className="muted">{t("The highest actual scheduled payments in the period include the second deposit, if applicable; maintenance is separate. A quarterly payment is not divided into monthly equivalents.","أعلى مجموع دفعات فعلية خلال الفترة يشمل المقدم الثاني إن وجد، والصيانة منفصلة. القسط الربع سنوي لا يُقسم إلى أقساط شهرية افتراضية.")}</small>
 {result==="invalid"?<p className="notice" role="alert">{t("Enter valid non-negative amounts.","ادخل مبالغ صحيحة غير سالبة.")}</p>:result&&<>
 <strong>{result.rows.filter(r=>r.match).length} {t("matching approved plans","أنظمة معتمدة تناسب الميزانية")}</strong>
 {result.invalid>0&&<small className="muted">{t("Some schedules could not be calculated.","بعض الجداول تعذر احتسابها.")}</small>}
 {result.rows.length===0&&<p className="muted">{t("No eligible approved plans for this unit.","لا توجد أنظمة معتمدة مناسبة لهذه الوحدة.")}</p>}
 {result.rows.map(r=><article key={r.planId} style={{border:"1px solid #dce6df",borderRadius:10,padding:12,display:"grid",gap:6}}>
 <b>{r.name}</b><small style={{color:r.match?"#1d7554":"#a66616"}}>{r.match?t("Within supplied limits","ضمن الحدود المدخلة"):t("Exceeds supplied limits","أعلى من الحدود المدخلة")}</small>
 <span>{t("Price after discount","السعر بعد الخصم")}: {money(r.schedule.totalPrice)}</span>
 <span>{t("Initial down payment","المقدم")}: {money(r.schedule.downPayment)}</span>
 {Number(r.schedule.secondDownPayment)>0&&<span>{t("Second down payment","المقدم الثاني")}: {money(r.schedule.secondDownPayment)} · {r.schedule.secondDownOffsetMonths} {t("months later","شهور بعد التعاقد")}</span>}
 <span>{t("Highest scheduled payments in budget period","أعلى دفعات خلال فترة الميزانية")}: {money(r.peak/100)}</span>
 <span>{t("Maintenance (separate)","الصيانة منفصلة")}: {money(r.schedule.maintenance)}</span>
 {r.downGap>0&&<small>{t("Additional initial down required","الفرق المطلوب في المقدم")}: {money(r.downGap/100)}</small>}
 {r.paymentGap>0&&<small>{t("Additional periodic budget required","الفرق المطلوب في ميزانية الدفعات")}: {money(r.paymentGap/100)}</small>}
 <button type="button" className="btn soft" onClick={()=>onChoose(r.planId)}>{t("Select approved plan","اختيار النظام المعتمد")}</button>
 </article>)}
 </>}
 </div>}
 </section>;
}
