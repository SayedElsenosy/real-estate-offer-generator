import {currentUser} from "@/lib/guards";
import {getGoogleAccessToken} from "@/lib/sheets";
import {readMarketingLibrary} from "@/lib/marketing-library-store";
import {marketingFolders} from "@/lib/marketing-catalog";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const headers={"Cache-Control":"private,no-store","X-Content-Type-Options":"nosniff"};
export async function GET(req:Request){
 const user=await currentUser();
 if(!user)return Response.json({error:"Unauthorized"},{status:401,headers});
 const q=new URL(req.url).searchParams;
 const projectId=q.get("projectId");
 if(!projectId||!Object.prototype.hasOwnProperty.call(marketingFolders,projectId))return Response.json({error:"Unknown project"},{status:404,headers});
 let marketingAssets;try{marketingAssets=(await readMarketingLibrary(projectId)).filter(a=>!a.hidden);}catch{return Response.json({error:"Library unavailable"},{status:503,headers});}
 if(!q.has("asset"))return Response.json({assets:marketingAssets},{headers});
 const asset=marketingAssets.find(a=>a.key===q.get("asset")&&a.projectId===q.get("projectId")&&(!a.direct||(q.get("preview")==="1"&&a.kind==="image"&&["image/jpeg","image/png"].includes(a.mime||"")&&!!a.size&&a.size<=3000000)));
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
 const mime=asset.mime||(asset.kind==="pdf"?"application/pdf":"image/jpeg");
 const valid=mime==="application/pdf"?String.fromCharCode(...b.subarray(0,5))==="%PDF-":mime==="image/png"?[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v):mime==="image/jpeg"&&b[0]===255&&b[1]===216;
 if(!valid||b.length>3000000||b.length<100)throw Error("Invalid artwork");
 return new Response(b,{headers:{...headers,"Content-Type":mime,"Content-Disposition":(q.get("download")==="1"?"attachment":"inline")+"; filename*=UTF-8''"+encodeURIComponent(asset.filename)}});
 }
 }catch{}
 return Response.json({error:"Original marketing material unavailable"},{status:502,headers});
}
