import assert from "node:assert/strict";import fs from "node:fs";import {projectSummary} from "../src/lib/project-summary.ts";import {projectAssets,marketingAssets} from "../src/lib/marketing-catalog.ts";import {readWorkspaceRoute,workspaceHref} from "../src/lib/workspace-navigation.ts";
const s=projectSummary([{status:"Available",price:"6,112,000",area:"173",type:"Apartment"},{status:"Reservation",price:"900000",area:"25"},{status:"Blocked",price:"5",area:"1"},{status:"Available",price:"7,000,000",area:"200",type:"Apartment"}]);
assert.equal(s.available,2);assert.equal(s.reserved,1);assert.equal(s.closed,1);assert.deepEqual(s.price,[6112000,7000000]);assert.deepEqual(s.area,[173,200]);assert.deepEqual(s.types,[["Apartment",2]]);
for(const v of ["overview","marketing"]){const u=new URL(workspaceHref(v,"vida"),"https://example.com");assert.equal(readWorkspaceRoute(u.pathname,u.search).view,v);}
assert.equal(projectAssets("nasa").length,30);assert.ok(projectAssets("vida").length>=4);assert.equal(new Set(marketingAssets.map(a=>a.key)).size,marketingAssets.length);
const api=fs.readFileSync("src/app/api/marketing/route.ts","utf8");assert.match(api,/await currentUser\(\)/);assert.match(api,/a.projectId===q.get\("projectId"\)/);assert.match(api,/private,no-store/);
const manifest=JSON.parse(fs.readFileSync("public/atelier.webmanifest","utf8"));assert.equal(manifest.display,"standalone");assert.ok(manifest.icons.some(i=>i.sizes==="192x192"));const sw=fs.readFileSync("public/atelier-sw.js","utf8");assert.match(sw,/u.pathname.startsWith\("\/api\/"\)/);assert.doesNotMatch(sw,/cache.put/);
console.log("PASS project dashboard available-only ranges, original curated materials, authenticated downloads and non-sensitive PWA offline shell");

const expected={nasa:30,"cairo-plaza":35,vida:46,aqmar:124,kawn:175,panorama:2,company:2};
for(const [id,min] of Object.entries(expected))assert.ok(projectAssets(id).length>=min,id+" source files retained");
assert.equal(new Set(marketingAssets.map(a=>a.projectId+":"+a.driveId)).size,marketingAssets.length);
assert.ok(marketingAssets.every(a=>a.mime!=="application/vnd.google-apps.spreadsheet"));
assert.ok(projectAssets("kawn").filter(a=>a.kind==="video").length>=40);
assert.match(api,/image\/png/);assert.match(api,/filename\*=UTF-8/);
const hub=fs.readFileSync("src/components/ProjectHub.tsx","utf8");assert.match(hub,/pageSize=12/);assert.match(hub,/libraryOnly/);
console.log("PASS complete multi-project marketing catalog, separate project-only libraries, filters, previews and original media links",marketingAssets.length);

import {mergeLibrary,driveFileId,mediaKind} from "../src/lib/marketing-library.ts";
const club="1GDPqcCAM8qzrnIoHiy43TXbCGiI5lWnz";
const hidden=mergeLibrary("vida",[{projectId:"vida",driveId:club,hidden:true,asset:null}]);
assert.equal(hidden.find(a=>a.driveId===club).hidden,true);
assert.ok(!hidden.filter(a=>!a.hidden).some(a=>a.driveId===club));
assert.equal(mergeLibrary("vida",[{projectId:"vida",driveId:club,hidden:false,asset:null}]).find(a=>a.driveId===club).hidden,false);
assert.equal(driveFileId("https://drive.google.com/file/d/"+club+"/view"),club);
assert.equal(driveFileId("https://evil.example/file/d/"+club),null);
assert.equal(driveFileId("https://drive.google.com/drive/folders/"+club),null);
assert.equal(mediaKind("application/vnd.google-apps.spreadsheet"),null);
const adminApi=fs.readFileSync("src/app/api/admin/marketing/route.ts","utf8");
assert.equal((adminApi.match(/await currentAdmin\(\)/g)||[]).length,3);
assert.match(api,/filter\(a=>!a.hidden\)/);
assert.match(hub,/fetch\("\/api\/marketing\?projectId="/);
assert.match(fs.readFileSync("src/components/AdminPanel.tsx","utf8"),/<MarketingAdmin projects=\{items\}/);
console.log("PASS database-backed marketing admin, hidden asset enforcement, restoration, Drive file validation and owner authorization");

import {projectBrand,brandImageUrl} from "../src/lib/project-branding.ts";
for(const id of ["cairo-plaza","kawn","nasa","vida","aqmar","panorama","company"]){
 const brand=projectBrand[id];assert.ok(brand.logo,id+" logo");
 for(const image of [brand.logo,brand.cover].filter(Boolean)){
 assert.ok(projectAssets(id).some(a=>a.key===image.key),id+" registered original artwork "+image.key);
 assert.ok(brandImageUrl(id,image).startsWith("/api/marketing?"));
 }
}
const cards=fs.readFileSync("src/components/HomeProjectCards.tsx","utf8");
assert.match(cards,/filter\(u=>isAvailable\(u.status\)\)/);
assert.match(cards,/available:null/);assert.match(cards,/30000/);
const lang=fs.readFileSync("src/components/LanguageProvider.tsx","utf8");
assert.match(lang,/useState<Language>\("ar"\)/);
assert.match(lang,/localStorage.setItem\("atelier-language",v\)/);
assert.match(fs.readFileSync("src/app/layout.tsx","utf8"),/<html lang="ar" dir="rtl">/);
console.log("PASS portfolio original project logos and covers, live availability, Arabic default and persistent language preference");
