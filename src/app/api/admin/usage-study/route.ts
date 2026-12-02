import {currentAdmin} from "@/lib/guards";
import {readStudy,STUDY_TEST_COOKIE} from "@/lib/usage-study";
import {NextResponse} from "next/server";
import {z} from "zod";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private,no-store"};
export async function GET(){if(!await currentAdmin())return Response.json({error:"Admin required"},{status:403,headers});
 try{return Response.json(await readStudy(),{headers});}catch{return Response.json({error:"Study unavailable"},{status:503,headers});}}
export async function POST(req:Request){
 if(req.headers.get("origin")!==new URL(req.url).origin||!await currentAdmin())return Response.json({error:"Admin required"},{status:403,headers});
 try{const b=z.object({test:z.boolean()}).strict().parse(await req.json());
 const response=NextResponse.json({test:b.test},{headers});
 response.cookies.set(STUDY_TEST_COOKIE,b.test?"1":"",{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:b.test?7*86400:0});
 return response;}catch{return Response.json({error:"Invalid mode"},{status:400,headers});}
}
