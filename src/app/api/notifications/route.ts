import {currentUser} from "@/lib/guards";
import {readNotices} from "@/lib/activity-store";
export const dynamic="force-dynamic";
export async function GET(){
 if(!await currentUser())return Response.json({error:"Unauthorized"},{status:401});
 try{return Response.json({notices:await readNotices()},{headers:{"Cache-Control":"private,no-store"}});}catch{return Response.json({error:"Notifications unavailable"},{status:503});}
}
