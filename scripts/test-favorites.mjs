import assert from "node:assert/strict";import fs from "node:fs";import {normalizeFavorites,toggleFavorite,favoriteKey} from "../src/lib/favorites.ts";
const a={projectId:"kawn",code:"A",floor:"0"},b={...a,projectId:"cairo-plaza"};
assert.equal(normalizeFavorites([a,{...a,code:"a",price:"100"},b]).length,2);
assert.deepEqual(Object.keys(normalizeFavorites([{...a,price:"100"}])[0]),["projectId","code","floor"]);
assert.equal(toggleFavorite([a,b],{...a,code:"a"}).length,1);assert.notEqual(favoriteKey(a),favoriteKey(b));
const read=p=>fs.readFileSync("src/"+p,"utf8");assert.doesNotMatch(read("components/FavoritesPanel.tsx"),/is(?:Unit|Rafiq)PlanEligible/);assert.match(read("components/FavoritesPanel.tsx"),/e\.project\?\.paymentPlans\|\|\[\]/);assert.match(read("components/FavoritesPanel.tsx"),/budgetSchedule/);assert.match(read("components/Studio.tsx"),/<FavoriteButton/);assert.match(read("components/StudioBootstrap.tsx"),/<FavoritesPanel/);
console.log("PASS favorites store identifiers only, project-scoped identity and live comparison with all configured payment plans");
