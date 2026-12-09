import { currentWorkspaceAccount } from "@/lib/workspace-account";
import { sharedOwnerEmail } from "@/lib/shared-access";
import { readAccountReport } from "@/lib/account-report";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private,no-store"};
export async function GET(req:Request){
 try{
  const account=await currentWorkspaceAccount();
  if(account?.role!=="admin")return Response.json({error:"Forbidden"},{status:403,headers});
  const search=new URL(req.url).searchParams;
  const raw=Number(search.get("days")||7);
  const days=raw===1||raw===7||raw===30||raw===90?raw:7;
  const page=Math.min(4000,Math.max(1,Number.parseInt(search.get("page")||"1",10)||1));
  return Response.json(await readAccountReport(days,page,account.email===sharedOwnerEmail()),{headers});
 }catch{return Response.json({error:"Report unavailable"},{status:503,headers});}
}
