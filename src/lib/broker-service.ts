import Decimal from "decimal.js";
import {verifyBrokerIdentity} from "@/lib/broker-oidc";
import {verifySenderToken} from "@/lib/broker-sender-token";
import {sharedOwnerEmail} from "@/lib/shared-access";
export const brokerPlanId=()=>process.env.BROKER_PAYMENT_PLAN_ID || "cmvrahsna000008jxdbj1ue3t";
import {calculateSchedule,validIsoDate} from "@/lib/payment";
import {isAvailable,type InventoryUnit} from "@/lib/sheets";
import {readSharedOwner,readOfferPlans,readPublicProject,readBrokerPlans} from "@/lib/public-data";
import {getRecentInventory} from "@/lib/inventory-cache";
type Plan=Awaited<ReturnType<typeof readOfferPlans>>[number];
export function brokerSchedule(unit:InventoryUnit,plan:Plan,date:Date){
 return calculateSchedule(unit.price, {
      name: plan.name, downPaymentPct: plan.downPaymentPct.toString(), months: plan.months,
      maintenancePct: plan.maintenancePct.toString(), startOffsetMonths: plan.startOffsetMonths,
      installmentIntervalMonths: plan.installmentIntervalMonths===3?3:1,
      discountPct:plan.discountPct.toString(),secondDownPaymentPct:plan.secondDownPaymentPct.toString(),
      secondDownOffsetMonths:plan.secondDownOffsetMonths,quarterlyEndAtTerm:plan.quarterlyEndAtTerm,
      ordinaryInstallmentRebate:plan.ordinaryInstallmentRebate.toString(),
      deliveryMonths: plan.deliveryMonths ?? undefined,
      deliveryCollectionEnabled: plan.deliveryCollectionEnabled,
      deliveryCollectionPct: plan.deliveryCollectionPct.toString()
    }, date );
}
const floors:Record<string,string>={"-1":"basement","0":"ground","1":"first","2":"second","3":"third","4":"fourth","5":"fifth","6":"sixth"};
const types:Record<string,string>={retail:"shop",showroom:"showroom",office:"office",clinic:"clinic","food and beverage":"restaurant"};
const norm=(v:string)=>v.normalize("NFKC").toLowerCase().replace(/[^a-z0-9]/g,"");
const decimal=(v:string)=>{const d=new Decimal(v.replace(/[,\s]/g,""));if(!d.isFinite())throw Error("Invalid numeric field");return d;};
function field(u:InventoryUnit,key:string,optional=false){
 const hits=(u.sourceHeaders||[]).flatMap((h,i)=>norm(h)===norm(key)?[i]:[]);
 if(hits.length!==1)throw Error("Missing/ambiguous price column");
 const value=u.sourceCells?.[hits[0]]?.trim();if(optional&&(!value||/^[-–—]+$/.test(value)))return new Decimal(0);if(!value)throw Error("Empty price column");return decimal(value);
}
const minor=(d:Decimal)=>{const n=d.mul(100).toDecimalPlaces(0,Decimal.ROUND_HALF_UP).toNumber();if(!Number.isSafeInteger(n)||n<0)throw Error("Invalid money");return n;};
export async function brokerHash(value:unknown){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(value)));return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");}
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
export async function brokerSnapshot(unit:InventoryUnit,plan:Plan,s:ReturnType<typeof brokerSchedule>){
 if(!isAvailable(unit.status)||!unit.code)throw Error("Unavailable");
 const rawFloor=unit.floor.trim(),rawType=(unit.type||"").trim().toLowerCase();
 if(!Object.hasOwn(floors,rawFloor)||!Object.hasOwn(types,rawType))throw Error("Unsupported floor or type");
 const floor=floors[rawFloor],type=types[rawType];
 if(!floor||!type)throw Error("Unsupported floor or type");
 const total=decimal(unit.price),area=decimal(unit.area),rawRate=field(unit,"Price per sqm");
 const outArea=field(unit,"Out Area",true),rawOutRate=field(unit,"Price per sqm ( Out area )",true);
 if(!area.gt(0)||!rawRate.gt(0)||outArea.lt(0)||rawOutRate.lt(0)||outArea.gt(0)!==rawOutRate.gt(0))throw Error("Incomplete prices");
 const raw=area.mul(rawRate).plus(outArea.mul(rawOutRate));
 const scale=[1000,1].find(x=>raw.mul(x).minus(total).abs().lte("1"));if(!scale)throw Error("Unreconciled unit total");
 const rate=rawRate.mul(scale),outRate=rawOutRate.mul(scale);
 if(outArea.gt(0)&&(!unit.foodPricing||minor(decimal(unit.foodPricing.indoorRateEgp))!==minor(rate)||minor(decimal(unit.foodPricing.outdoorRateEgp))!==minor(outRate)))throw Error("Unverified outdoor rates");
 if(minor(decimal(s.totalPrice))!==minor(total))throw Error("Discounted plan unsupported");
 const kinds={DOWN_PAYMENT:"down_payment",SECOND_DOWN_PAYMENT:"other",INSTALLMENT:"installment",MAINTENANCE:"maintenance"} as const;
 const payments=s.rows.map(r=>({kind:kinds[r.type],amountMinor:minor(decimal(r.amount)),dueDate:r.due})).filter(r=>r.amountMinor>0);
 if(payments.filter(r=>r.kind!=="maintenance").reduce((a,r)=>a+r.amountMinor,0)!==minor(total))throw Error("Schedule mismatch");
 const revision=await brokerHash({code:unit.code,floor:unit.floor,type:unit.type,area:unit.area,price:unit.price,rate:rate.toString(),outArea:outArea.toString(),outRate:outRate.toString(),planId:plan.id,schedule:s});
 return {project:"cairo-plaza",code:unit.code,revision,floor,type,area:area.toNumber(),pricePerMeterMinor:minor(rate),totalMinor:minor(total),outdoorArea:outArea.gt(0)?outArea.toNumber():null,outdoorPricePerMeterMinor:outArea.gt(0)?minor(outRate):null,plan:{id:plan.id,payments}};
}
export function eligibleBrokerPlan(plan:Plan){return plan.projectId==="cairo-plaza"&&new Decimal(plan.discountPct.toString()).isZero()&&new Decimal(plan.ordinaryInstallmentRebate.toString()).isZero();}
export async function brokerPlans(){return (await readBrokerPlans()).filter(eligibleBrokerPlan).map(p=>({id:p.id,name:p.name,months:p.months,downPaymentPct:p.downPaymentPct.toString(),installmentIntervalMonths:p.installmentIntervalMonths}));}
export async function brokerInventory(userId:string,date:Date,planId=brokerPlanId()){
 if(!planId)throw Error("Payment plan not configured");
 const [project,plans]=await Promise.all([readPublicProject("cairo-plaza"),readOfferPlans("cairo-plaza",[planId])]);
 if(!project?.spreadsheetId||plans.length!==1||!eligibleBrokerPlan(plans[0]))throw Error("Inventory unavailable");
 const {units}=await getRecentInventory(userId,project.spreadsheetId,project.sheetRange,project.name,true);
 const plan=plans[0];
 const records=await Promise.all(units.filter(u=>isAvailable(u.status)).map(async u=>{try{return {...await brokerSnapshot(u,plan,brokerSchedule(u,plan,date)),status:"AVAILABLE"}}catch{return null}}));
 return records.filter(x=>x!==null);
}
