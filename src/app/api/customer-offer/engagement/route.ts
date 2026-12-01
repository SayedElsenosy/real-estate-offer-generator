import {z} from "zod";
import {verifyCustomerToken} from "@/lib/customer-link-token";
import {secret} from "@/lib/customer-offer";
import {engagementKinds,engagementAllowed} from "@/lib/offer-engagement";
import {recordCustomerEngagement} from "@/lib/activity-store";
import {readOfferPlans} from "@/lib/public-data";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private,no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow"};
const schema=z.object({token:z.string().min(20).max(4096),kind:z.enum(engagementKinds),planId:z.string().min(1).max(120).optional()}).strict();
export async function POST(req:Request){
 try{
 if(req.headers.get("origin")!==new URL(req.url).origin)return new Response(null,{status:403,headers});
 const length=Number(req.headers.get("content-length")||0);if(length>5000)return new Response(null,{status:413,headers});
 const raw=await req.text();if(raw.length>5000)return new Response(null,{status:413,headers});
 const input=schema.safeParse(JSON.parse(raw));if(!input.success)return new Response(null,{status:400,headers});
 const {token,kind,planId}=input.data,scope=await verifyCustomerToken(token,secret());
 if(!scope)return new Response(null,{status:410,headers});
 if(!engagementAllowed(kind,planId,scope.planIds)||kind==="contact_click"&&!scope.contact)return new Response(null,{status:400,headers});
 let planName:string|undefined;
 if(planId){const plans=await readOfferPlans(scope.projectId,[planId]);planName=plans.find(p=>p.id===planId)?.name;if(!planName)return new Response(null,{status:409,headers});}
 await recordCustomerEngagement(scope.projectId,kind,planName);
 return new Response(null,{status:204,headers});
 }catch{return new Response(null,{status:503,headers});}
}
