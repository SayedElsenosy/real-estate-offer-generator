import {inventoryMapState} from "./inventory-map-state.ts";
export type SummaryUnit={status:string;area:string;price:string;type?:string};
export function projectSummary(units:SummaryUnit[]){
 const available=units.filter(u=>inventoryMapState(u.status)==="available");
 const reserved=units.filter(u=>inventoryMapState(u.status)==="reserved").length;
 const num=(v:string)=>{const n=Number(v.replace(/[,\s]/g,""));return Number.isFinite(n)&&n>0?n:null};
 const range=(values:(number|null)[])=>{const valid=values.filter((v):v is number=>v!==null);return valid.length?[Math.min(...valid),Math.max(...valid)]:null;};
 const types=new Map<string,number>();
 for(const u of available){const type=u.type?.trim()||"";types.set(type,(types.get(type)||0)+1);}
 return {total:units.length,available:available.length,reserved,closed:units.length-available.length-reserved,price:range(available.map(u=>num(u.price))),area:range(available.map(u=>num(u.area))),rate:range(available.map(u=>{const p=num(u.price),a=num(u.area);return p!==null&&a!==null?p/a:null;})),types:[...types].sort((a,b)=>b[1]-a[1])};
}