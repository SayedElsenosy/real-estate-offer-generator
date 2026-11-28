import { createHash, timingSafeEqual } from "node:crypto";
import Decimal from "decimal.js";
import { db } from "@/lib/db";
import { getLiveInventory,isAvailable,type InventoryUnit } from "@/lib/sheets";
import { schedulesFor } from "@/lib/render-offer";
import { validIsoDate } from "@/lib/payment";
const floors:Record<string,string>={"-1":"basement","0":"ground","1":"first","2":"second","3":"third","4":"fourth","5":"fifth","6":"sixth"};
const types:Record<string,string>={retail:"shop",showroom:"showroom",office:"office",clinic:"clinic","food and beverage":"restaurant"};
const kinds={DOWN_PAYMENT:"down_payment",INSTALLMENT:"installment",DELIVERY:"delivery",MAINTENANCE:"maintenance"} as const;
export const sha=(x:unknown)=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
export function authorized(req:Request){
 const secret=process.env.BROKER_API_TOKEN;
 if(!secret||secret.length<32)return false;
 const received=req.headers.get("authorization")||"";
 const expected="Bearer "+secret;
 return Buffer.byteLength(received)===Buffer.byteLength(expected)&&timingSafeEqual(Buffer.from(received),Buffer.from(expected));
}
export function issueDate(raw:string){
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 const get=(t:string)=>parts.find(p=>p.type===t)?.value;
 if(!validIsoDate(raw)||raw!==get("year")+"-"+get("month")+"-"+get("day"))throw Error("Only current Cairo date allowed");
 return new Date(raw+"T12:00:00Z");
}
const decimal=(s:string)=>new Decimal(s.replace(/[,\s]/g,""));
function minor(n:Decimal){const v=n.mul(100).toDecimalPlaces(0,Decimal.ROUND_HALF_UP).toNumber();if(!Number.isSafeInteger(v)||v<0)throw Error("Invalid money");return v;}
export function normalized(unit:InventoryUnit,planId:string,schedule:ReturnType<typeof schedulesFor>[number]){
 const d=unit.brokerDetails;if(!d||!isAvailable(unit.status))throw Error("Unavailable");
 const floor=floors[unit.floor.trim()],type=types[d.type.trim().toLowerCase()];
 const area=decimal(unit.area),rate=decimal(d.rate).mul(1000),outArea=d.outdoorArea?decimal(d.outdoorArea):new Decimal(0),outRate=d.outdoorRate?decimal(d.outdoorRate).mul(1000):new Decimal(0),total=decimal(unit.price);
 if(!floor||!type||!area.gt(0)||!rate.gt(0)||outArea.lt(0)||outRate.lt(0)||outArea.gt(0)!==outRate.gt(0)||area.mul(rate).plus(outArea.mul(outRate)).minus(total).abs().gt("0.02"))throw Error("Unverified inventory price");
 const payments=schedule.rows.map(r=>({kind:kinds[r.type],amountMinor:minor(decimal(r.amount)),dueDate:r.due})).filter(r=>r.amountMinor>0);
 const totalMinor=minor(total);
 if(payments.filter(r=>r.kind!=="maintenance").reduce((sum,r)=>sum+r.amountMinor,0)!==totalMinor)throw Error("Schedule mismatch");
 const revision=sha({unit,planId,schedule});
 return {project:"cairo-plaza",code:unit.code,revision,floor,type,area:area.toNumber(),pricePerMeterMinor:minor(rate),totalMinor,outdoorArea:outArea.gt(0)?outArea.toNumber():null,outdoorPricePerMeterMinor:outArea.gt(0)?minor(outRate):null,plan:{id:planId,payments}};
}
export async function loadBroker(date:Date){
 const email=process.env.BROKER_INVENTORY_EMAIL,planId=process.env.BROKER_PAYMENT_PLAN_ID;
 if(!email||!planId)throw Error("Broker service not configured");
 const user=await db().user.findUnique({where:{email},select:{id:true}});
 const project=await db().project.findUnique({where:{id:"cairo-plaza"},include:{floorPlans:true}});
 const plan=await db().paymentPlan.findFirst({where:{id:planId,projectId:"cairo-plaza"}});
 if(!user||!project?.spreadsheetId||!plan)throw Error("Broker service unavailable");
 const units=await getLiveInventory(user.id,project.spreadsheetId,project.sheetRange,project.name,true);
 const entries=units.flatMap(unit=>{try{const schedules=schedulesFor(unit,[plan],date);return [{unit,schedules,snapshot:normalized(unit,plan.id,schedules[0])}]}catch{return []}});
 return {project,units,entries};
}
