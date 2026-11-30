import {projectAssets,type MarketingAsset} from "./marketing-catalog.ts";
export type LibraryRow={projectId:string;driveId:string;hidden:boolean;asset:MarketingAsset|null};
export type LibraryItem=MarketingAsset & {hidden:boolean};
export function mergeLibrary(projectId:string,rows:LibraryRow[]):LibraryItem[]{
 const m=new Map<string,LibraryItem>(projectAssets(projectId).map(a=>[a.driveId,{...a,hidden:false}]));
 for(const row of rows){
 if(row.projectId!==projectId)continue;
 const a=row.asset||m.get(row.driveId);
 if(a)m.set(row.driveId,{...a,projectId,driveId:row.driveId,hidden:row.hidden});
 }
 return [...m.values()];
}
export function driveFileId(value:string):string|null{
 const v=value.trim();if(/^[A-Za-z0-9_-]{15,150}$/.test(v))return v;
 try{const u=new URL(v);if(u.protocol!=="https:"||u.hostname!=="drive.google.com")return null;
 const id=/^\/file\/d\/([A-Za-z0-9_-]+)(?:\/|$)/.exec(u.pathname)?.[1]||(["/open","/uc"].includes(u.pathname)?u.searchParams.get("id"):null);
 return id&&/^[A-Za-z0-9_-]{15,150}$/.test(id)?id:null;}catch{return null;}
}
export function mediaKind(mime:string):MarketingAsset["kind"]|null{
 return ["image/jpeg","image/png","image/webp","image/gif","image/heic","image/heif","image/tiff"].includes(mime)?"image":mime==="application/pdf"?"pdf":mime.startsWith("video/")?"video":["application/postscript","application/illustrator","image/vnd.adobe.photoshop"].includes(mime)?"design":null;
}
