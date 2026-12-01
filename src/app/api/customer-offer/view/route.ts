import {z} from "zod";
import {customerAlternatives} from "@/lib/customer-alternatives";
import {verifyCustomerToken} from "@/lib/customer-link-token";
import {customerDetails,customerDrawing,customerArtwork,secret} from "@/lib/customer-offer";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private,no-store","X-Robots-Tag":"noindex, nofollow","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"};
const schema=z.object({token:z.string().min(20).max(4096),kind:z.enum(["details","drawing","logo","cover","alternatives"]).default("details")}).strict();
export async function POST(req:Request){
 try{
 const parsed=schema.safeParse(await req.json());
 if(!parsed.success)return Response.json({error:"Invalid link"},{status:400,headers});
 const {token,kind}=parsed.data,scope=await verifyCustomerToken(token,secret());
 if(!scope)return Response.json({error:"Invalid or expired link"},{status:410,headers});
 if(kind==="details")return Response.json({...await customerDetails(scope,scope.owner),expiresAt:scope.exp*1000},{headers});
 if(kind==="alternatives")return Response.json(await customerAlternatives(scope,scope.owner),{headers});
 if(kind==="drawing")return Response.json({drawing:await customerDrawing(scope,scope.owner)},{headers});
 const artwork=await customerArtwork(scope,scope.owner,kind);
 return artwork?new Response(artwork.data,{headers:{...headers,"Content-Type":artwork.mime}}):new Response(null,{status:404,headers});
 }catch{return Response.json({error:"Live information temporarily unavailable"},{status:503,headers});}
}
