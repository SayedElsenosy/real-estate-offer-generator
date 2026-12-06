import Decimal from "decimal.js";
import {brokerHash,brokerSchedule} from "@/lib/broker-calculation";
import {isAvailable} from "@/lib/availability";
import type {InventoryUnit} from "@/lib/sheets";
import type {readOfferPlans} from "@/lib/public-data";
import {calculateVidaWorkbookSchedule,isVidaWorkbookPlanId} from "@/lib/vida-payments";
type Plan=Awaited<ReturnType<typeof readOfferPlans>>[number];
export function catalogSchedule(projectId:string,unit:InventoryUnit,plan:Plan,date:Date){
 return projectId==="vida"&&isVidaWorkbookPlanId(plan.id)
  ?calculateVidaWorkbookSchedule(unit.price,plan.id,date):brokerSchedule(unit,plan,date);
}
export function catalogNumber(raw:string){
 const value=raw.replace(/[,\s]/g,"");
 if(!/^\d+(?:\.\d+)?$/.test(value))throw Error("Unverified inventory value");
 const n=new Decimal(value);if(!n.isFinite()||!n.gt(0)||n.gt("90071992547409"))throw Error("Unverified inventory value");
 return n;
}
export function catalogUnit(unit:InventoryUnit){
 const code=unit.code.trim(),floor=unit.floor;
 if(!code||!floor.trim()||code.length>120||floor.length>120||/[\p{Cc}\p{Cf}]/u.test(code+floor)||!isAvailable(unit.status))
  throw Error("Unverified catalog unit");
 return {code,floor,area:catalogNumber(unit.area).toNumber()};
}
export async function catalogSnapshot(projectId:string,projectName:string,unit:InventoryUnit,plan:Plan,date:Date,s:ReturnType<typeof catalogSchedule>){
 const u=catalogUnit(unit), total=catalogNumber(s.totalPrice);
 const amounts=s.rows.filter(row=>row.type!=="MAINTENANCE").map(row=>new Decimal(row.amount));
 if(amounts.some(n=>!n.isFinite()||n.lt(0))||!amounts.reduce((a,n)=>a.plus(n),new Decimal(0)).eq(total))
  throw Error("Catalog payment schedule mismatch");
 const snapshot={project:projectId,projectName,...u,type:unit.type||null,listPrice:catalogNumber(unit.price).toFixed(2),totalPrice:total.toFixed(2),
  plan:{id:plan.id,months:s.durationMonths,name:s.name,interval:s.installmentIntervalMonths,downPayment:s.downPayment},
  date:date.toISOString().slice(0,10),schedule:s};
 return {snapshot,snapshotHash:await brokerHash(snapshot)};
}
