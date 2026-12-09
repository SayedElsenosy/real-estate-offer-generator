import {markAccountActivity} from "@/lib/workspace-account";
import {recordStudy} from "@/lib/usage-study";
import {currentUserWithAccess} from "@/lib/guards";
import {linkInput,createCustomerToken,LINK_DAYS} from "@/lib/customer-link-token";
import {customerUnit,secret} from "@/lib/customer-offer";
import {recordOffer} from "@/lib/activity-store";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private,no-store"};
export async function POST(req:Request){
 const access=await currentUserWithAccess();const user=access?.user;if(!user)return Response.json({error:"Unauthorized"},{status:401,headers});
 try{
 const input=linkInput.parse(await req.json());
 const {unit,available,options}=await customerUnit(input,user.id);
 if(!unit||!available||options.length!==input.planIds.length)return Response.json({error:"Unit or selected plans are no longer available"},{status:409,headers});
 const token=await createCustomerToken(input,user.id,secret());
 await recordOffer(input.projectId,unit,options);
 await Promise.all([recordStudy(req,"electronic_offer",access,undefined,false,input.projectId),markAccountActivity(access.account.id,"made_offer")]);
 return Response.json({path:"/offer#"+token,days:LINK_DAYS},{headers});
 }catch{return Response.json({error:"Unable to create offer link"},{status:400,headers});}
}
