import assert from "node:assert/strict";import fs from "node:fs";
import {stockSnapshot,budgetBand,areaBand} from "../src/lib/activity-model.ts";
const u={code:"A",floor:"0",status:"Available",price:"1,000.00"};
const snap=stockSnapshot([u,{...u,code:"B",status:"Reservation"}]);assert.equal(snap['["A","0"]'].available,true);assert.equal(snap['["A","0"]'].price,"1000.00");assert.equal(snap['["B","0"]'].available,false);
assert.equal(Object.keys(stockSnapshot([u,{...u,code:"a"}])).length,0);assert.equal(stockSnapshot([{...u,price:"bad"}])['["A","0"]'].price,null);
assert.equal(budgetBand(500000),"500k-1m");assert.equal(areaBand(80),"50-99");
const read=p=>fs.readFileSync("src/"+p,"utf8");
assert.match(read("app/api/inventory/route.ts"),/await observeInventory/);assert.match(read("app/api/admin/analytics/route.ts"),/await currentAdmin/);assert.match(read("lib/issue-offer.ts"),/await recordOffer/);assert.match(read("components/StudioBootstrap.tsx"),/<InventoryNotifications/);
assert.match(read("lib/live-budget-client.ts"),/kind:"search",criteria:c,projects:checked/);
console.log("PASS stock snapshot normalization, ambiguous unit guard, aggregate analytics, owner access and notification integration");

assert.match(read("components/InventoryNotifications.tsx"),/atelier-browser-identity-v1/);
assert.match(read("lib/activity-store.ts"),/count\(DISTINCT browser_id\)/);
assert.match(read("components/UsageAnalytics.tsx"),/data.uniqueBrowsers/);
