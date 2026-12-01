import {budgetSchedule,paymentPeaks,type BudgetUnit,type BudgetPlan} from "./budget-search.ts";
import {isUnitPlanEligible} from "./unit-plan-eligibility.ts";
import {isAvailable} from "./availability.ts";
import Decimal from "decimal.js";
export type NegotiationBudget={down:string;payment:string;frequency:1|3};
function cap(value:string):number|null{
 if(!value.trim())return null;
 if(!/^\d+(?:\.\d{1,2})?$/.test(value.trim()))throw Error("Invalid budget");
 const n=new Decimal(value).mul(100).toNumber();
 if(!Number.isSafeInteger(n)||n<0)throw Error("Invalid budget");
 return n;
}
export function evaluateNegotiation(projectId:string,unit:BudgetUnit,plans:BudgetPlan[],budget:NegotiationBudget,date:Date){
 const downCap=cap(budget.down),paymentCap=cap(budget.payment);
 if(!isAvailable(unit.status))return {rows:[],invalid:0};
 let invalid=0;
 const rows=plans.filter(p=>isUnitPlanEligible(projectId,unit,p)).flatMap(plan=>{
  try{
   const schedule=budgetSchedule(projectId,unit,plan,date);
   const peak=paymentPeaks(schedule),payment=budget.frequency===3?peak.quarterly:peak.monthly;
   const down=new Decimal(schedule.downPayment).mul(100).toNumber();
   const downGap=downCap===null?0:Math.max(0,down-downCap);
   const paymentGap=paymentCap===null?0:Math.max(0,payment-paymentCap);
   return [{planId:plan.id,name:plan.name,schedule,downGap,paymentGap,peak:payment,match:downGap===0&&paymentGap===0}];
  }catch{invalid++;return [];}
 });
 rows.sort((a,b)=>Number(b.match)-Number(a.match)||(a.downGap+a.paymentGap)-(b.downGap+b.paymentGap)||a.peak-b.peak||a.planId.localeCompare(b.planId));
 return {rows,invalid};
}
