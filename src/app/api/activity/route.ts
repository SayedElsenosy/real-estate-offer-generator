import {recordStudy} from "@/lib/usage-study";
import {currentUserWithAccess} from "@/lib/guards";
import {recordSearch,recordBrowser} from "@/lib/activity-store";
import {budgetCriteria} from "@/lib/budget-criteria";
import {readStudioProjects} from "@/lib/public-data";
import {z} from "zod";
export const dynamic="force-dynamic";
const input=z.discriminatedUnion("kind",[z.object({kind:z.literal("browser"),id:z.uuid()}).strict(),z.object({kind:z.literal("search"),criteria:budgetCriteria,projects:z.array(z.string().max(80)).max(20)}).strict()]);
export async function POST(req:Request){
 const access=await currentUserWithAccess();
 if(!access)return Response.json({error:"Unauthorized"},{status:401});
 try{
 const b=input.parse(await req.json());
 if(b.kind==="browser")await recordBrowser(b.id);
 else {const valid=new Set((await readStudioProjects()).map(p=>p.id));const projects=[...new Set(b.projects)].filter(id=>valid.has(id));if(projects.length){await recordSearch(b.criteria,projects);await recordStudy(req,"budget_search",access);}}
 return Response.json({ok:true},{headers:{"Cache-Control":"private,no-store"}});
 }catch{return Response.json({error:"Invalid or unavailable activity"},{status:400});}
}
