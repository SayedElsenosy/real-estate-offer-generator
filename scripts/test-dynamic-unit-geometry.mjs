import assert from "node:assert/strict";
import {dynamicUnitShapes,equalPolygonParts} from "../src/lib/dynamic-unit-geometry.ts";
const p={code:"A/FR/SR/22",d:"M0,0L12,0L12,6L0,6Z"};
const row=code=>({code,floor:"1"});
let r=dynamicUnitShapes([p],[row(p.code+"A"),row(p.code+"B")]);
assert.equal(r.length,2);assert.ok(r.every(x=>x.dynamicPartition));assert.equal(r[0].d,"M0,0L6,0L6,6L0,6Z");assert.equal(r[1].d,"M6,0L12,0L12,6L6,6Z");
assert.equal(dynamicUnitShapes([p],[row(p.code+"A")]).length,1);
assert.equal(dynamicUnitShapes([p],[row(p.code),row(p.code+"A"),row(p.code+"B")]).length,1);
assert.equal(dynamicUnitShapes([p],[row(p.code+"A"),row(p.code+"A"),row(p.code+"B")]).length,1);
assert.equal(dynamicUnitShapes([p],[row(p.code+"A"),row(p.code+"B"),row(p.code+"C")]).length,3);
const merged=dynamicUnitShapes(r,[row(p.code)]);assert.equal(merged.length,1);assert.ok(merged[0].dynamicMerge);
assert.equal(dynamicUnitShapes([p],[row(p.code)]).length,1);
assert.equal(equalPolygonParts("M0,0C1,1 2,2 3,3Z",2),null);
console.log("PASS universal dynamic unit geometry, conflicts, original boundaries, split and merge");

// Tall shop: the cut must run top-to-bottom, not across the width.
const tall={code:"T/01",d:"M0,0L6,0L6,12L0,12Z"};
const tallParts=dynamicUnitShapes([tall],[row("T/01A"),row("T/01B")]);
assert.equal(tallParts.length,2);
assert.equal(tallParts[0].d,"M0,0L3,0L3,12L0,12Z");
assert.equal(tallParts[1].d,"M3,0L6,0L6,12L3,12Z");
const tallThree=dynamicUnitShapes([tall],[row("T/01A"),row("T/01B"),row("T/01C")]);
assert.equal(tallThree.length,3);
assert.equal(tallThree[1].d,"M2,0L4,0L4,12L2,12Z");
// U-shaped outline rotated: unsafe vertical cut must not silently turn horizontal.
assert.equal(equalPolygonParts("M0,0L10,0L10,2L2,2L2,8L10,8L10,10L0,10Z",2),null);
console.log("PASS vertical-only automatic partition, tall shops and no horizontal fallback");
