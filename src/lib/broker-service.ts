import {isUnitPlanEligible} from "@/lib/unit-plan-eligibility";
import Decimal from "decimal.js";
import {verifyBrokerIdentity} from "@/lib/broker-oidc";
import {verifySenderToken} from "@/lib/broker-sender-token";
import {sharedOwnerEmail} from "@/lib/shared-access";
export const brokerPlanId=()=>process.env.BROKER_PAYMENT_PLAN_ID || "cmvrahsna000008jxdbj1ue3t";
import {validIsoDate} from "@/lib/payment";
import {isAvailable,type InventoryUnit} from "@/lib/sheets";
import {readSharedOwner,readOfferPlans,readPublicProject,readBrokerPlans} from "@/lib/public-data";
import {getRecentInventory} from "@/lib/inventory-cache";
type Plan=Awaited<ReturnType<typeof readOfferPlans>>[number];
import {brokerSchedule,brokerSnapshot} from "@/lib/broker-calculation";
export {brokerSchedule,brokerSnapshot,brokerHash} from "@/lib/broker-calculation";
export function brokerDate(day:string){
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 const v=(t:string)=>parts.find(x=>x.type===t)?.value;
 if(!validIsoDate(day)||day!==v("year")+"-"+v("month")+"-"+v("day"))throw Error("Date must be today in Cairo");
 return new Date(day+"T12:00:00Z");
}
export async function brokerUser(req:Request){
 const received=req.headers.get("authorization")||"";
 if(!received.startsWith("Bearer ")||received.length>8192)return null;
 const senderRoute=/^\/api\/broker\/v1\/(inventory|plans|offer)\/?$/.test(new URL(req.url).pathname);
 if(!(senderRoute&&await verifySenderToken(received.slice(7)))&&!await verifyBrokerIdentity(received.slice(7)))return null;
 const email=process.env.BROKER_INVENTORY_EMAIL||sharedOwnerEmail();
 return email?readSharedOwner(email):null;
}
export function eligibleBrokerPlan(plan:Plan){return plan.projectId==="cairo-plaza"&&new Decimal(plan.discountPct.toString()).isZero()&&new Decimal(plan.ordinaryInstallmentRebate.toString()).isZero();}
export async function brokerPlans(){return (await readBrokerPlans()).filter(eligibleBrokerPlan).map(p=>({id:p.id,name:p.name,months:p.months,downPaymentPct:p.downPaymentPct.toString(),installmentIntervalMonths:p.installmentIntervalMonths}));}
export async function brokerInventory(userId:string,date:Date,planId=brokerPlanId()){
 if(!planId)throw Error("Payment plan not configured");
 const [project,plans]=await Promise.all([readPublicProject("cairo-plaza"),readOfferPlans("cairo-plaza",[planId])]);
 if(!project?.spreadsheetId||plans.length!==1||!eligibleBrokerPlan(plans[0]))throw Error("Inventory unavailable");
 const {units}=await getRecentInventory(userId,project.spreadsheetId,project.sheetRange,project.name,true);
 const plan=plans[0];
 const records=await Promise.all(units.filter(u=>isAvailable(u.status)&&isUnitPlanEligible("cairo-plaza",u,plan)).map(async u=>{try{return {...await brokerSnapshot(u,plan,brokerSchedule(u,plan,date)),status:"AVAILABLE"}}catch{return null}}));
 return records.filter(x=>x!==null);
}

// Authenticated server-to-server input for Node rendering. Never expose whole source rows.
export async function brokerInventorySource(userId:string,date:Date,planId:string){
 const [project,plans]=await Promise.all([readPublicProject("cairo-plaza"),readOfferPlans("cairo-plaza",[planId])]);
 if(!project?.spreadsheetId||plans.length!==1||!eligibleBrokerPlan(plans[0]))throw Error("Inventory unavailable");
 const {units}=await getRecentInventory(userId,project.spreadsheetId,project.sheetRange,project.name,true);
 const columns=["Price per sqm","Out Area","Price per sqm ( Out area )"];
 const normalize=(v:string)=>v.normalize("NFKC").toLowerCase().replace(/[^a-z0-9]/g,"");
 const mappings=new WeakMap<string[],number[]>();
 const indexesFor=(u:InventoryUnit)=>{
  const headers=u.sourceHeaders||[];let indexes=mappings.get(headers);
  if(!indexes){indexes=columns.map(name=>{const hits=headers.flatMap((h,i)=>normalize(h)===normalize(name)?[i]:[]);return hits.length===1?hits[0]:-1;});mappings.set(headers,indexes);}
  return indexes;
 };
 return {date:date.toISOString().slice(0,10),format:"node-v1",plan:plans[0],units:units.filter(u=>isAvailable(u.status)&&isUnitPlanEligible("cairo-plaza",u,plans[0])&&indexesFor(u).every(i=>i>=0)).map(u=>({
  code:u.code,price:u.price,area:u.area,floor:u.floor,status:u.status,type:u.type,foodPricing:u.foodPricing,
  sourceHeaders:columns,sourceCells:indexesFor(u).map(i=>u.sourceCells?.[i]||"")
 }))};
}
