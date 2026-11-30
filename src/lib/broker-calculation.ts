import {isUnitPlanEligible} from "@/lib/unit-plan-eligibility";
import Decimal from "decimal.js";
import {calculateSchedule} from "@/lib/payment";
import {isAvailable} from "@/lib/availability";
import type {InventoryUnit} from "@/lib/sheets";
import type {readOfferPlans} from "@/lib/public-data";
type Plan=Awaited<ReturnType<typeof readOfferPlans>>[number];
export function brokerSchedule(unit:InventoryUnit,plan:Plan,date:Date){
 if(!isUnitPlanEligible(plan.projectId,unit,plan))throw Error("Payment plan is not eligible for this unit");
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
