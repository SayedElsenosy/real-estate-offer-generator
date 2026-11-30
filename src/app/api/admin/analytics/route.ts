import {currentAdmin} from "@/lib/guards";
import {readAnalytics} from "@/lib/activity-store";
export const dynamic="force-dynamic";
export async function GET(req:Request){
 if(!await currentAdmin())return Response.json({error:"Admin access required"},{status:403});
 const days=Number(new URL(req.url).searchParams.get("days")||30);
 if(![7,30,90].includes(days))return Response.json({error:"Invalid period"},{status:400});
 try{return Response.json(await readAnalytics(days),{headers:{"Cache-Control":"private,no-store"}});}catch{return Response.json({error:"Analytics unavailable"},{status:503});}
}
