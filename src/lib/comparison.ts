export type ComparisonRef={projectId:string;unitCode:string;unitFloor:string;planId:string};
export const comparisonKey=(r:ComparisonRef)=>JSON.stringify([r.projectId,r.unitCode,r.unitFloor,r.planId]);
export const COMPARISON_LIMIT=3;
export function normalizeComparison(value:unknown):ComparisonRef[]{
 if(!Array.isArray(value))return [];
 const out:ComparisonRef[]=[];
 for(const v of value){if(!v||typeof v!=="object")continue;const r=v as Record<string,unknown>;
 if(!["projectId","unitCode","unitFloor","planId"].every(k=>typeof r[k]==="string"&&(r[k] as string).trim().length>0&&(r[k] as string).length<=(k==="projectId"||k==="unitFloor"?80:120)))continue;
 const item={projectId:r.projectId as string,unitCode:r.unitCode as string,unitFloor:r.unitFloor as string,planId:r.planId as string};
 if(!out.some(x=>comparisonKey(x)===comparisonKey(item)))out.push(item);
 if(out.length===COMPARISON_LIMIT)break;
 }return out;
}
export function comparisonTokens(fragment:string){
 const parts=fragment.replace(/^#/,"").split("~");
 return parts.length>=2&&parts.length<=COMPARISON_LIMIT&&new Set(parts).size===parts.length&&parts.every(t=>t.length>=20&&t.length<=4096&&/^[A-Za-z0-9_.-]+$/.test(t))?parts:[];
}
