import assert from "node:assert/strict";
import fs from "node:fs";
const read=p=>fs.readFileSync("src/"+p,"utf8");
const chat=read("components/FloatingAssistant.tsx"),boot=read("components/StudioBootstrap.tsx"),admin=read("components/AdminPanel.tsx"),api=read("app/api/sales-assistant/route.ts"),css=read("app/globals.css");
assert.match(boot,/if\(!bootstrap\|\|!route\)return renderWorkspace\(\)/);
assert.match(boot,/\{renderWorkspace\(\)\}[\s\S]*?<FloatingAssistant activeProject=\{projectId\|\|lastProject.current\}/);
assert.equal((boot.match(/<FloatingAssistant /g)||[]).length,1);
assert.match(admin,/<FloatingAssistant activeProject=\{id\}/);
assert.match(chat,/role="log"/);
assert.match(chat,/previousCriteria:criteria,activeProject,language/);
assert.match(chat,/runLiveBudgetSearch\(c,ac.signal/);
assert.match(chat,/go\(salesOfferHref\(r\)\)/);
assert.match(read("lib/rafiq-sales-actions.ts"),/planId:r.planId/);
assert.match(chat,/request.current\?\.abort/);
assert.match(api,/await currentUser\(\)/);
assert.match(api,/\.max\(8\)/);
assert.match(api,/\.\.\.ctx.history/);
assert.match(css,/\.floating-ai\{position:fixed;right:22px;bottom:22px/);
assert.match(css,/bottom:calc\(85px \+ env\(safe-area-inset-bottom,0px\)\)/);
assert.match(read("components/BudgetSearch.tsx"),/runLiveBudgetSearch\(c,ac.signal/);
console.log("PASS floating authenticated AI chat across workspace and admin, bounded conversation, shared live search, mobile safe area and offer links");

assert.match(read("lib/live-budget-client.ts"),/const selected=scopedProjects\(fresh,c\)/);
assert.match(chat,/needsQualification\(c\)/);
assert.match(chat,/عرض كل المتاح بدون ميزانية/);

assert.match(chat,/أنا رفيق، المساعد الذكي بتاعك، في خدمتك في أي وقت/);
assert.match(chat,/src="\/rafiq-avatar.svg"/);
assert.match(css,/\.rafiq-greeting\{position:absolute/);
