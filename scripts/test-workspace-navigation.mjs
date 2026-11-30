import assert from "node:assert/strict";
import fs from "node:fs";
import {readWorkspaceRoute,workspaceHref,workspaceProject} from "../src/lib/workspace-navigation.ts";
const ids=["cairo-plaza","vida","kawn","nasa","aqmar"];
for(const id of ids){
 for(const view of ["studio","plans"]){
  const url=new URL(workspaceHref(view,id),"https://example.com");
  const route=readWorkspaceRoute(url.pathname,url.search);
  assert.equal(route.view,view);assert.equal(workspaceProject(route,ids),id);
 }
}
assert.equal(workspaceProject(readWorkspaceRoute("/plans",""),ids,"kawn"),"kawn");
assert.equal(workspaceProject(readWorkspaceRoute("/plans","?projectId=unknown"),ids),"");
assert.equal(readWorkspaceRoute("/shared","").view,"home");
assert.equal(readWorkspaceRoute("/studio","").view,"home");
assert.equal(readWorkspaceRoute("/studio","?projectId=vida&unitCode=25-05&unitFloor=Ground").unitCode,"25-05");
const read=p=>fs.readFileSync("src/"+p,"utf8");
const boot=read("components/StudioBootstrap.tsx");
assert.match(boot,/history\.pushState/);assert.match(boot,/addEventListener\("popstate"/);
assert.match(boot,/onClickCapture=\{workspaceClick\}/);
assert.match(boot,/const inventory=useLiveInventory\(projectId,includeFloors\)/);
assert.match(boot,/credentials: "same-origin"/);
assert.match(read("app/plans/page.tsx"),/force-static/);
assert.match(read("components/Sidebar.tsx"),/href: "\/plans"\+\(projectId/);
assert.match(read("components/Studio.tsx"),/onProjectChange/);
assert.match(read("components/ArchitecturalPlan.tsx"),/onProjectChange/);
console.log("PASS shared client workspace navigation, selected project across pages, history and one inventory poll");
