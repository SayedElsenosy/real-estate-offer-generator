import {currentUser} from "@/lib/guards";
import {approvedPushEndpoint,unb64,vapidConfig,vapidPublic} from "@/lib/web-push-crypto";
import {saveSubscription,disableSubscription} from "@/lib/push-store";
import {z} from "zod";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private,no-store"};
const endpoint=z.string().max(2048).refine(approvedPushEndpoint);
const schema=z.discriminatedUnion("kind",[z.object({kind:z.literal("disable"),endpoint}).strict(),z.object({kind:z.literal("subscribe"),endpoint,p256dh:z.string().max(100),auth:z.string().max(50),language:z.enum(["ar","en"]),follows:z.array(z.object({project:z.string().min(1).max(80),unit:z.string().max(120),floor:z.string().max(80)}).strict()).max(100)}).strict()]);
export async function GET(){if(!await currentUser())return Response.json({error:"Unauthorized"},{status:401,headers});try{return Response.json({publicKey:vapidPublic(vapidConfig())},{headers});}catch{return Response.json({error:"Push unavailable"},{status:503,headers});}}
export async function POST(req:Request){
 if(!await currentUser()||req.headers.get("origin")&&req.headers.get("origin")!==new URL(req.url).origin)return Response.json({error:"Unauthorized"},{status:401,headers});
 try{
 const b=schema.parse(await req.json());
 if(b.kind==="disable")await disableSubscription(b.endpoint);
 else{
 const p=unb64(b.p256dh),a=unb64(b.auth);if(p.length!==65||p[0]!==4||a.length!==16)throw Error("Invalid keys");
 await crypto.subtle.importKey("raw",p,{name:"ECDH",namedCurve:"P-256"},false,[]);
 await saveSubscription(b.endpoint,b.p256dh,b.auth,b.follows,b.language);
 }
 return Response.json({ok:true},{headers});
 }catch{return Response.json({error:"Push subscription failed"},{status:400,headers});}
}
