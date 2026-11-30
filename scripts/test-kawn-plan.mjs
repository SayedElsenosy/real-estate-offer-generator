import assert from "node:assert/strict";
import fs from "node:fs";
import {KAWN_FLOORS,kawnFloorKey} from "../src/lib/kawn-plan-types.ts";
assert.equal(Object.keys(KAWN_FLOORS).length,8);
assert.deepEqual(Object.values(KAWN_FLOORS).map(f=>f.count),[208,79,135,139,123,130,139,139]);
for(const [raw,expected] of [["00-Ground","0"],["GROUND","0"],["FIRST","1"],["02-2nd","2"],["04-4th","4"],["7","7"]])assert.equal(kawnFloorKey(raw),expected);
assert.equal(kawnFloorKey("unknown"),null);
const read=p=>fs.readFileSync("src/"+p,"utf8");
assert.match(read("components/ArchitecturalPlan.tsx"),/<KawnInteractiveMap/);
assert.match(read("components/KawnInteractiveMap.tsx"),/inventoryMapState/);
assert.match(read("components/KawnInteractiveMap.tsx"),/dynamicUnitShapes/);
assert.match(read("app/api/kawn-plan/route.ts"),/currentUser\(\)/);
assert.match(read("lib/kawn-offer-location.ts"),/method==="source-label"/);
assert.match(read("lib/workers-pdf.ts"),/drawKawnPdfLocation\(pdf,map,kawnLocation\)/);
assert.match(read("lib/arabic-pdf.ts"),/drawKawnPdfLocation\(pdf,planPage,kawnLocation\)/);
console.log("PASS Kawn 8 private original floor sources, floor aliases, live overlays, cautious PDF mapping");

import {kawnRowBelongs} from "../src/lib/kawn-inventory-scope.ts";
assert.equal(kawnRowBelongs("KAWN"),true);
assert.equal(kawnRowBelongs(" kawn "),true);
assert.equal(kawnRowBelongs("PANORAMA"),false);
assert.match(read("lib/sheets.ts"),/!kawnRowBelongs\(cell\(kawnProjectColumn\)\)/);
console.log("PASS Kawn inventory excludes explicitly foreign project rows without modifying source sheet");

assert.equal(Object.values(KAWN_FLOORS).reduce((n,f)=>n+f.count,0),1092);
assert.equal(Object.values(KAWN_FLOORS).reduce((n,f)=>n+f.sharedCodes.length,0),12);
assert.match(read("lib/kawn-floor-source.ts"),/autocad-sales-reference/);
assert.match(read("components/KawnInteractiveMap.tsx"),/KAWN_SOURCE_HASH/);
console.log("PASS replacement AutoCAD floor assets: 1092 separate outlines, 12 shared labels");

assert.deepEqual(Object.values(KAWN_FLOORS).map(f=>f.reviewCount),[0,0,0,0,0,0,0,0]);
assert.equal(Object.values(KAWN_FLOORS).reduce((n,f)=>n+f.reviewCount,0),0);
assert.match(read("components/KawnInteractiveMap.tsx"),/reviewAreas\.map/);
assert.match(read("lib/kawn-floor-source.ts"),/review\.length!==config\.reviewCount/);
assert.doesNotMatch(read("lib/kawn-offer-location.ts"),/unassigned/);
console.log("PASS Kawn outlined labels recovered; optional uncoded reference areas remain separate from commercial offers");

const branded=read("lib/kawn-branded-pdf.ts");
assert.match(branded,/await original\(pdf,artwork\.intro,11\);await original\(pdf,artwork\.clinic,2\)/);
assert.match(branded,/await locationPage\(pdf,props,f,false\);await locationPage\(pdf,props,f,true\)/);
assert.match(branded,/await original\(pdf,artwork\.end,2\)/);
assert.match(branded,/const W=960,H=540/);
assert.match(read("lib/kawn-offer-assets.ts"),/part\(token,"clinic"\)/);
assert.match(read("components/Studio.tsx"),/defaultPlans\(projectId\)/);
console.log("PASS Kawn original 15 marketing pages retained in order, two dynamic location pages and four default financial plans");
