import {z} from "zod";
import {currentUser} from "@/lib/guards";
import {readPublicProject} from "@/lib/public-data";
import {getRecentInventory} from "@/lib/inventory-cache";
import {customerUnit} from "@/lib/customer-offer";
import {isAvailable} from "@/lib/availability";
import {unitKey} from "@/lib/unit-code";
import type {MarketingFacts} from "@/lib/marketing-copy";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private,no-store"};
const id=z.string().min(1).max(80);
const schema=z.discriminatedUnion("mode",[z.object({mode:z.literal("project"),projectId:id}).strict(),z.object({mode:z.literal("unit"),projectId:id,unitCode:z.string().min(1).max(120),unitFloor:id,planId:z.string().min(1).max(120)}).strict()]);
export async function POST(req:Request){
 const user=await currentUser();if(!user)return Response.json({error:"Unauthorized"},{status:401,headers});
 try{const input=schema.parse(await req.json());
 let facts:MarketingFacts;
 if(input.mode==="unit"){
 const d=await customerUnit({projectId:input.projectId,unitCode:input.unitCode,unitFloor:input.unitFloor,planIds:[input.planId],language:"ar",contact:""},user.id);
 const u=d.unit,s=d.options[0]?.schedule;
 if(!u||!d.available||d.options.length!==1||!s||!Number.isFinite(Number(u.area.replace(/[,\s]/g,"")))||Number(u.area.replace(/[,\s]/g,""))<=0)return Response.json({error:"Unit or plan unavailable"},{status:409,headers});
 const amounts=s.rows.filter(r=>r.type==="INSTALLMENT").map(r=>Number(r.amount));
 facts={project:d.project.name,checkedAt:d.lastReadAt,unit:{code:u.code,floor:u.floor,area:u.area,type:u.type||""},plan:{name:d.options[0].name,originalPrice:s.originalPrice,price:s.totalPrice,discountPct:s.discountPct,down:s.downPayment,secondDown:s.secondDownPayment,secondOffset:s.secondDownOffsetMonths,maintenance:s.maintenance,months:s.durationMonths,interval:s.installmentIntervalMonths,minInstallment:amounts.length?Math.min(...amounts):null,maxInstallment:amounts.length?Math.max(...amounts):null,deliveryDate:s.deliveryDate}};
 }else{
 const p=await readPublicProject(input.projectId);if(!p?.spreadsheetId)return Response.json({error:"Unknown project"},{status:404,headers});
 const d=await getRecentInventory(user.id,p.spreadsheetId,p.sheetRange,p.name,true);
 const key=(u:{code:string;floor:string})=>JSON.stringify([unitKey(u.code),u.floor]),counts=new Map<string,number>();
 for(const u of d.units)counts.set(key(u),(counts.get(key(u))||0)+1);
 const rows=d.units.filter(u=>u.code&&u.floor&&counts.get(key(u))===1&&isAvailable(u.status)).map(u=>({a:Number(u.area.replace(/[,\s]/g,"")),p:Number(u.price.replace(/[,\s]/g,""))})).filter(u=>Number.isFinite(u.a)&&u.a>0&&Number.isFinite(u.p)&&u.p>0);
 if(!rows.length)return Response.json({error:"No verified available units"},{status:409,headers});
 facts={project:p.name,checkedAt:d.lastReadAt,summary:{count:rows.length,minArea:Math.min(...rows.map(u=>u.a)),maxArea:Math.max(...rows.map(u=>u.a)),minPrice:Math.min(...rows.map(u=>u.p)),maxPrice:Math.max(...rows.map(u=>u.p))}};
 }
 return Response.json({facts},{headers});
 }catch{return Response.json({error:"Unable to verify marketing facts"},{status:400,headers});}
}
