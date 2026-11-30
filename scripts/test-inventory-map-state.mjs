import assert from "node:assert/strict";
import fs from "node:fs";
import {inventoryMapState} from "../src/lib/inventory-map-state.ts";
import {matchCairoGeometry} from "../src/lib/cairo-geometry-match.ts";
import {dynamicUnitShapes} from "../src/lib/dynamic-unit-geometry.ts";
for(const status of ["Reservation","reservation ","RESERVATION","Reserved","Booked","Booking","محجوز","محجوزة","حجز","تم الحجز"])assert.equal(inventoryMapState(status),"reserved",status);
for(const status of ["Available","For Sale","متاح"])assert.equal(inventoryMapState(status),"available",status);
for(const status of ["Block","Sold","Unavailable","Not Reserved","","Unknown"])assert.equal(inventoryMapState(status),"closed",status);
for(const [floor,code] of [["0","F/GR/SH/24"],["4","A/4TH/OFF/23"]]){
 const model=JSON.parse(fs.readFileSync("src/data/cairo-svg-floor-"+floor+".json","utf8"));
 const rows=[{code,floor,status:"Reservation"}];
 const {assignments}=matchCairoGeometry(model.units,rows,floor);
 assert.ok(assignments.size>0,"Missing geometry for "+code);
 for(const live of assignments.values())assert.equal(inventoryMapState(live.status),"reserved");
}
const shapes=dynamicUnitShapes([{code:"T/01",d:"M0,0L6,0L6,12L0,12Z"}],[{code:"T/01A",floor:"0",status:"Reservation"},{code:"T/01B",floor:"0",status:"Available"}]);
assert.equal(shapes.length,2);
assert.equal(inventoryMapState("Reservation"),"reserved");
for(const file of ["CairoPlazaInteractiveMap","NasaInteractiveMap","ArchitecturalPlan","VidaInteractiveMap"])assert.match(fs.readFileSync("src/components/"+file+".tsx","utf8"),/inventoryMapState/);
console.log("PASS reservation status aliases, actual Cairo booked geometry, all project map consumers");
