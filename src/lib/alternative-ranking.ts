import {isAvailable} from "./availability.ts";
import {unitKey} from "./unit-code.ts";
export type AlternativeUnit={code:string;floor:string;area:string;price:string;status:string;type?:string};
const norm=(v:string)=>v.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ");
const number=(v:string)=>{const s=v.replace(/[,\s]/g,"");return /^\d+(?:\.\d+)?$/.test(s)?Number(s):NaN;};
const identity=(u:AlternativeUnit)=>JSON.stringify([unitKey(u.code),u.floor]);
/** Same use, same project (caller supplies one project's inventory), bounded similarity.
 * Never return a duplicate/ambiguous identifier, missing price, or unknown unit type. */
export function rankAlternatives<T extends AlternativeUnit>(original:T,units:T[]){
 const area=number(original.area),price=number(original.price),type=norm(original.type||"");
 if(isAvailable(original.status)||!type||!Number.isFinite(area)||area<=0||!Number.isFinite(price)||price<=0)return [];
 const counts=new Map<string,number>();
 for(const u of units)counts.set(identity(u),(counts.get(identity(u))||0)+1);
 return units.flatMap(u=>{
  if(!u.code||!u.floor||identity(u)===identity(original)||counts.get(identity(u))!==1||!isAvailable(u.status)||norm(u.type||"")!==type)return [];
  const a=number(u.area),p=number(u.price);
  if(!Number.isFinite(a)||a<=0||!Number.isFinite(p)||p<=0)return [];
  const areaDiff=Math.abs(a-area)/area,priceDiff=Math.abs(p-price)/price;
  if(areaDiff>0.25||priceDiff>0.25)return [];
  return [{unit:u,score:areaDiff+priceDiff+(u.floor===original.floor?0:0.05)}];
 }).sort((a,b)=>a.score-b.score||a.unit.code.localeCompare(b.unit.code)||a.unit.floor.localeCompare(b.unit.floor)).map(r=>r.unit);
}
