import assert from "node:assert/strict";
import {requireInventoryColumns,inventoryReadRange} from "../src/lib/inventory-columns.ts";
const vida=["Sr","Type","Phase","Building","Floor","Unit Code","Unit Type","Rooms","View Details","BUA","Garden/Outdoor","فرق أيام الحجز","Status","Reservation Date","EOI NU","Client Name","M/Price","Original Price","Discount %","After Discount","Garage price (+/- Club Fees)","Total Selling Price","Contract Price","Payment plan","Contract Type"];
assert.deepEqual(requireInventoryColumns("Vida",vida),{code:5,price:21,area:9,floor:4,status:12});
const sample=["25-05","6,112,000","173","Ground+First","Available","5,992,000"];
const moved=["Unit Code","Total Selling Price","BUA","Floor","Status","Original Price"];
const indexes=requireInventoryColumns("Vida",moved);
assert.equal(sample[indexes.price],"6,112,000");
assert.equal(requireInventoryColumns("Vida",["Unit Code","Total Price","BUA","Floor","Status"]).price,1);
assert.throws(()=>requireInventoryColumns("Vida",vida.slice(0,18)),/price/);
assert.throws(()=>requireInventoryColumns("Vida",[...vida,"Total Selling Price"]),/Ambiguous/);
assert.equal(inventoryReadRange("Vida!A:R"),"'Vida'");
assert.equal(inventoryReadRange("'KAWN Units'!A:M"),"'KAWN Units'");
assert.equal(inventoryReadRange("Vida!A1:R100"),"Vida!A1:R100");
for(const [name,h,price] of [
 ["Aqmar",vida,21],
 ["Nasa",["","BUILDING","FLOOR","TYBE","UNIT CODE","Gross Area","Outdoor","price/m","total indoor price","total outdoor price","total unit","TOTAL UNIT AFTAR DISCOUNT 5%","Maintenance8%","Status"],10],
 ["Kawn",["Unit code","project","Building","Floor No.","Unit Type","Unit activity","Phase ","Unit view","Gross\n Area","Outdoor \nArea","Status"," M. Price","Total Price"],12]
]){assert.equal(requireInventoryColumns(name,h).price,price);assert.equal(h.slice().reverse()[requireInventoryColumns(name,h.slice().reverse()).price],h[price]);}
console.log("PASS live Vida selling total incl. garage, reordered headers and full native worksheet ranges");
