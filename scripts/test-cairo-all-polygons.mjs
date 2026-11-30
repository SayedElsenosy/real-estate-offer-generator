import assert from "node:assert/strict";
import fs from "node:fs";
const floorIds=["-1","0","1","2","3","4","5","6"];
const expected={"-1":18,"0":283,"1":259,"2":67,"3":35,"4":37,"5":37,"6":37};
const qualified=/^M[-\d.,L\s]+Z$/;
let sum=0,reviews=0,missing=0;
for(const floor of floorIds){
 const file=`src/data/cairo-svg-floor-${floor}.json`;
 const data=JSON.parse(fs.readFileSync(file,"utf8"));
 assert.equal(data.units.length,expected[floor],`Incorrect unit count on floor ${floor}`);
 const unique=new Set();
 for(const u of data.units){
  assert.equal(typeof u.code,"string");
  assert.ok(!unique.has(u.code),`Duplicate: ${u.code}`);
  unique.add(u.code);
  assert.equal(typeof u.d,"string",`Missing polygon for ${u.code}`);
  assert.ok(qualified.test(u.d),`Invalid SVG path for ${u.code}`);
  if(u.status==="REVIEW")reviews++;
  sum++;
 }
 console.log(`PASS floor ${floor}: ${data.units.length} polygons`);
}
assert.equal(sum,773);
const component=fs.readFileSync("src/components/CairoPlazaInteractiveMap.tsx","utf8");
assert.ok(!component.includes("<circle r={isSelected"),"Legacy marker still present");
assert.ok(!component.includes("return <g key={shape.code}"),"Legacy marker branch still present");
console.log(`PASS: ${sum} interactive polygons, zero marker fallbacks, ${reviews} review-tagged boundaries`);

import {execFileSync} from "node:child_process";
execFileSync(process.execPath,["--experimental-strip-types","scripts/test-cairo-geometry-match.mjs"],{stdio:"inherit"});

const ground=JSON.parse(fs.readFileSync("src/data/cairo-svg-floor-0.json","utf8"));
const a=ground.units.find(u=>u.code==="C/GR/SH/16A"),b=ground.units.find(u=>u.code==="C/GR/SH/16B");
assert.equal(a.printed,37);assert.equal(b.printed,38);assert.equal(a.status,"REVIEW");assert.equal(b.status,"REVIEW");
assert.ok(!ground.units.some(u=>u.code==="C/GR/SH/16"));
assert.ok(Math.abs(a.area+b.area-49.17)<0.1);

execFileSync(process.execPath,["--experimental-strip-types","scripts/test-dynamic-unit-geometry.mjs"],{stdio:"inherit"});

execFileSync(process.execPath,["--experimental-strip-types","scripts/test-inventory-map-state.mjs"],{stdio:"inherit"});

execFileSync(process.execPath,["--experimental-strip-types","scripts/test-kawn-plan.mjs"],{stdio:"inherit"});

execFileSync(process.execPath,["--experimental-strip-types","scripts/test-vida-branded-offer.mjs"],{stdio:"inherit"});

execFileSync(process.execPath,["--experimental-strip-types","scripts/test-inventory-columns.mjs"],{stdio:"inherit"});

execFileSync(process.execPath,["scripts/test-mobile-navigation.mjs"],{stdio:"inherit"});

execFileSync(process.execPath,["--experimental-strip-types","scripts/test-workspace-navigation.mjs"],{stdio:"inherit"});

execFileSync(process.execPath,["--experimental-strip-types","scripts/test-project-hub.mjs"],{stdio:"inherit"});

execFileSync(process.execPath,["--experimental-strip-types","scripts/test-budget-search.mjs"],{stdio:"inherit"});

execFileSync(process.execPath,["scripts/test-floating-assistant.mjs"],{stdio:"inherit"});

execFileSync(process.execPath,["--experimental-strip-types","scripts/test-assistant-intent.mjs"],{stdio:"inherit"});

execFileSync(process.execPath,["--experimental-strip-types","scripts/test-unit-plan-eligibility.mjs"],{stdio:"inherit"});

execFileSync(process.execPath,["--experimental-strip-types","scripts/test-activity.mjs"],{stdio:"inherit"});

execFileSync(process.execPath,["--experimental-strip-types","scripts/test-customer-link.mjs"],{stdio:"inherit"});

execFileSync(process.execPath,["--experimental-strip-types","scripts/test-favorites.mjs"],{stdio:"inherit"});

execFileSync(process.execPath,["--experimental-strip-types","scripts/test-web-push.mjs"],{stdio:"inherit"});

execFileSync(process.execPath,["--experimental-strip-types","scripts/test-assistant-project-facts.mjs"],{stdio:"inherit"});
