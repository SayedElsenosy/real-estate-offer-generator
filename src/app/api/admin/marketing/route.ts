import {currentAdmin} from "@/lib/guards";
import {readMarketingLibrary,saveMarketingAsset,setMarketingHidden} from "@/lib/marketing-library-store";
import {driveFileId,mediaKind} from "@/lib/marketing-library";
import {marketingFolders,type MarketingAsset} from "@/lib/marketing-catalog";
import {getGoogleAccessToken} from "@/lib/sheets";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const headers={"Cache-Control":"private,no-store"};
const json=(data:unknown,status=200)=>Response.json(data,{status,headers});
const valid=(id:unknown):id is string=>typeof id==="string"&&Object.prototype.hasOwnProperty.call(marketingFolders,id);
export async function GET(req:Request){
 if(!await currentAdmin())return json({error:"Administrator access required"},403);
 const id=new URL(req.url).searchParams.get("projectId");
 if(!valid(id))return json({error:"Unknown project"},400);
 try{return json({assets:await readMarketingLibrary(id)});}catch{return json({error:"Could not load library"},503);}
}
export async function POST(req:Request){
 const admin=await currentAdmin();if(!admin)return json({error:"Administrator access required"},403);
 try{
 const b=await req.json(),id=b.projectId;
 if(!valid(id)||typeof b.url!=="string")return json({error:"Choose a project and Drive file"},400);
 const driveId=driveFileId(b.url);if(!driveId)return json({error:"Use a Google Drive file link, not a folder"},400);
 const token=await getGoogleAccessToken(admin.id);
 const q=new URLSearchParams({fields:"id,name,mimeType,size,trashed,capabilities(canDownload)",supportsAllDrives:"true"});
 const r=await fetch("https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(driveId)+"?"+q,{headers:{Authorization:"Bearer "+token},cache:"no-store",signal:AbortSignal.timeout(12000)});
 if(!r.ok)return json({error:"Drive file is not accessible to your connected Google account"},400);
 const f=await r.json() as {id:string;name:string;mimeType:string;size?:string;trashed?:boolean;capabilities?:{canDownload?:boolean}};
 const kind=mediaKind(f.mimeType||"");
 if(f.id!==driveId||f.trashed||!kind||!f.name||f.capabilities?.canDownload===false)return json({error:"Only downloadable images, PDFs, videos and design files are supported"},400);
 const title=typeof b.title==="string"?b.title.trim().slice(0,200):"";
 const folder=typeof b.folder==="string"?b.folder.trim().slice(0,150):"";
 const existing=(await readMarketingLibrary(id)).find(a=>a.driveId===driveId);
 const asset:MarketingAsset={key:existing?.key||"drive-"+id+"-"+driveId,projectId:id,driveId,en:title||f.name,ar:title||f.name,kind,filename:f.name,direct:true,mime:f.mimeType,size:Number(f.size)||0,folder:folder||existing?.folder||"ADMIN"};
 await saveMarketingAsset(asset);
 return json({assets:await readMarketingLibrary(id)});
 }catch{return json({error:"Could not save marketing file"},503);}
}
export async function PATCH(req:Request){
 if(!await currentAdmin())return json({error:"Administrator access required"},403);
 try{
 const b=await req.json();if(!valid(b.projectId)||typeof b.driveId!=="string"||typeof b.hidden!=="boolean")return json({error:"Invalid request"},400);
 const a=(await readMarketingLibrary(b.projectId)).find(a=>a.driveId===b.driveId);
 if(!a)return json({error:"File not found"},404);
 await setMarketingHidden(b.projectId,b.driveId,b.hidden);
 return json({assets:await readMarketingLibrary(b.projectId)});
 }catch{return json({error:"Could not update library"},503);}
}
