import {engagementMetric,type EngagementKind} from "@/lib/offer-engagement";
import {neon} from "@neondatabase/serverless";
import {stockSnapshot,areaBand,budgetBand,type StockUnit} from "@/lib/activity-model";
import type {BudgetCriteria} from "@/lib/budget-criteria";
function sql(){const url=process.env.DATABASE_URL;if(!url)throw Error("Database unavailable");return neon(url);}
const recent=new Map<string,number>();
export async function observeInventory(projectId:string,source:string,at:number,units:StockUnit[]){
 if((recent.get(projectId)||0)>=at)return true;
 try{await sql().query("SELECT atelier_observe_stock($1,$2,$3,$4::jsonb)",[projectId,source,at,JSON.stringify(stockSnapshot(units))]);recent.set(projectId,at);if(recent.size>100)recent.delete(recent.keys().next().value!);return true;}
 catch{console.warn("atelier stock observer unavailable");return false;}
}
export type Notice={id:string;project_id:string;project_name:string;kind:string;unit_code:string;floor:string;old_value:string|null;new_value:string|null;created_at:string};
export async function readNotices(){
 return await sql().query('SELECT n.id::text,n.project_id,p.name AS project_name,n.kind,n.unit_code,n.floor,n.old_value,n.new_value,n.created_at FROM atelier_notifications n JOIN "Project" p ON p.id=n.project_id WHERE n.created_at>now()-interval \'30 days\' ORDER BY n.id DESC LIMIT 200') as Notice[];
}
type Metric={metric:string;project_id:string;dimension:string;value:string};
async function record(rows:Metric[]){
 try{await sql().query(`INSERT INTO atelier_usage_daily(day,metric,project_id,dimension,value,total)
 SELECT (now() AT TIME ZONE 'Africa/Cairo')::date,metric,project_id,dimension,value,count(*) FROM jsonb_to_recordset($1::jsonb) AS x(metric text,project_id text,dimension text,value text) GROUP BY metric,project_id,dimension,value
 ON CONFLICT(day,metric,project_id,dimension,value) DO UPDATE SET total=atelier_usage_daily.total+EXCLUDED.total`,[JSON.stringify(rows)]);}catch{console.warn("atelier analytics unavailable");}
}
const m=(metric:string,project_id="",dimension="",value=""):Metric=>({metric,project_id,dimension,value});
// Schema-only health telemetry: no unit data, source names, or study events.
const schemaSeen=new Map<string,string>();
export async function recordInventorySchema(projectId:string,headers?:string[]){
 try{
 const state=headers?"ok:"+Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(headers)))).slice(0,12),b=>b.toString(16).padStart(2,"0")).join(""):"invalid";
 const day=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const key=day+"|"+state;
 if(schemaSeen.get(projectId)===key)return;
 await sql().query(`INSERT INTO atelier_usage_daily(day,metric,project_id,dimension,value,total)
 VALUES((now() AT TIME ZONE 'Africa/Cairo')::date,'inventory_schema',$1,'schema',$2,1)
 ON CONFLICT(day,metric,project_id,dimension,value) DO NOTHING`,[projectId,state]);
 schemaSeen.set(projectId,key);
 if(schemaSeen.size>100)schemaSeen.delete(schemaSeen.keys().next().value!);
 }catch{console.warn("inventory schema monitoring unavailable");}
}
export async function recordOffer(projectId:string,unit:{type?:string;area:string;code:string;floor:string},plans:{id:string;name:string}[]){
 await record([m("offer",projectId),m("offer",projectId,"unit",unit.code.slice(0,100)+" · "+unit.floor.slice(0,50)),m("offer",projectId,"activity",(unit.type||"unknown").slice(0,80)),m("offer",projectId,"area",areaBand(Number(unit.area.replace(/[,\s]/g,"")))),...plans.map(p=>m("offer",projectId,"plan",p.name.slice(0,120)))]);
}
export async function recordCustomerEngagement(projectId:string,kind:EngagementKind,planName?:string){
 const metric=engagementMetric(kind);await record([m(metric,projectId),...(planName?[m(metric,projectId,"plan",planName.slice(0,120))]:[])]);
}
export async function recordSearch(c:BudgetCriteria,projects:string[]){
 await record([m("search"),m("search","","activity",c.category),m("search","","down",budgetBand(c.maxDown)),m("search","","payment_"+c.frequency,budgetBand(c.maxPayment)),...projects.map(id=>m("search",id,"project",""))]);
}
export async function recordBrowser(id:string){
 await sql().query("INSERT INTO atelier_browser_daily(day,browser_id) VALUES((now() AT TIME ZONE 'Africa/Cairo')::date,$1::uuid) ON CONFLICT DO NOTHING",[id]);
}
export async function readAnalytics(days:number){
 const rows=await sql().query(`SELECT a.metric,a.project_id,coalesce(p.name,a.project_id) AS project_name,a.dimension,a.value,sum(a.total)::int AS total FROM atelier_usage_daily a LEFT JOIN "Project" p ON p.id=a.project_id WHERE left(a.metric,6)<>'study_' AND a.day >= (now() AT TIME ZONE 'Africa/Cairo')::date-($1::int-1) GROUP BY a.metric,a.project_id,p.name,a.dimension,a.value ORDER BY total DESC`,[days]);
 const browsers=await sql().query("SELECT day::text,count(*)::int AS total FROM atelier_browser_daily WHERE day >= (now() AT TIME ZONE 'Africa/Cairo')::date-($1::int-1) GROUP BY day ORDER BY day DESC",[days]);
 const unique=await sql().query("SELECT count(DISTINCT browser_id)::int AS total FROM atelier_browser_daily WHERE day >= (now() AT TIME ZONE 'Africa/Cairo')::date-($1::int-1)",[days]) as {total:number}[];
 return {rows,browsers,uniqueBrowsers:unique[0]?.total||0};
}
