import {normalizeQuery,formatTerm} from "./assistant-intent.ts";
import {projectSummary} from "./project-summary.ts";
import {brandFor} from "./project-branding.ts";
import type {BudgetProject,BudgetUnit} from "./budget-search.ts";
type Project={id:string;name:string};
export type FactKind="overview"|"plans"|"availability"|"location"|"delivery"|"materials";
const aliases:Record<string,string[]>={"cairo-plaza":["كايرو بلازا","القاهره بلازا","قاهره بلازا"],kawn:["كاون","كون"],vida:["فيدا","ڤيدا"],aqmar:["اقمار"],nasa:["ناسا"]};
export function factIntent(text:string,projects:Project[],context=""):{kind:FactKind;projectId:string}|null{
 const q=normalizeQuery(text);
 // Keep unit requests and concrete financial refinements on the existing search path.
 if(/(?:محل|محلات|عياده|عيادات|مكتب|مكاتب|شقه|شقق|دوبلكس|فيلا|shop|clinic|apartment|office|villa)/.test(q)&&/عايز|عاوز|محتاج|find|show me|مقدم|قسط|ميزانيه|budget/.test(q))return null;
 if(/\d|[٠-٩]|الف جنيه|مليون جنيه/.test(q))return null;
 const kind:FactKind|null=/لوكيشن|موقع المشروع|مكان المشروع|فين المشروع|فين كاون|فين كايرو|فين ناسا|فين فيدا|فين اقمار|location|where is/.test(q)?"location":/موعد الاستلام|تاريخ الاستلام|استلام المشروع|التسليم امتي|الاستلام امتي|delivery date|handover/.test(q)?"delivery":/بروشور|ماتريال|مواد تسويقيه|brochure|materials/.test(q)?"materials":/انظمه السداد|نظم السداد|خطط السداد|انظمه الدفع|payment plans|payment options/.test(q)?"plans":/عدد الوحدات|كام وحده|متاح كام|مساحات المتاح|اسعار المتاح|available units|availability/.test(q)?"availability":/تفاصيل المشروع|معلومات عن|مميزات المشروع|مميزات |تفاصيل |عرفني عن|كل حاجه عن|project details|tell me about|project overview/.test(q)?"overview":null;
 if(!kind)return null;
 const hits=projects.filter(p=>[normalizeQuery(p.name),...(aliases[p.id]||[])].some(a=>(" "+q+" ").includes(" "+a+" ")));
 return {kind,projectId:hits.length===1?hits[0].id:hits.length>1?"":projects.some(p=>p.id===context)?context:""};
}
export function factAnswer(project:BudgetProject,kind:FactKind,units:BudgetUnit[]|null,ar:boolean){
 const t=(en:string,a:string)=>ar?a:en,nf=new Intl.NumberFormat(ar?"ar-EG":"en-EG",{maximumFractionDigits:2});
 const lines=[project.name+" · "+(ar?brandFor(project.id).ar:brandFor(project.id).en)];
 if(kind==="location"||kind==="delivery"){
 lines.push(kind==="location"?t("I don't have a verified address or map pin in the connected project data. The original project materials are available below.","اللوكيشن الدقيق مش متسجل عندي كبيانات معتمدة حاليًا. تقدر تراجع الماتريال الأصلية من الزر تحت."):t("A confirmed project handover date is not recorded in the connected project data. Payment plan delivery months are financial terms, not a verified handover date.","ميعاد الاستلام الفعلي مش متسجل عندي كبيانات معتمدة حاليًا. مدة الاستلام في بعض خطط الدفع مش بديل عن تأكيد موعد التسليم الفعلي."));
 return lines.join("\n");
 }
 if(kind==="materials"){lines.push(t("Open the original project marketing library below.","تقدر تفتح مكتبة الماتريال الأصلية للمشروع من الزر تحت."));return lines.join("\n");}
 if(kind==="overview"||kind==="availability"){
 if(units===null)lines.push(t("Live inventory could not be verified.","تعذر التحقق من الإتاحات المباشرة."));
 else{
 const s=projectSummary(units);lines.push(t("Available units: ","عدد الوحدات المتاحة: ")+nf.format(s.available));
 if(s.area)lines.push(t("Available areas: ","مساحات المتاح: ")+s.area.map(x=>nf.format(x)).join(" – ")+" m²");
 if(s.price)lines.push(t("Available list prices: ","أسعار المتاح: ")+s.price.map(x=>nf.format(x)).join(" – ")+" "+t("EGP","جنيه"));
 for(const [type,count] of s.types.slice(0,12))lines.push((type||t("Unspecified","غير محدد"))+": "+nf.format(count));
 }
 }
 if(kind==="plans"||kind==="overview"){
 lines.push(t("Current configured payment plans (subject to unit eligibility):","أنظمة السداد الحالية (حسب صلاحية الخطة للوحدة):"));
 for(const p of project.paymentPlans.slice(0,12))lines.push("• "+p.name+" — "+p.downPaymentPct+"% "+t("down","مقدم")+" · "+formatTerm(p.months,ar)+" · "+(p.installmentIntervalMonths===3?t("quarterly","ربع سنوي"):t("monthly","شهري")));
 if(!project.paymentPlans.length)lines.push(t("No plans configured.","لا توجد أنظمة مسجلة."));
 if(project.id==="cairo-plaza")lines.push(t("The 80-month term applies only to first-floor shops, offices, clinics and restaurants.","نظام الـ80 شهر لمحلات الدور الأول والمكاتب والعيادات والمطاعم فقط."));
 }
 return lines.join("\n");
}
