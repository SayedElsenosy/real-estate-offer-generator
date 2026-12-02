import {neon} from "@neondatabase/serverless";
import {isAdmin} from "@/auth";
export const STUDY_TEST_COOKIE="atelier_study_test";
export const STUDY_BROWSER_COOKIE="atelier_study_browser";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type StudyAccess={shared:boolean;user:{email?:string|null}}|null;
export const clientEvents=["visit","view_home","view_overview","view_studio","view_plans","view_marketing","view_content","view_compare","view_search","pdf_generated","pdf_download","rafiq","budget_search"] as const;
export type StudyEvent=typeof clientEvents[number]|"pdf_prepared"|"electronic_offer";
function cookie(req:Request,name:string){return (req.headers.get("cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(name+"="))?.slice(name.length+1)||"";}
export function browserId(req:Request,provided?:string){const id=provided||req.headers.get("x-atelier-study-browser")||cookie(req,STUDY_BROWSER_COOKIE);return uuid.test(id)?id.toLowerCase():"";}
export function studySource(req:Request,access:StudyAccess,broker=false){
 if(cookie(req,STUDY_TEST_COOKIE)==="1"||req.headers.get("x-atelier-study-test")==="1"||/headless|playwright|puppeteer|selenium|webdriver|curl\/|python-requests|github-actions|postman|bot\b/i.test(req.headers.get("user-agent")||""))return "test";
 if(broker)return "api";
 if(!access)return "unknown";
 if(access.shared)return "shared";
 return access.user.email&&isAdmin(access.user.email)?"admin":"signed_in";
}
function sql(){const url=process.env.DATABASE_URL;if(!url)throw Error("Database unavailable");return neon(url);}
export async function recordStudy(req:Request,event:StudyEvent,access:StudyAccess,provided?:string,broker=false){
 try{
 const source=studySource(req,access,broker),id=browserId(req,provided)||"unknown";
 await sql().query(`INSERT INTO atelier_usage_daily(day,metric,project_id,dimension,value,total)
 VALUES((now() AT TIME ZONE 'Africa/Cairo')::date,$1,'',$2,$3,1)
 ON CONFLICT(day,metric,project_id,dimension,value) DO UPDATE SET total=atelier_usage_daily.total+1`,["study_"+event,source,id]);
 }catch{console.warn("atelier usage study unavailable");}
}
export async function readStudy(){
 const coverage=await sql().query("SELECT min(day)::text AS first_day,(min(day)+6)::text AS end_day,max(day)::text AS last_day FROM atelier_usage_daily WHERE left(metric,6)='study_'");
 const first=coverage[0]?.first_day||null;
 const range="day BETWEEN $1::date AND $1::date+6 AND left(metric,6)='study_'";
 const rows=await sql().query(`SELECT day::text,substring(metric from 7) AS event,dimension AS source,sum(total)::int AS total,count(DISTINCT value) FILTER (WHERE value<>'unknown')::int AS browsers FROM atelier_usage_daily WHERE ${range} GROUP BY day,metric,dimension ORDER BY day,metric,dimension`,[first]);
 const sources=await sql().query(`SELECT dimension AS source,count(DISTINCT value) FILTER (WHERE value<>'unknown' AND metric='study_visit')::int AS browsers FROM atelier_usage_daily WHERE ${range} GROUP BY dimension ORDER BY dimension`,[first]);
 const distribution=await sql().query(`SELECT CASE WHEN n<=2 THEN '1-2' WHEN n<=5 THEN '3-5' WHEN n<=10 THEN '6-10' ELSE '11+' END AS band,count(*)::int AS browser_days FROM (SELECT day,value,sum(total) n FROM atelier_usage_daily WHERE ${range} AND metric='study_pdf_download' AND dimension IN ('shared','signed_in') AND value<>'unknown' GROUP BY day,value) t GROUP BY 1 ORDER BY 1`,[first]);
 return {rows,sources,distribution,coverage:coverage[0]||null};
}
