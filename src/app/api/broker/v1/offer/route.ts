import {authorized,issueDate,loadBroker,sha} from "@/lib/broker-service";
import {renderOriginalOffer} from "@/lib/render-offer";
import {z} from "zod";
export const runtime="nodejs";
export const maxDuration=60;
const input=z.object({date:z.string(),code:z.string().min(1).max(120),floor:z.string(),planId:z.string(),snapshotHash:z.string().regex(/^[a-f0-9]{64}$/)});
export async function POST(req:Request){
 const headers={"Cache-Control":"no-store"};
 if(!authorized(req))return Response.json({error:"Unauthorized"},{status:401,headers});
 try{const p=input.parse(await req.json());const date=issueDate(p.date);const {project,units,entries}=await loadBroker(date);const matches=entries.filter(e=>e.snapshot.code===p.code&&e.snapshot.floor===p.floor&&e.snapshot.plan.id===p.planId);
 if(matches.length!==1||sha(matches[0].snapshot)!==p.snapshotHash)return Response.json({error:"Offer changed or unavailable"},{status:409,headers});
 const e=matches[0];const bytes=await renderOriginalOffer(project,units,e.unit,e.schedules,date);
 return new Response(new Uint8Array(bytes),{headers:{...headers,"Content-Type":"application/pdf","x-offer-snapshot-sha256":sha(e.snapshot)}});
 }catch{return Response.json({error:"Broker offer unavailable"},{status:503,headers});}
}
