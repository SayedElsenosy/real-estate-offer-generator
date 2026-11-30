import type {BudgetCriteria} from "./budget-criteria.ts";
export type ProjectUse="business"|"residential";
const known:Record<string,ProjectUse>={"cairo-plaza":"business",kawn:"business",nasa:"business",vida:"residential",aqmar:"residential"};
export function projectUse(id:string):ProjectUse|undefined{return known[id];}
export function categoryUse(category:BudgetCriteria["category"]):ProjectUse|undefined{
 if(category==="all")return undefined;
 return ["residential","apartment","duplex","villa"].includes(category)?"residential":"business";
}
export function matchesProject(id:string,c:BudgetCriteria){
 const use=categoryUse(c.category);
 return (!c.projectIds.length||c.projectIds.includes(id))&&(!use||projectUse(id)===use);
}
export function scopedProjects<T extends {id:string}>(projects:T[],c:BudgetCriteria):T[]{return projects.filter(p=>matchesProject(p.id,c));}
export function needsQualification(c:BudgetCriteria){
 return c.category!=="all"&&c.maxDown===null&&c.maxPayment===null&&c.maxPrice===null&&c.minArea===null&&c.maxArea===null&&c.minYears===null&&c.sort==="payment";
}
