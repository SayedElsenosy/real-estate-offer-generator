import {brokerUser,brokerPlans} from "@/lib/broker-service";
export const dynamic="force-dynamic";
export async function GET(req:Request){const headers={"Cache-Control":"private, no-store"};try{if(!await brokerUser(req))return Response.json({error:"Unauthorized"},{status:401,headers});return Response.json({plans:await brokerPlans()},{headers});}catch{return Response.json({error:"Plans unavailable"},{status:503,headers});}}
