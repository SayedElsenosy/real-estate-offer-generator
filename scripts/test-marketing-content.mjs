import assert from "node:assert/strict";
import fs from "node:fs";
import {marketingCopy,posterFacts} from "../src/lib/marketing-copy.ts";
import {readWorkspaceRoute,workspaceHref} from "../src/lib/workspace-navigation.ts";
const facts={project:"AQMAR",checkedAt:Date.parse("2026-12-01T10:00:00Z"),unit:{code:"1-01",floor:"Ground",area:"98.13",type:"Apartment"},plan:{name:"Approved plan",originalPrice:"5000000.00",price:"4000000.00",discountPct:"20",down:"600000.00",secondDown:"200000.00",secondOffset:3,maintenance:"400000.00",months:78,interval:3,minInstallment:133333.33,maxInstallment:133333.41,deliveryDate:"2030-06-01"}};
for(const channel of ["facebook","whatsapp","broker"]){
const en=marketingCopy(facts,channel,false),ar=marketingCopy(facts,channel,true);
assert.match(en,/4,000,000 EGP/);assert.match(en,/Second down payment: 200,000 EGP · 3 months/);assert.match(en,/Maintenance \(separate\)/);assert.match(en,/Not a reservation/);
assert.match(ar,/المقدم الثاني/);assert.match(ar,/الصيانة منفصلة/);assert.match(ar,/الخصم المعتمد/);
assert.doesNotMatch(en,/guaranteed|last chance|guaranteed return/i);
}
assert.match(posterFacts(facts,false).join("\n"),/Maintenance separate/);
const project={project:"KA WN",checkedAt:facts.checkedAt,summary:{count:5,minArea:40,maxArea:120,minPrice:3000000,maxPrice:9000000}};
assert.match(marketingCopy(project,"facebook",false),/Available list-price range/);
assert.doesNotMatch(marketingCopy(project,"facebook",false),/Initial down payment/);
assert.equal(readWorkspaceRoute("/studio","?view=content&projectId=aqmar&unitCode=1-01&unitFloor=Ground&planId=p1").planId,"p1");
assert.equal(workspaceHref("content","aqmar"),"/studio?view=content&projectId=aqmar");
const api=fs.readFileSync("src/app/api/marketing-content/route.ts","utf8"),ui=fs.readFileSync("src/components/MarketingContentStudio.tsx","utf8");
assert.match(api,/await currentUser\(\)/);assert.match(api,/!d.available\|\|d.options.length!==1/);assert.match(api,/getRecentInventory\(user.id,p.spreadsheetId,p.sheetRange,p.name,true\)/);
assert.match(ui,/\/api\/marketing\?/);assert.match(ui,/canvas.toDataURL\("image\/png"\)/);assert.match(ui,/navigator.canShare/);
console.log("PASS verified bilingual marketing copy, exact approved terms, original artwork export and route preselection");
