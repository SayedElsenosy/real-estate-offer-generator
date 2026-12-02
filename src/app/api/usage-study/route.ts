import {currentUserWithAccess} from "@/lib/guards";
import {browserId,clientEvents,recordStudy,STUDY_BROWSER_COOKIE} from "@/lib/usage-study";
import {NextResponse} from "next/server";
import {z} from "zod";
export const dynamic="force-dynamic";
const input=z.object({event:z.enum(clientEvents),id:z.uuid()}).strict();
export async function POST(req:Request){
 if(req.headers.get("origin")!==new URL(req.url).origin)return Response.json({error:"Invalid origin"},{status:403});
 const access=await currentUserWithAccess();if(!access)return Response.json({error:"Unauthorized"},{status:401});
 try{const b=input.parse(await req.json());await recordStudy(req,b.event,access,b.id);
 const response=NextResponse.json({ok:true},{headers:{"Cache-Control":"private,no-store"}});
 response.cookies.set(STUDY_BROWSER_COOKIE,browserId(req,b.id),{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:30*86400});
 return response;}catch{return Response.json({error:"Invalid event"},{status:400});}
}
