import {z} from "zod";
import {currentWorkspaceAccount,markAccountActivity,writeAllowed} from "@/lib/workspace-account";
import {pdfActivityTime} from "@/lib/pdf-activity-receipt";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private,no-store"};
const input=z.object({receipt:z.string().min(32).max(1024)}).strict();
export async function POST(req:Request){
 if(!writeAllowed(req))return Response.json({error:"Invalid origin"},{status:403,headers});
 const account=await currentWorkspaceAccount();
 if(!account)return Response.json({error:"Unauthorized"},{status:401,headers});
 const reader=req.body?.getReader();if(!reader)return Response.json({error:"Invalid request"},{status:400,headers});
 try{
  let raw="",size=0;const decoder=new TextDecoder();
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   size+=value.byteLength;if(size>1536){void reader.cancel().catch(()=>{});return Response.json({error:"Too large"},{status:413,headers});}
   raw+=decoder.decode(value,{stream:true});
  }
  const {receipt}=input.parse(JSON.parse(raw+decoder.decode()));
  const approvedAt=await pdfActivityTime(receipt,account.id);
  if(!approvedAt)return Response.json({error:"Invalid receipt"},{status:400,headers});
  const recorded=await markAccountActivity(account.id,"made_offer",approvedAt);
  return new Response(null,{status:recorded?204:503,headers});
 }catch{return Response.json({error:"Invalid request"},{status:400,headers});}
}
