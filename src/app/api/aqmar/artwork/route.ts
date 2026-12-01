import {NextRequest,NextResponse} from "next/server";
import {currentUser} from "@/lib/guards";
import {readAqmarArtwork} from "@/lib/aqmar-artwork";
import {aqmarArtworkIds} from "@/lib/aqmar-artwork-assets";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(req:NextRequest){
 const user=await currentUser();
 if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const key=req.nextUrl.searchParams.get("key")||"";
 if(!Object.hasOwn(aqmarArtworkIds,key))return NextResponse.json({error:"Unmapped original drawing"},{status:404});
 try{return new Response(new Uint8Array(await readAqmarArtwork(user.id,key)),{headers:{"Content-Type":"image/jpeg","Cache-Control":"private,max-age=300","X-Content-Type-Options":"nosniff"}});}
 catch{return NextResponse.json({error:"Original drawing unavailable"},{status:502,headers:{"Cache-Control":"private,no-store"}});}
}