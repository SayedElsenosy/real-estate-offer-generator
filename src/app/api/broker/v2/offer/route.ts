import {brokerUser,brokerDate} from "@/lib/broker-service";
import {issueOffer} from "@/lib/issue-offer";
import {z} from "zod";
export const runtime="nodejs";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
const schema=z.object({date:z.string(),projectId:z.string().min(1).max(120),code:z.string().min(1).max(120),floor:z.string().min(1).max(120),
 planId:z.string().min(1).max(120),snapshotHash:z.string().regex(/^[a-f0-9]{64}$/).optional()});
export async function POST(req:Request){
 try{
  const user=await brokerUser(req);if(!user)return Response.json({error:"Unauthorized"},{status:401,headers});
  const p=schema.parse(await req.json());brokerDate(p.date);
  if(p.projectId==="cairo-plaza")return Response.json({error:"Cairo uses v1"},{status:400,headers});
  const inner=new Request(req.url,{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},
   body:JSON.stringify({projectId:p.projectId,unitCode:p.code,unitFloor:p.floor,planIds:[p.planId],language:"ar"})});
  return issueOffer(inner,{userId:user.id,day:p.date,hash:p.snapshotHash,catalog:true});
 }catch{return Response.json({error:"Broker offer unavailable"},{status:503,headers});}
}
