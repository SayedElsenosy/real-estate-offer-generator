import {verifyBrokerIdentity} from "@/lib/broker-oidc";
import {checkBrokerCode} from "@/lib/broker-admin-code";
export const dynamic="force-dynamic";
export async function POST(req:Request){const headers={"Cache-Control":"no-store"};const auth=req.headers.get("authorization")||"";if(!auth.startsWith("Bearer ")||!await verifyBrokerIdentity(auth.slice(7)))return Response.json({ok:false},{status:401,headers});try{const {code,verifier,state}=await req.json();const ok=await checkBrokerCode(code,verifier,state);return Response.json({ok},{status:ok?200:401,headers});}catch{return Response.json({ok:false},{status:400,headers});}}
