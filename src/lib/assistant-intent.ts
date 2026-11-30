import {z} from "zod";
import {aiIntent,blankCriteria,budgetFields,budgetCriteria,type BudgetCriteria} from "./budget-criteria.ts";
export const normalizeQuery=(s:string)=>s.normalize("NFKC").toLowerCase().replace(/[\u064b-\u065f\u0670]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/[؟?!.,،]/g," ").replace(/\s+/g," ").trim();
type Intent={criteria:BudgetCriteria;clarification:string};
/** Only recognize complete, unambiguous short requests. Never drop extra financial constraints. */
export function simpleIntent(text:string):Intent|null{
 const q=normalizeQuery(text).replace(/^(عايز|عاوزه|عاوز|عايزه|محتاج|محتاجه|ابحث عن|دور علي|هاتلي|وريني|i want|show me|find me)\s+/,"");
 const m=/^(محل|محلات|محل تجاري|محلات تجاريه|shop|shops|retail|عياده|عيادات|clinic|clinics|مكتب|مكاتب|office|offices|شقه|شقق|apartment|apartments|دوبلكس|duplex|فيلا|فلل|villa|villas|سكني|residential|تجاري|commercial|اداري|طبي)(?:\s+(ارضي|الارضي|ground|ground floor|ground-floor|بدروم|basement))?$/.exec(q);
 if(!m)return null;
 const category:BudgetCriteria["category"]=/^(محل|shop|retail|تجاري|commercial)/.test(m[1])?"commercial":/^(عياد|clinic|طبي)/.test(m[1])?"clinic":/^(مكتب|مكاتب|office|اداري)/.test(m[1])?"office":/^(شقه|شقق|apartment)/.test(m[1])?"apartment":/^(دوبلكس|duplex)/.test(m[1])?"duplex":/^(فيلا|فلل|villa)/.test(m[1])?"villa":"residential";
 const floor=!m[2]?"":/بدروم|basement/.test(m[2])?"basement":"ground";
 return {criteria:{...blankCriteria,projectIds:[],category,floor,frequency:"any",sort:"payment"},clarification:""};
}
/** Normalize only a non-financial, unsupported sort default; validate all financial fields strictly. */
export function parseAssistantOutput(raw:string){
 const clean=raw.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,"").replace(/\s*\x60\x60\x60$/,"");
 const b=JSON.parse(clean);
 if(b&&typeof b==="object"&&b.criteria&&typeof b.criteria==="object"&&(b.criteria.sort==="any"||b.criteria.sort==="default"||b.criteria.sort===""))b.criteria.sort="payment";
 return aiIntent.safeParse(b);
}

