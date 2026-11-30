import {NextRequest,NextResponse} from "next/server";
import {currentUser} from "@/lib/guards";
import {KAWN_FLOORS,type KawnFloorKey} from "@/lib/kawn-plan-types";
import {getKawnFloor} from "@/lib/kawn-floor-source";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(req:NextRequest){
 const user=await currentUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401,headers:{"Cache-Control":"no-store"}});
 const floor=req.nextUrl.searchParams.get("floor")||"0";if(!Object.hasOwn(KAWN_FLOORS,floor))return NextResponse.json({error:"Invalid Kawn floor"},{status:400});
 try{return NextResponse.json(await getKawnFloor(user.id,floor as KawnFloorKey),{headers:{"Cache-Control":"private, max-age=86400","X-Robots-Tag":"noindex"}});}
 catch{return NextResponse.json({error:"Kawn reference drawing unavailable. Verify connected Drive permissions."},{status:502,headers:{"Cache-Control":"no-store"}});}
}
