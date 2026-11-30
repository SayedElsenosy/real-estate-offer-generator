import {brokerUser,brokerDate,brokerInventory,brokerInventorySource} from "@/lib/broker-service";
export const dynamic="force-dynamic";
export async function GET(req:Request){
 const headers={"Cache-Control":"private, no-store"};
 try{const user=await brokerUser(req);if(!user)return Response.json({error:"Unauthorized"},{status:401,headers});const params=new URL(req.url).searchParams;const day=params.get("date")||"",plan=params.get("planId")||undefined;if(plan&&plan.length>120)return Response.json({error:"Invalid plan"},{status:400,headers});if(params.get("format")==="node-v1"){if(!plan)return Response.json({error:"Plan required"},{status:400,headers});return Response.json(await brokerInventorySource(user.id,brokerDate(day),plan),{headers});}return Response.json({date:day,units:await brokerInventory(user.id,brokerDate(day),plan)},{headers});}catch{return Response.json({error:"Broker inventory unavailable"},{status:503,headers});}
}
