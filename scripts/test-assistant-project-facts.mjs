import assert from "node:assert/strict";import {factIntent,factAnswer} from "../src/lib/assistant-project-facts.ts";
const projects=[{id:"cairo-plaza",name:"Cairo Plaza",paymentPlans:[{id:"80",name:"80 months",months:80,downPaymentPct:"1.25",installmentIntervalMonths:1}]},{id:"vida",name:"Vida",paymentPlans:[]}];
assert.deepEqual(factIntent("عايز معلومات عن كايرو بلازا",projects),{kind:"overview",projectId:"cairo-plaza"});
assert.deepEqual(factIntent("أنظمة السداد",projects,"vida"),{kind:"plans",projectId:"vida"});
assert.equal(factIntent("عايز محل أرضي بمقدم 400 ألف",projects),null);
assert.match(factAnswer(projects[0],"plans",null,true),/المطاعم فقط/);
assert.match(factAnswer(projects[0],"location",null,true),/مش متسجل/);
assert.match(factAnswer(projects[0],"availability",[{code:"A",floor:"0",status:"Available",price:"5000000",area:"50",type:"Retail"}],true),/عدد الوحدات المتاحة/);
console.log("PASS Rafiq project fact routing, verified live inventory, plan restrictions and explicit missing location information");
