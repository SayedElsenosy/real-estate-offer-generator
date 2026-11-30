import {brokerUser,brokerDate} from "@/lib/broker-service";
import {issueOffer} from "@/lib/issue-offer";
import {z} from "zod";
export const runtime="nodejs";
export const maxDuration=60;
const input=z.object({date:z.string(),code:z.string().min(1).max(120),floor:z.enum(["basement","ground","first","second","third","fourth","fifth","sixth"]),planId:z.string(),snapshotHash:z.string().regex(/^[a-f0-9]{64}$/)});
const floors=["basement","ground","first","second","third","fourth","fifth","sixth"];
export async function POST(req:Request){
 const headers={"Cache-Control":"private, no-store"};
 try{const user=await brokerUser(req);if(!user)return Response.json({error:"Unauthorized"},{status:401,headers});const p=input.parse(await req.json());brokerDate(p.date);
 const inner=new Request(req.url,{method:"POST",headers:{"Content-Type":"application/json","Accept":req.headers.get("accept")?.includes("application/json")?"application/json":"application/pdf"},body:JSON.stringify({projectId:"cairo-plaza",unitCode:p.code,unitFloor:String(floors.indexOf(p.floor)-1),planIds:[p.planId],language:"ar"})});
 return issueOffer(inner,{userId:user.id,day:p.date,hash:p.snapshotHash});
 }catch{return Response.json({error:"Broker offer unavailable"},{status:503,headers});}
}
