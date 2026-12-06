import {brokerUser,brokerDate} from "@/lib/broker-service";
import {readPublicProject,readStudioProjects} from "@/lib/public-data";
import {getRecentInventory} from "@/lib/inventory-cache";
import {catalogUnit} from "@/lib/broker-catalog";
import {unitKey} from "@/lib/unit-code";
export const runtime="nodejs";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
export async function GET(req:Request){
 try{
  const user=await brokerUser(req);if(!user)return Response.json({error:"Unauthorized"},{status:401,headers});
  const p=new URL(req.url).searchParams,day=p.get("date")||"";brokerDate(day);
  const id=p.get("projectId");if(id&&id.length>120)return Response.json({error:"Invalid project"},{status:400,headers});
  const projects=(await readStudioProjects()).filter(x=>x.paymentPlans.length);
  if(!id)return Response.json({date:day,projects:projects.map(({id,name})=>({id,name}))},{headers});
  const entry=projects.find(x=>x.id===id);
  if(!entry||id==="cairo-plaza")return Response.json({error:"Unsupported v2 project"},{status:404,headers});
  const project=await readPublicProject(id);
  if(!project?.spreadsheetId)return Response.json({error:"Inventory not connected"},{status:409,headers});
  // Use the existing live site financial calculation. Keep a stable configured plan;
  // VIDA selects its native first workbook plan instead of an invented generic schedule.
  const plan=entry.paymentPlans.find(x=>id==="vida"?x.id==="vida-sheet-8-years":x.months>0);
  if(!plan)return Response.json({error:"No configured payment plan"},{status:409,headers});
  const {units}=await getRecentInventory(user.id,project.spreadsheetId,project.sheetRange,project.name,true);
  const counts=new Map<string,number>();
  for(const row of units){const key=JSON.stringify([row.floor,unitKey(row.code)]);counts.set(key,(counts.get(key)||0)+1);}
  const available=units.flatMap(row=>{
   try{return counts.get(JSON.stringify([row.floor,unitKey(row.code)]))===1?[catalogUnit(row)]:[];}
   catch{return [];}
  });
  return Response.json({date:day,project:{id,name:project.name},planId:plan.id,available},{headers});
 }catch{return Response.json({error:"Broker catalog unavailable"},{status:503,headers});}
}
