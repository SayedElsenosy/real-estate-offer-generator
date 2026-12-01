import {z} from "zod";
import {currentUser} from "@/lib/guards";
import {customerUnit,secret} from "@/lib/customer-offer";
import {linkInput,createCustomerToken,LINK_DAYS} from "@/lib/customer-link-token";
import {comparisonKey} from "@/lib/comparison";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private,no-store","Referrer-Policy":"no-referrer"};
const item=z.object({projectId:z.string().min(1).max(80),unitCode:z.string().min(1).max(120),unitFloor:z.string().min(1).max(80),planId:z.string().min(1).max(120)}).strict();
const schema=z.object({items:z.array(item).min(2).max(3).refine(a=>new Set(a.map(comparisonKey)).size===a.length),language:z.enum(["ar","en"])}).strict();
export async function POST(req:Request){
 const user=await currentUser();if(!user)return Response.json({error:"Unauthorized"},{status:401,headers});
 try{
 const {items,language}=schema.parse(await req.json());
 const inputs=items.map(({planId,...r})=>linkInput.parse({...r,planIds:[planId],language,contact:""}));
 const checks=await Promise.all(inputs.map(input=>customerUnit(input,user.id)));
 if(checks.some(x=>!x.unit||!x.available||x.options.length!==1))return Response.json({error:"One or more selected units or plans are no longer available"},{status:409,headers});
 const tokens=await Promise.all(inputs.map(i=>createCustomerToken(i,user.id,secret())));
 return Response.json({path:"/comparison#"+tokens.join("~"),days:LINK_DAYS},{headers});
 }catch{return Response.json({error:"Unable to create comparison"},{status:400,headers});}
}
