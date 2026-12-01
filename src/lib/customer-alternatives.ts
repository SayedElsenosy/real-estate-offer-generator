import {customerUnit} from "@/lib/customer-offer";
import {readOfferPlans} from "@/lib/public-data";
import {isUnitPlanEligible} from "@/lib/unit-plan-eligibility";
import {brokerSchedule} from "@/lib/broker-calculation";
import {calculateVidaWorkbookSchedule,isVidaWorkbookPlanId} from "@/lib/vida-payments";
import {rankAlternatives} from "@/lib/alternative-ranking";
import type {LinkInput} from "@/lib/customer-link-token";
export async function customerAlternatives(input:LinkInput,owner:string){
 const d=await customerUnit(input,owner);
 // No public inventory browsing. Only unavailable, uniquely identified original units.
 if(d.available||!d.unit)return {alternatives:[],lastReadAt:d.lastReadAt};
 const ranked=rankAlternatives(d.unit,d.units);
 if(!ranked.length)return {alternatives:[],lastReadAt:d.lastReadAt};
 const plans=await readOfferPlans(input.projectId,input.planIds),date=new Date();
 const alternatives=[];
 for(const u of ranked.slice(0,30)){
  const options=plans.filter(p=>isUnitPlanEligible(input.projectId,u,p)).flatMap(p=>{try{
   const s=input.projectId==="vida"&&isVidaWorkbookPlanId(p.id)?calculateVidaWorkbookSchedule(u.price,p.id,date):brokerSchedule(u,p,date);
   const amounts=s.rows.filter(r=>r.type==="INSTALLMENT").map(r=>Number(r.amount));
   return [{id:p.id,name:p.name,price:s.totalPrice,down:s.downPayment,secondDown:s.secondDownPayment,secondOffset:s.secondDownOffsetMonths,maintenance:s.maintenance,months:s.durationMonths,interval:s.installmentIntervalMonths,minInstallment:amounts.length?Math.min(...amounts):null,maxInstallment:amounts.length?Math.max(...amounts):null,deliveryDate:s.deliveryDate}];
  }catch{return [];}});
  if(!options.length)continue;
  alternatives.push({code:u.code,floor:u.floor,area:u.area,type:u.type||"",options});
  if(alternatives.length===3)break;
 }
 return {alternatives,lastReadAt:d.lastReadAt};
}
