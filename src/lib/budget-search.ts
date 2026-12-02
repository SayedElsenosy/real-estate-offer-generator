import {isRafiqPlanEligible} from "./unit-plan-eligibility.ts";
import {matchesProject} from "./project-search-scope.ts";
import {calculateSchedule} from "./payment.ts";
import {calculateVidaWorkbookSchedule,isVidaWorkbookPlanId} from "./vida-payments.ts";
import {isAvailable} from "./availability.ts";
import type {BudgetCriteria} from "./budget-criteria.ts";
export type BudgetPlan={id:string;name:string;downPaymentPct:string;maintenancePct:string;months:number;startOffsetMonths:number;installmentIntervalMonths?:number;discountPct?:string;secondDownPaymentPct?:string;secondDownOffsetMonths?:number;quarterlyEndAtTerm?:boolean;ordinaryInstallmentRebate?:string;deliveryMonths?:number|null;deliveryCollectionPct?:string;deliveryCollectionEnabled?:boolean};
export type BudgetProject={id:string;name:string;paymentPlans:BudgetPlan[]};
export type BudgetUnit={code:string;floor:string;area:string;price:string;status:string;type?:string};
const n=(x:string)=>Number(x.replace(/[,\s]/g,""));
const cents=(x:string)=>Math.round(n(x)*100);
const norm=(x:string)=>x.normalize("NFKC").toLowerCase().trim().replace(/[\u064b-\u065f]/g,"").replace(/\s+/g," ");
export function categoryMatches(type:string|undefined,category:BudgetCriteria["category"]){
 if(category==="all")return true;
 const k=norm(type||"");
 const categories:Record<string,string[]>={apartment:["apartment","apartments","شقة","شقه","شقق"],duplex:["duplex","دوبلكس"],villa:["villa","villa roof","terace villa","terrace villa","فيلا","فلل"],commercial:["retail","shop","shops","commercial","commercail","showroom","food and beverage","restaurant","restaurants","pharmacy","hyper market","huper market","hypermarket","تجاري","محل","محلات","صيدلية","مطعم"],office:["office","offices","admin","administrative","sky office","إداري","اداري","مكتب","مكاتب"],clinic:["clinic","clinics","medical","طبي","عيادة","عيادات"],residential:["apartment","apartments","duplex","penthouse","family house tarrace","family house roof","villa roof","terace villa","villa","townhouse","studio","سكني","شقة","دوبلكس","فيلا"]};
 return categories[category].includes(k);
}
export function floorMatches(floor:string,query:string){
 const k=norm(floor),q=norm(query);
 if(!q)return true;
 if(["ground","أرضي","ارضي","الأرضي","الارضي"].includes(q))return /^(0|00-ground|ground|أرضي|ارضي)$/.test(k);
 if(["basement","بدروم"].includes(q))return ["-1","basement","بدروم"].includes(k);
 return k===q;
}
export function budgetSchedule(projectId:string,u:BudgetUnit,p:BudgetPlan,date:Date){
 return projectId==="vida"&&isVidaWorkbookPlanId(p.id)?calculateVidaWorkbookSchedule(u.price,p.id,date):calculateSchedule(u.price,{
 name:p.name,downPaymentPct:p.downPaymentPct,months:p.months,maintenancePct:p.maintenancePct,startOffsetMonths:p.startOffsetMonths,
 installmentIntervalMonths:p.installmentIntervalMonths===3?3:1,discountPct:p.discountPct||"0",secondDownPaymentPct:p.secondDownPaymentPct||"0",
 secondDownOffsetMonths:p.secondDownOffsetMonths||0,quarterlyEndAtTerm:!!p.quarterlyEndAtTerm,ordinaryInstallmentRebate:p.ordinaryInstallmentRebate||"0",
 deliveryMonths:p.deliveryMonths??undefined,deliveryCollectionEnabled:p.deliveryCollectionEnabled,deliveryCollectionPct:p.deliveryCollectionPct
 },date);
}
type Schedule=ReturnType<typeof budgetSchedule>;
export function paymentPeaks(s:Schedule){
 const months=new Map<number,number>();
 for(const r of s.rows){if(r.type!=="INSTALLMENT"&&r.type!=="SECOND_DOWN_PAYMENT")continue;
 const [y,m]=r.due.split("-").map(Number),amount=cents(r.amount);
 if(!Number.isInteger(y)||!Number.isInteger(m)||m<1||m>12||!Number.isSafeInteger(amount)||amount<0)throw Error("Invalid payment row");
 const key=y*12+m;months.set(key,(months.get(key)||0)+amount);
 }
 let monthly=0,quarterly=0;
 for(const [key,amount] of months){monthly=Math.max(monthly,amount);quarterly=Math.max(quarterly,amount+(months.get(key+1)||0)+(months.get(key+2)||0));}
 return {monthly,quarterly};
}
export type BudgetMatch={projectId:string;projectName:string;code:string;floor:string;area:string;type?:string;planId:string;planName:string;price:string;listPrice:string;down:string;maintenance:string;secondDown:string;months:number;interval:number;peakPayment:number;budgetPayment:number;equivalent:boolean;lastReadAt:number};
export function searchProject(project:BudgetProject,units:BudgetUnit[],c:BudgetCriteria,date:Date,lastReadAt:number,source:"manual"|"rafiq"="manual"){
 const results:BudgetMatch[]=[];let invalid=0;
 if(!matchesProject(project.id,c))return {results,invalid};
 const counts=new Map<string,number>();
 for(const u of units){const key=u.code.normalize("NFKC").trim().toUpperCase()+"|"+u.floor;counts.set(key,(counts.get(key)||0)+1);}
 for(const u of units){
 if(!isAvailable(u.status)||!u.code||!u.floor||!categoryMatches(u.type,c.category)||!floorMatches(u.floor,c.floor))continue;
 if(counts.get(u.code.normalize("NFKC").trim().toUpperCase()+"|"+u.floor)!==1){invalid++;continue;}
 const area=n(u.area);if(!Number.isFinite(area)||area<=0||!Number.isFinite(n(u.price))||n(u.price)<=0){invalid++;continue;}
 if(c.minArea!==null&&area<c.minArea||c.maxArea!==null&&area>c.maxArea)continue;
 for(const p of project.paymentPlans){
 if(source==="rafiq"&&!isRafiqPlanEligible(project.id,u,p))continue;
 const interval=p.installmentIntervalMonths===3?3:1,desired=c.frequency==="quarterly"?3:1;
 if(c.frequency!=="any"&&!c.equivalent&&interval!==desired||c.minYears!==null&&p.months<c.minYears*12)continue;
 try{
 const s=budgetSchedule(project.id,u,p,date),peaks=paymentPeaks(s);
 const cost=desired===3?peaks.quarterly:interval===3?Math.ceil(peaks.quarterly/3):peaks.monthly;
 if(c.maxDown!==null&&cents(s.downPayment)>Math.floor(c.maxDown*100+.00001)||c.maxPayment!==null&&cost>Math.floor(c.maxPayment*100+.00001)||c.maxPrice!==null&&cents(s.totalPrice)>Math.floor(c.maxPrice*100+.00001))continue;
 results.push({projectId:project.id,projectName:project.name,code:u.code,floor:u.floor,area:u.area,type:u.type,planId:p.id,planName:p.name,price:s.totalPrice,listPrice:s.originalPrice,down:s.downPayment,maintenance:s.maintenance,secondDown:s.secondDownPayment,months:s.durationMonths,interval:s.installmentIntervalMonths,peakPayment:(interval===3?peaks.quarterly:peaks.monthly)/100,budgetPayment:cost/100,equivalent:c.frequency!=="any"&&interval!==desired,lastReadAt});
 }catch{invalid++;}
 }
 }
 return {results,invalid};
}
export function sortMatches(rows:BudgetMatch[],sort:BudgetCriteria["sort"]){
 return [...rows].sort((a,b)=>(sort==="longest"?b.months-a.months:sort==="down"?n(a.down)-n(b.down):sort==="price"?n(a.price)-n(b.price):a.budgetPayment-b.budgetPayment)||a.budgetPayment-b.budgetPayment||n(a.down)-n(b.down)||a.code.localeCompare(b.code));
}
