import {authorizedMonitor} from "@/lib/stock-monitor-auth";
import {dispatchPushBatch} from "@/lib/push-store";
export const dynamic="force-dynamic";
export async function POST(req:Request){
 if(!await authorizedMonitor(req))return Response.json({error:"Unauthorized"},{status:401});
 try{return Response.json(await dispatchPushBatch(),{headers:{"Cache-Control":"private,no-store"}});}catch{return Response.json({error:"Push dispatch unavailable"},{status:503});}
}