export function hasSearchCriteria(c:BudgetCriteria){
 return !!(c.projectIds.length||c.category!=="all"||c.floor||c.maxDown!==null||c.maxPayment!==null||c.maxPrice!==null||c.minArea!==null||c.maxArea!==null||c.minYears!==null||c.frequency!=="any"||c.sort==="longest");
}
const updatesSchema=z.object({updates:budgetFields.partial(),action:z.enum(["search","clarify","chat"]),clarification:z.string().max(500)}).strict();
const arabicDigits=(s:string)=>s.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)>1775?c.charCodeAt(0)-1776:c.charCodeAt(0)-1632)).replace(/٫/g,".").replace(/٬/g,",");
const amountPattern="([0-9]+(?:[.,][0-9]+)*)\\s*(الف|الاف|مليون|ملايين|k|m)?";
function amount(raw:string,scale:string|undefined){
 const v=Number(raw.replace(/,/g,""))*(scale==="الف"||scale==="الاف"||scale==="k"?1000:scale==="مليون"||scale==="ملايين"||scale==="m"?1000000:1);
 return Number.isFinite(v)&&v>=0&&v<=1e12?v:null;
}
export function followupIntent(text:string,previous:BudgetCriteria|null,projects:{id:string;name:string}[]=[]):Intent|null{
 if(!previous)return simpleIntent(text);
 const q=normalizeQuery(arabicDigits(text).replace(/\./g,"٫")).replace(/٫/g,".").replace(/^(?:اه|ايوه|تمام|طيب|طب)\s+/,"");
 const base={...previous};
 const result=(patch:Partial<BudgetCriteria>):Intent|null=>{
 const p=budgetCriteria.safeParse({...base,...patch});return p.success?{criteria:p.data,clarification:""}:null;
 };
 const floor=/^(?:(?:لا|لاء)\s+)?(?:(?:انا\s+)?(?:قولتلك|قلتلك|عايز|عاوزه|خليها|خليه|خلي|الدور)\s+)?(ارضي|الارضي|ground|ground floor|بدروم|basement)$/.exec(q);
 if(floor)return result({floor:/بدروم|basement/.test(floor[1])?"basement":"ground"});
 if(/^(كل الادوار|اي دور|all floors)$/.test(q))return result({floor:""});
 if(/^(كل المشاريع|اي مشروع|all projects)$/.test(q))return result({projectIds:[]});
 if(/^(كل الانشطه|كل الانواع|اي نشاط|all activities)$/.test(q))return result({category:"all"});
 const project=/^(?:(?:خليها في|خليه في|خلي في|في|بس في|داخل|only in|in)\s+)?(.+)$/.exec(q);
 if(project){
 const aliases:Record<string,string[]>={"cairo-plaza":["كايرو بلازا","القاهره بلازا","قاهره بلازا"],kawn:["كاون","كون"],vida:["فيدا","ڤيدا"],aqmar:["اقمار"],nasa:["ناسا"]};
 const matches=projects.filter(p=>[normalizeQuery(p.name),normalizeQuery(p.id),...(aliases[p.id]||[])].includes(project[1]));
 if(matches.length===1)return result({projectIds:[matches[0].id]});
 }
 const pay=new RegExp("^(?:اقصي |اقصى |حد اقصي |حد اقصى |حد القسط |القسط |قسط |الحد الاقصي للقسط )?"+amountPattern+"\\s*(?:جنيه|egp)?\\s*(في الشهر|كل شهر|شهريا|شهري|monthly|ربع سنوي|كل 3 شهور|كل ثلاث شهور|quarterly)$").exec(q);
 if(pay){const v=amount(pay[1],pay[2]);if(v===null)return null;return result({maxPayment:v,frequency:/ربع|3 شهور|ثلاث شهور|quarterly/.test(pay[3])?"quarterly":"monthly"});}
 const down=new RegExp("^(?:المقدم|مقدم|اقصي مقدم)\\s+"+amountPattern+"\\s*(?:جنيه|egp)?$").exec(q);
 if(down){const v=amount(down[1],down[2]);return v===null?null:result({maxDown:v});}
 const shorthand=new RegExp("^(?:لو|خليه|خليها|خلي القسط|القسط|قسط)\\s+"+amountPattern+"\\s*(جنيه|egp)?$").exec(q);
 if(shorthand&&previous.maxPayment!==null&&previous.frequency!=="any"){
 let v=amount(shorthand[1],shorthand[2]);if(v===null)return null;
 // A bare shorthand like "طيب لو 100" follows an established thousands-scale monthly cap.
 if(!shorthand[2]&&!shorthand[3]&&v>0&&v<1000&&previous.maxPayment>=1000&&previous.maxPayment%1000===0)v*=1000;
 return result({maxPayment:v});
 }
 const direct=simpleIntent(text);
 if(direct)return result({category:direct.criteria.category,...(direct.criteria.floor?{floor:direct.criteria.floor}:{})});
 return null;
}
/** Model returns only explicitly requested changes. The app, not the model, owns the criteria. */
export function applyAssistantUpdate(raw:string,previous:BudgetCriteria|null,text:string){
 try{
 const b=JSON.parse(raw.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,"").replace(/\s*\x60\x60\x60$/,""));
 if(b?.updates&&(b.updates.sort==="any"||b.updates.sort==="default"))delete b.updates.sort;
 const parsed=updatesSchema.safeParse(b);
 if(!parsed.success)return null;
 const {action,clarification}=parsed.data,updates={...parsed.data.updates};
 const base=previous||blankCriteria,q=normalizeQuery(text);
 // Never let an accidental default in a follow-up erase an existing constraint.
 const explicitClear=/كل (المشاريع|الادوار|الانواع|الانشطه)|اي (مشروع|دور|نشاط|نوع)|بدون|من غير|الغي|الغاء|شيل|مش مهم|مش فارق|remove|any |all |no limit|reset/.test(q);
 if(previous&&!explicitClear){
 for(const key of Object.keys(updates) as (keyof BudgetCriteria)[]){
 const value=updates[key];
 if(value===null||value===""||value==="all"||value==="any"||Array.isArray(value)&&!value.length)delete updates[key];
 }
 // For a financial-only follow-up, do not let the model change project, category or floor.
 if(/قسط|مقدم|ميزانيه|سعر|payment|budget|price|down|^(طيب |طب )?لو [0-9٠-٩]/.test(q)){
 if(!/محل|تجاري|عياد|طبي|مكتب|اداري|شقه|سكني|فيلا|دوبلكس|فلل|shop|retail|clinic|office|apartment|duplex|villa/.test(q))delete updates.category;
 if(!/ارضي|بدروم|دور|ground|floor|basement/.test(q))delete updates.floor;
 if(!/كايرو|القاهره|كاون|كون|فيدا|ڤيدا|اقمار|ناسا|cairo|kawn|vida|aqmar|nasa|مشروع/.test(q))delete updates.projectIds;
 }
 }
 const merged=budgetCriteria.safeParse({...base,...updates});
 if(!merged.success)return null;
 if(action==="chat")return {criteria:base,clarification:clarification||"Please describe the property you need."};
 if(action==="clarify")return clarification?{criteria:merged.data,clarification}:null;
 if(!hasSearchCriteria(merged.data))return null;
 return {criteria:merged.data,clarification:""};
 }catch{return null;}
}
export function formatTerm(months:number,ar:boolean){
 const y=Math.floor(months/12),m=months%12;
 if(!ar)return [y?y+" "+(y===1?"year":"years"):"",m?m+" "+(m===1?"month":"months"):""].filter(Boolean).join(" "+ "and"+" ")||"0 months";
 const year=y===1?"سنة":y===2?"سنتين":y>2&&y<=10?y+" سنوات":y?y+" سنة":"";
 const month=m===1?"شهر":m===2?"شهرين":m>2&&m<=10?m+" شهور":m?m+" شهر":"";
 return [year,month].filter(Boolean).join(" و")||"0 شهر";
}
