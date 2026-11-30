import {aiIntent,blankCriteria,type BudgetCriteria} from "./budget-criteria.ts";
export const normalizeQuery=(s:string)=>s.normalize("NFKC").toLowerCase().replace(/[\u064b-\u065f\u0670]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/[؟?!.,،]/g," ").replace(/\s+/g," ").trim();
type Intent={criteria:BudgetCriteria;clarification:string};
/** Only recognize complete, unambiguous short requests. Never drop extra financial constraints. */
export function simpleIntent(text:string):Intent|null{
 const q=normalizeQuery(text).replace(/^(عايز|عاوزه|عاوز|عايزه|محتاج|محتاجه|ابحث عن|دور علي|هاتلي|وريني|i want|show me|find me)\s+/,"");
 const m=/^(محل|محلات|محل تجاري|محلات تجاريه|shop|shops|retail|عياده|عيادات|clinic|clinics|مكتب|مكاتب|office|offices|شقه|شقق|apartment|apartments)(?:\s+(ارضي|الارضي|ground|ground floor|ground-floor|بدروم|basement))?$/.exec(q);
 if(!m)return null;
 const category:BudgetCriteria["category"]=/^(محل|shop|retail)/.test(m[1])?"commercial":/^(عياد|clinic)/.test(m[1])?"clinic":/^(مكتب|مكاتب|office)/.test(m[1])?"office":"residential";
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
