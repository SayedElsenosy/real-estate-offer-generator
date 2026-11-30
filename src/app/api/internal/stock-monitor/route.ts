import {readPublicProject,readSharedOwner} from "@/lib/public-data";
import {sharedOwnerEmail} from "@/lib/shared-access";
import {getRecentInventory} from "@/lib/inventory-cache";
import {observeInventory} from "@/lib/activity-store";
import {z} from "zod";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private,no-store"};
async function authorized(req:Request){
 const secret=process.env.STOCK_MONITOR_SECRET,provided=req.headers.get("authorization")||"";
 if(!secret||secret.length<40||provided.length>200)return false;
 const expected=new TextEncoder().encode("Bearer "+secret),actual=new TextEncoder().encode(provided);
 const a=new Uint8Array(await crypto.subtle.digest("SHA-256",expected)),b=new Uint8Array(await crypto.subtle.digest("SHA-256",actual));
 let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
export async function POST(req:Request){
 if(!await authorized(req))return Response.json({error:"Unauthorized"},{status:401,headers});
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
