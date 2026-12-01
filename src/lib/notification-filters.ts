import {unitKey} from "./unit-code.ts";
export type Follow={project:string;unit:string;floor:string};
type Event={id:string;project_id:string;kind:string;unit_code:string;floor:string;old_value:string|null;new_value:string|null};
export const followKey=(f:Follow)=>JSON.stringify([f.project,unitKey(f.unit),f.floor]);
export function normalizeFollows(raw:unknown):Follow[]{
 if(!Array.isArray(raw))return [];
 const result:Follow[]=[];
 for(const v of raw){if(!v||typeof v!=="object")continue;
 const f=v as Follow;if(typeof f.project!=="string"||!f.project||f.project.length>80||typeof f.unit!=="string"||f.unit.length>120||typeof f.floor!=="string"||f.floor.length>80)continue;
 const item={project:f.project,unit:f.unit.trim(),floor:f.floor.trim()};
 if(!result.some(x=>followKey(x)===followKey(item)))result.push(item);
 if(result.length===100)break;
 }return result;
}
export function followsNotice(follows:Follow[],n:Event){
 return follows.some(f=>f.project===n.project_id&&(!f.unit||unitKey(f.unit)===unitKey(n.unit_code))&&(!f.floor||f.floor===n.floor));
}
export function priceDelta(n:Event){
 if(n.kind!=="price"||n.old_value===null||n.new_value===null||!n.old_value.trim()||!n.new_value.trim())return null;
 const old=Number(n.old_value),next=Number(n.new_value);
 if(!Number.isFinite(old)||!Number.isFinite(next)||old<=0||next<=0)return null;
 return {amount:next-old,pct:(next-old)/old*100};
}
export function noticeCategory(n:Event){
 if(n.kind==="price"){const delta=priceDelta(n);return delta&&delta.amount<0?"price_down":delta&&delta.amount>0?"price_up":"price";}
 if(n.kind.startsWith("plan_")||n.kind==="discount_changed")return "plans";
 if(n.kind==="new_unit"||n.kind==="available")return "opportunities";
 return "availability";
}
export function filterNotices<T extends Event>(rows:T[],seen:string[],follows:Follow[],filter:{project:string;category:string;onlyFollowed:boolean;onlyUnread:boolean}){
 return rows.filter(n=>(!filter.project||n.project_id===filter.project)&&(!filter.category||noticeCategory(n)===filter.category||(filter.category==="prices"&&n.kind==="price"))&&(!filter.onlyFollowed||followsNotice(follows,n))&&(!filter.onlyUnread||!seen.includes(n.id)));
}
