import {brokerUser,brokerDate,brokerInventory} from "@/lib/broker-service";
export const dynamic="force-dynamic";
export async function GET(req:Request){
 const headers={"Cache-Control":"private, no-store"};
 try{const user=await brokerUser(req);if(!user)return Response.json({error:"Unauthorized"},{status:401,headers});const day=new URL(req.url).searchParams.get("date")||"";return Response.json({date:day,units:await brokerInventory(user.id,brokerDate(day))},{headers});}catch{return Response.json({error:"Broker inventory unavailable"},{status:503,headers});}
}
