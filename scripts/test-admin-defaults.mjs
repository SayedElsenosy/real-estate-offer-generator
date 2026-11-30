import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=(name)=>readFileSync("src/"+name,"utf8");
const admin=read("components/AdminPanel.tsx");
const page=read("app/admin/page.tsx");
const lang=read("components/LanguageProvider.tsx");
const share=read("components/ShareLinkButton.tsx");
const home=read("app/page.tsx");
const shared=read("components/SharedLanding.tsx");
const sharedPage=read("app/shared/page.tsx");
const sidebar=read("components/Sidebar.tsx");
const entry=read("components/PrivateAccessEntry.tsx");
const linkApi=read("app/api/access/owner-link/route.ts");
assert.match(linkApi,/\/access#key=/,"Existing shared URL format and token must remain unchanged.");
assert.match(entry,/fragment\.get\("key"\)/,"Existing private-link fragment must still be accepted.");
assert.match(entry,/history\.replaceState\(null, "", "\/access"\)/,
  "Remove secret fragment from browser history before verifying access.");
const adminLogin=read("app/admin/login/page.tsx");
const authModule=read("auth.ts");
const publicEntry=read("app/public-entry/route.ts");
assert.match(home,/redirect\("\/public-entry"\)/,"Root must redirect to safe public entry.");
assert.match(publicEntry,/issueSharedAccessCookie\(\)/,"Server must issue restricted shared-access cookie.");
assert.match(publicEntry,/NextResponse\.redirect\(new URL\("\/shared",req\.url\)/,
  "Public entry must forward to the shared viewer, never the admin.");
assert.doesNotMatch(home+publicEntry,/access#key=" \+|encodeURIComponent\(token\)|process\.env\.SHARED_ACCESS_TOKEN/,
  "Root or public entry must never disclose the permanent private-link key.");
assert.doesNotMatch(home,/await auth\(|await signIn\(|await signOut\(/,
  "Public root must not invoke Google OAuth or database auth.");
assert.match(page,/redirect\("\/admin\/login"\)/,
  "Unauthenticated /admin must route to independent owner Google login.");
assert.match(adminLogin,/await signIn\("google", \{ redirectTo: "\/admin" \}\)/,
  "Owner login must return directly to /admin, not the public root.");
assert.match(authModule,/pages:\s*\{\s*signIn:\s*"\/admin\/login"/,
  "OAuth sign-in errors and prompts must never redirect to public root.");
assert.match(page,/await signOut\(\{ redirectTo: "\/admin\/login" \}\)/,
  "Owner retains a sign-out action on the administrator page.");
assert.match(sharedPage,/force-static/,"Shared landing must stay a lightweight static shell.");
assert.match(shared,/fetch\("\/api\/access"/,"Shared portal must verify its cookie.");
assert.match(shared,/data\.active/,"Shared portal must reject visitors without permission.");
assert.doesNotMatch(shared,/signOut|Sign out/,"Shared portal must not offer owner logout.");
assert.match(entry,/location\.replace\("\/shared"\)/,"Access links must enter shared portal.");
assert.match(sidebar,/href: shared \? "\/shared" : "\/studio"/,
  "Shared sidebar overview must not route users back to the owner homepage.");
assert.match(sidebar,/href=\{shared \? "\/shared" : "\/studio"\}/,
  "Shared brand link must not route users back to the owner homepage.");

assert.match(admin,/items\.find\(p=>p\.id==="cairo-plaza"\)\?\.id\s*\|\|\s*items\[0\]/);
assert.match(admin,/<details className="panel"/);
assert.match(admin,/<ShareLinkButton\s*\/>/);
assert.doesNotMatch(page,/ShareLinkButton|padding:"18px 28px"/);
assert.match(page,/<AdminPanel email=/);
assert.match(lang,/useState<Language>\("ar"\)/);
assert.match(lang,/localStorage\.getItem\("atelier-language"\)/);
assert.match(lang,/localStorage\.setItem\("atelier-language",v\)/);
assert.doesNotMatch(lang,/localStorage\.getItem\("offer_atelier_language_v2"\)/);
assert.match(share,/useLanguage\(\)/);
console.log("PASS: Cairo Plaza default in Admin, private link within layout, Arabic initial locale with saved preference, bilingual sharing, safe public-entry cookie, separate owner OAuth, and original shared-access URL.");
