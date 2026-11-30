import {neon} from "@neondatabase/serverless";
import {mergeLibrary,type LibraryRow} from "@/lib/marketing-library";
import type {MarketingAsset} from "@/lib/marketing-catalog";
function sql(){const url=process.env.DATABASE_URL;if(!url)throw Error("Database unavailable");return neon(url);}
export async function readMarketingLibrary(projectId:string){
 const rows=await sql().query('SELECT "projectId","driveId","hidden","asset" FROM "MarketingLibraryOverride" WHERE "projectId"=$1',[projectId]) as LibraryRow[];
 return mergeLibrary(projectId,rows);
}
export async function saveMarketingAsset(asset:MarketingAsset){
 await sql().query('INSERT INTO "MarketingLibraryOverride" ("projectId","driveId","hidden","asset") VALUES ($1,$2,false,$3::jsonb) ON CONFLICT ("projectId","driveId") DO UPDATE SET "hidden"=false,"asset"=EXCLUDED."asset","updatedAt"=now()',[asset.projectId,asset.driveId,JSON.stringify(asset)]);
}
export async function setMarketingHidden(projectId:string,driveId:string,hidden:boolean){
 await sql().query('INSERT INTO "MarketingLibraryOverride" ("projectId","driveId","hidden") VALUES ($1,$2,$3) ON CONFLICT ("projectId","driveId") DO UPDATE SET "hidden"=EXCLUDED."hidden","updatedAt"=now()',[projectId,driveId,hidden]);
}
