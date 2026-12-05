import assert from "node:assert/strict";
import {detectInventoryHeader,requireInventoryColumns} from "../src/lib/inventory-columns.ts";
import {readFileSync} from "node:fs";
const cairo=["unit","Project Name","phase","Building Name","Floor Number","Unit Type","Gross Area (sqm)","Price per sqm","Out Area","Price per sqm ( Out area )","Delivery Status","Availability Status","Total Price","Column 3","/80"];
const cases=[
 ["Cairo Plaza",cairo,{code:0,price:12,area:6,floor:4,status:11}],
 ["Kawn",["Unit code","project","Building","Floor No.","Unit Type","Unit activity","Phase ","Unit view","Gross\n Area","Outdoor \nArea","Status"," M. Price","Total Price"],{code:0,price:12,area:8,floor:3,status:10}],
 ["Nasa",["","BUILDING","FLOOR","TYBE","UNIT CODE","Gross Area","Outdoor","price/m","total indoor price","total outdoor price","total unit","TOTAL UNIT AFTAR DISCOUNT 5%","Maintenance8%","Status"],{code:4,price:10,area:5,floor:2,status:13}],
 ["Aqmar",["Sr","Type","Phase","Building","Floor","Unit Code","Unit Type","Rooms","View Details","BUA","Garden/Outdoor","فرق أيام الحجز","Status","Reservation Date","EOI NU","Client Name","Phone num","M/Price","Original Price","Discount %","After Discount","Garage price (+/- Club Fees)","Total Selling Price","Contract Price"],{code:5,price:22,area:9,floor:4,status:12}],
 ["Vida",["","Type","Phase","Building","Floor","Unit Code","Unit Type","Rooms","View Details","BUA","Garden/Outdoor","فرق أيام الحجز","Status","M/Price","Original Price","Discount %","After Discount","Garage/Addons","Total Selling Price"],{code:5,price:18,area:9,floor:4,status:12}]
];
for(const [name,headers,columns] of cases){
 assert.deepEqual(requireInventoryColumns(name,headers),columns,name);
 const result=detectInventoryHeader(name,[["Inventory report"],[],headers,["A1",100]]);
 assert.equal(result.index,2,name);assert.deepEqual(result.columns,columns,name);
 assert.equal(detectInventoryHeader(name,[headers,headers]).index,1);
 assert.throws(()=>detectInventoryHeader(name,[headers,["different section"],headers]),/multiple possible header rows/);
 assert.throws(()=>detectInventoryHeader(name,[headers,["",...headers]]),/multiple possible header rows/);
 const noPrice=headers.filter((_,i)=>i!==columns.price);
 assert.throws(()=>detectInventoryHeader(name,[noPrice]),/inventory schema/);
}
for(const alias of ["Column 1","Unit Code","unit","كود الوحدة"]){
 const headers=[...cairo];headers[0]=alias;
 assert.equal(requireInventoryColumns("Cairo Plaza",headers).code,0);
}
assert.throws(()=>detectInventoryHeader("Cairo Plaza",[[...cairo,"Unit Code"]]),/Ambiguous/);
assert.throws(()=>detectInventoryHeader("Cairo Plaza",[]),/inventory schema/);
for(const p of ["excel-inventory","sheets"]){
 const code=readFileSync("src/lib/"+p+".ts","utf8");
 assert.match(code,/detectInventoryHeader\(projectName,/);
 assert.match(code,/JSON.stringify\(previous.sourceCells\)===JSON.stringify/);
 assert.match(code,/conflicting duplicate/);
}
console.log("PASS inventory headers: all five live schemas, aliases, shifted rows, no price guessing, duplicates rejected when conflicting");

const vidaSummary=cases[4][1];const vidaDetail=[...vidaSummary,"Contract Price","Reservation Date","EOI NU","Client Name","Payment plan","Contract Type"];vidaDetail[0]="Sr";vidaDetail[17]="Garage price (+/- Club Fees)";
assert.equal(detectInventoryHeader("Vida",[vidaSummary,vidaDetail,["1","TYPE 3"]]).index,1);
assert.deepEqual(detectInventoryHeader("Vida",[vidaSummary,vidaDetail]).columns,cases[4][2]);
