import {authorizedMonitor} from "@/lib/stock-monitor-auth";
import {readPublicProject,readSharedOwner} from "@/lib/public-data";
import {sharedOwnerEmail} from "@/lib/shared-access";
import {getRecentInventory} from "@/lib/inventory-cache";
import {observeInventory} from "@/lib/activity-store";
import {z} from "zod";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private,no-store"};
export async function POST(req:Request){
 if(!await authorizedMonitor(req))return Response.json({error:"Unauthorized"},{status:401,headers});
 try{
 const {projectId}=z.object({projectId:z.string().min(1).max(80)}).strict().parse(await req.json());
 const email=sharedOwnerEmail(),owner=email?await readSharedOwner(email):null;
 const project=await readPublicProject(projectId);
 if(!owner||!project?.spreadsheetId)return Response.json({error:"Source unavailable"},{status:409,headers});
 const {units,lastReadAt}=await getRecentInventory(owner.id,project.spreadsheetId,project.sheetRange,project.name,true);
 if(!units.length)return Response.json({error:"Empty source; baseline preserved"},{status:409,headers});
 const ok=await observeInventory(projectId,JSON.stringify([project.spreadsheetId,project.sheetRange]),lastReadAt,units);
 return Response.json({ok,projectId,lastReadAt,units:units.length},{status:ok?200:503,headers});
 }catch{return Response.json({error:"Stock check failed"},{status:503,headers});}
}
