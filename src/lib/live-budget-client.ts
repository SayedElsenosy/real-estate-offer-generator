import {scopedProjects} from "./project-search-scope";
import {searchProject,sortMatches,type BudgetProject,type BudgetMatch,type BudgetUnit} from "./budget-search";
import type {BudgetCriteria} from "./budget-criteria";
export type LiveBudgetResult={rows:BudgetMatch[];failed:string[];invalid:number;searched:number;at:number;criteria:BudgetCriteria};
export async function runLiveBudgetSearch(c:BudgetCriteria,signal:AbortSignal,onProgress?:(project:string)=>void,source:"manual"|"rafiq"="manual"):Promise<LiveBudgetResult>{
 const boot=await fetch("/api/studio/bootstrap",{cache:"no-store",signal});
 if(!boot.ok)throw Error("Could not refresh payment plans");
 const fresh=(await boot.json()).projects as BudgetProject[];
 if(!Array.isArray(fresh))throw Error("Invalid project list");
 const selected=scopedProjects(fresh,c);
 if(!selected.length)return {rows:[],failed:[],invalid:0,searched:0,criteria:c,at:Date.now()};
 const date=new Date(),rows:BudgetMatch[]=[],failed:string[]=[],checked:string[]=[];let invalid=0,searched=0;
 for(const p of selected){
 signal.throwIfAborted();onProgress?.(p.name);
 try{
 const r=await fetch("/api/inventory?projectId="+encodeURIComponent(p.id),{cache:"no-store",signal});
 if(!r.ok)throw Error("Inventory unavailable");
 const data=await r.json() as {units:BudgetUnit[];lastReadAt:number};
 if(!Array.isArray(data.units)||!Number.isFinite(data.lastReadAt))throw Error("Invalid inventory");
 const out=searchProject(p,data.units,c,date,data.lastReadAt,source);rows.push(...out.results);invalid+=out.invalid;searched++;checked.push(p.id);
 }catch{signal.throwIfAborted();failed.push(p.name);}
 }
 if(checked.length&&!signal.aborted)void fetch("/api/activity",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind:"search",criteria:c,projects:checked}),keepalive:true}).catch(()=>{});
 return {rows:sortMatches(rows,c.sort),failed,invalid,searched,criteria:c,at:Date.now()};
}
