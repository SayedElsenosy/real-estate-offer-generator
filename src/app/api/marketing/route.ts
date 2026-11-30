import {currentUser} from "@/lib/guards";
import {getGoogleAccessToken} from "@/lib/sheets";
import {marketingAssets} from "@/lib/marketing-catalog";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const headers={"Cache-Control":"private,no-store","X-Content-Type-Options":"nosniff"};
export async function GET(req:Request){
 const user=await currentUser();
 if(!user)return Response.json({error:"Unauthorized"},{status:401,headers});
 const q=new URL(req.url).searchParams;
 const asset=marketingAssets.find(a=>a.key===q.get("asset")&&a.projectId===q.get("projectId")&&!a.direct);
 if(!asset)return Response.json({error:"Unknown artwork"},{status:404,headers});
 try{
 const token=await getGoogleAccessToken(user.id);
 const original="https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(asset.driveId)+"?alt=media";
 let url=original;
 for(let i=0;i<4;i++){
 const r=await fetch(url,{redirect:"manual",cache:"no-store",headers:url===original?{Authorization:"Bearer "+token}:{},signal:AbortSignal.timeout(12000)});
 if(r.status>=300&&r.status<400){const next=new URL(r.headers.get("location")||"",url);if(next.protocol!=="https:"||!["google.com","googleapis.com","googleusercontent.com"].some(h=>next.hostname===h||next.hostname.endsWith("."+h)))throw Error("Invalid redirect");url=next.href;continue;}
 if(!r.ok||Number(r.headers.get("content-length")||0)>3000000)throw Error("Artwork unavailable");
 const b=new Uint8Array(await r.arrayBuffer());
 const valid=asset.kind==="pdf"?String.fromCharCode(...b.subarray(0,5))==="%PDF-":b[0]===255&&b[1]===216;
 if(!valid||b.length>3000000||b.length<100)throw Error("Invalid artwork");
 return new Response(b,{headers:{...headers,"Content-Type":asset.kind==="pdf"?"application/pdf":"image/jpeg","Content-Disposition":(q.get("download")==="1"?"attachment":"inline")+'; filename="'+asset.filename+'"'}});
 }
 }catch{}
 return Response.json({error:"Original marketing material unavailable"},{status:502,headers});
}
