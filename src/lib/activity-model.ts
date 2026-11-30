import {isAvailable} from "./availability.ts";
import {inventoryMapState} from "./inventory-map-state.ts";
import {unitKey} from "./unit-code.ts";
export type StockUnit={code:string;floor:string;status:string;price:string};
export function stockSnapshot(units:StockUnit[]){
 const result:Record<string,{code:string;floor:string;status:string;state:string;available:boolean;price:string|null}>=Object.create(null);
 const counts=new Map<string,number>();
 for(const u of units){const k=JSON.stringify([unitKey(u.code),u.floor]);counts.set(k,(counts.get(k)||0)+1);}
 for(const u of units){const k=JSON.stringify([unitKey(u.code),u.floor]);if(!u.code||!u.floor||counts.get(k)!==1)continue;
 const n=Number(u.price.replace(/[,\s]/g,""));
 result[k]={code:u.code,floor:u.floor,status:u.status,state:inventoryMapState(u.status),available:isAvailable(u.status),price:Number.isFinite(n)&&n>0?n.toFixed(2):null};
 }
 return result;
}
export function budgetBand(v:number|null){return v===null?"unspecified":v<100000?"under-100k":v<500000?"100k-500k":v<1000000?"500k-1m":v<5000000?"1m-5m":"5m+";}
export function areaBand(v:number){return v<50?"under-50":v<100?"50-99":v<150?"100-149":v<200?"150-199":"200+";}
