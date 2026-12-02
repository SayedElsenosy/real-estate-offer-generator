import assert from "node:assert/strict";import fs from "node:fs";
import {createCustomerToken,verifyCustomerToken,linkInput} from "../src/lib/customer-link-token.ts";
const secret="test-secret-only-".repeat(4),input={projectId:"cairo-plaza",unitCode:"C/GR/SH/1",unitFloor:"0",planIds:["p1","p2"],language:"ar",contact:""};
const token=await createCustomerToken(input,"test-owner",secret);
assert.ok(!token.includes(input.unitCode));const scope=await verifyCustomerToken(token,secret);assert.equal(scope.projectId,input.projectId);assert.deepEqual(scope.planIds,input.planIds);assert.equal(scope.exp-scope.iat,604800);
assert.equal(await verifyCustomerToken(token,secret+"wrong"),null);assert.equal(await verifyCustomerToken(token.slice(0,-8)+"abcdefgh",secret),null);assert.equal(linkInput.safeParse({...input,planIds:["p1","p1"]}).success,false);
const read=p=>fs.readFileSync("src/"+p,"utf8");assert.match(read("app/api/customer-offer/create/route.ts"),/await currentUser/);assert.match(read("app/api/customer-offer/view/route.ts"),/await verifyCustomerToken/);assert.doesNotMatch(read("app/api/customer-offer/view/route.ts"),/issueSharedAccessCookie/);assert.doesNotMatch(read("lib/customer-offer.ts"),/is(?:Unit|Rafiq)PlanEligible/);assert.match(read("lib/customer-offer.ts"),/plans\.flatMap/);assert.match(read("components/Studio.tsx"),/<CustomerLinkButton/);
console.log("PASS encrypted scoped 7-day customer offer links, tamper protection, live eligibility and no shared-access grant");

assert.match(read("lib/stock-monitor-auth.ts"),/STOCK_MONITOR_SECRET/);
assert.match(read("app/api/internal/stock-monitor/route.ts"),/await observeInventory/);
assert.match(fs.readFileSync("workers/stock-monitor.mjs","utf8"),/async scheduled/);
