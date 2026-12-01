import assert from "node:assert/strict";
import fs from "node:fs";
import {readWorkspaceRoute,workspaceHref,workspaceSessionHref,workspaceProject} from "../src/lib/workspace-navigation.ts";
const cases=[["/studio","?projectId=aqmar","studio"],["/plans","?projectId=aqmar","plans"],["/studio","?projectId=aqmar&view=overview","overview"],["/studio","?projectId=aqmar&view=marketing","marketing"],["/studio","?view=search","search"],["/studio","?view=compare","compare"],["/studio","?view=content&projectId=aqmar&unitCode=1-01&unitFloor=Ground&planId=p1","content"],["/shared","","home"]];
for(const [path,search,view] of cases){
 const route=readWorkspaceRoute(path,search);assert.equal(route.view,view);
 for(const entry of ["/shared","/studio","/plans"]){const href=workspaceSessionHref(entry,route);assert.equal(href.split("?")[0],entry);assert.deepEqual(readWorkspaceRoute(entry,href.includes("?")?href.slice(href.indexOf("?")):""),route);}
}
assert.equal(workspaceProject(readWorkspaceRoute("/plans",""),["aqmar","cairo-plaza"],"aqmar"),"aqmar");
assert.equal(workspaceHref("plans","aqmar"),"/plans?projectId=aqmar");
const read=p=>fs.readFileSync("src/"+p,"utf8");
const boot=read("components/StudioBootstrap.tsx");
assert.equal((boot.match(/<Sidebar /g)||[]).length,1);
assert.match(boot,/workspaceSessionHref\(entryPath.current/);
assert.match(boot,/className="shell workspace-shell" onClickCapture=\{workspaceClick\}/);
assert.match(boot,/className="project-tabs workspace-section-tabs"/);
assert.match(boot,/hidden=\{route.view!=="studio"\}/);
assert.match(boot,/hidden=\{route.view!=="plans"\}/);
assert.match(boot,/key=\{JSON.stringify\(requested\)\}/);
assert.match(boot,/const inventory=useLiveInventory\(projectId,includeFloors\)/);
assert.match(boot,/link.target&&link.target!=="_self"/);
for(const name of ["Studio","ArchitecturalPlan","ProjectHub","BudgetSearch","ComparisonWorkspace","MarketingContentStudio"])assert.doesNotMatch(read("components/"+name+".tsx"),/<Sidebar /);
assert.match(read("app/globals.css"),/\.workspace-shell \[hidden\]\{display:none!important\}/);
assert.match(read("app/globals.css"),/\.workspace-toolbar-actions>\.atelier-favorites,\.workspace-toolbar-actions>\.atelier-notifications\{position:static/);
console.log("PASS persistent sales shell, stable pathname, backward-compatible deep links, project tabs, retained selection and non-overlapping toolbar");
