import {authorized,issueDate,loadBroker} from "@/lib/broker-service";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
export async function GET(req:Request){
 const headers={"Cache-Control":"no-store"};
 if(!authorized(req))return Response.json({error:"Unauthorized"},{status:401,headers});
 try{const date=new URL(req.url).searchParams.get("date")||"";const data=await loadBroker(issueDate(date));return Response.json({date,units:data.entries.map(e=>({...e.snapshot,status:"AVAILABLE"}))},{headers});}
 catch{return Response.json({error:"Broker inventory unavailable"},{status:503,headers});}
}
