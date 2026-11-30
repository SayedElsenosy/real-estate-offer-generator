import assert from "node:assert/strict";
import Decimal from "decimal.js";
import { calculateSchedule } from "../src/lib/payment.ts";
const date=new Date("2026-10-29T12:00:00Z");
const terms={name:"80 month example",downPaymentPct:"10",months:80,maintenancePct:"6",
  startOffsetMonths:1,deliveryMonths:15,deliveryCollectionEnabled:true,deliveryCollectionPct:"35"};
const schedule=calculateSchedule("10000000",terms,date);
assert.equal(schedule.downPayment,"1000000.00");
assert.equal(schedule.preDeliveryTotal,"3500000.00");
assert.equal(schedule.postDeliveryTotal,"6500000.00");
assert.equal(schedule.maintenance,"600000.00");
assert.equal(schedule.maintenanceDueDate,null);
assert.deepEqual(schedule.rows.at(-1),{number:null,type:"MAINTENANCE",due:"",amount:"600000.00"});
assert.equal(schedule.rows.at(-2)?.type,"INSTALLMENT");
assert.equal(schedule.rows.length,81);
assert.equal(schedule.durationMonths,80);
assert.equal(schedule.installmentIntervalMonths,1);
assert.equal(schedule.rows.filter(r=>r.type==="DOWN_PAYMENT").length,1);
assert.equal(schedule.rows.filter(r=>r.type==="INSTALLMENT").length,79);
assert.equal(schedule.rows.filter(r=>r.type==="MAINTENANCE").length,1);
assert.equal(schedule.rows.find(r=>r.number===1)?.amount,"1000000.00");
assert.equal(schedule.rows.find(r=>r.number===2)?.due,"2026-11-29");
assert.equal(schedule.rows.find(r=>r.number===80)?.due,"2033-05-29");
assert.equal(schedule.rows.some(r=>r.type==="DELIVERY"),false);
const monthly=schedule.rows.filter(r=>r.type==="INSTALLMENT");
const before=monthly.filter(r=>r.due<"2028-01-29");
assert.equal(before.length,14);
assert.equal(before.reduce((a,r)=>a.plus(r.amount),new Decimal("1000000")).toFixed(2),"3500000.00");
assert.equal(schedule.rows.reduce((a,r)=>a.plus(r.amount),new Decimal(0)).toFixed(2),"10600000.00");
const zero=calculateSchedule("1000000",{...terms,downPaymentPct:"0",maintenancePct:"0",
  maintenanceDueDate:null,deliveryMonths:10,deliveryCollectionPct:"25"},date);
assert.equal(zero.rows.filter(r=>r.type==="INSTALLMENT").length,80);
assert.equal(zero.preDeliveryTotal,"250000.00");
assert.equal(zero.postDeliveryTotal,"750000.00");
assert.throws(()=>calculateSchedule("1000000",{...terms,deliveryMonths:80},date),/Delivery month/);
assert.throws(()=>calculateSchedule("1000000",{...terms,deliveryCollectionPct:"5"},date),/smaller/);
const legacyDated=calculateSchedule("1000000",{...terms,maintenanceDueDate:"2027-04-29"},date);
assert.equal(legacyDated.maintenanceDueDate,null);
assert.equal(legacyDated.rows.at(-1)?.due,"");
assert.equal(legacyDated.rows.at(-1)?.type,"MAINTENANCE");
assert.equal(zero.rows.some(r=>r.type==="MAINTENANCE"),false);
// Quarterly: the down payment is at month 0, followed by months 3, 6,
// 9 ... 78 inside the 80-month term. No extra installment at delivery.
const quarterly=calculateSchedule("10000000",{...terms,installmentIntervalMonths:3},date);
assert.equal(quarterly.installmentIntervalMonths,3);
assert.equal(quarterly.rows.filter(r=>r.type==="DOWN_PAYMENT").length,1);
const quarterlyDues=quarterly.rows.filter(r=>r.type==="INSTALLMENT");
assert.equal(quarterlyDues.length,26);
assert.equal(quarterly.paymentCount,27);
assert.equal(quarterlyDues[0].due,"2027-01-29");
assert.equal(quarterlyDues[1].due,"2027-04-29");
assert.equal(quarterlyDues.at(-1).due,"2033-04-29");
assert.ok(quarterlyDues.every((r,i)=>i===0 || r.due>quarterlyDues[i-1].due));
const quarterlyBefore=quarterlyDues.filter(r=>r.due<"2028-01-29");
assert.equal(quarterlyBefore.length,4);
assert.equal(quarterlyBefore.reduce((sum,r)=>sum.plus(r.amount),new Decimal(quarterly.downPayment)).toFixed(2),"3500000.00");
assert.equal(quarterly.rows.reduce((sum,r)=>sum.plus(r.amount),new Decimal(0)).toFixed(2),"10600000.00");
assert.equal(quarterly.rows.some(r=>r.type==="DELIVERY"),false);
assert.equal(quarterly.maintenanceDueDate,null);
assert.deepEqual(quarterly.rows.at(-1),{number:null,type:"MAINTENANCE",due:"",amount:"600000.00"});
assert.equal(quarterly.rows.at(-2)?.due,"2033-04-29");
assert.throws(()=>calculateSchedule("10000000",{...terms,installmentIntervalMonths:2},date),/monthly or quarterly/);
assert.throws(()=>calculateSchedule("10000000",{...terms,installmentIntervalMonths:3,deliveryMonths:2},date),/No installment months/);
// Existing plans without a cadence explicitly set remain monthly.
assert.equal(calculateSchedule("1000000",{...terms,deliveryCollectionEnabled:false,downPaymentPct:"0",maintenancePct:"0",maintenanceDueDate:null},date).installmentIntervalMonths,1);
console.log("PASS: monthly and quarterly allocations, exact EGP totals, delivery separation, undated maintenance always last");

for(const [pct,months,interval,expected,count] of [["1.25",80,1,58383,79],["5",84,3,164337,27],["10",108,3,120102,35],["15",120,3,101796,39]]){
 const s=calculateSchedule("4670618",{name:"Kawn",downPaymentPct:pct,months,maintenancePct:"10",startOffsetMonths:interval,installmentIntervalMonths:interval},date);
 assert.equal(s.futureInstallmentCount,count);assert.equal(Math.round(Number(s.rows.find(r=>r.type==="INSTALLMENT").amount)),expected);assert.equal(s.maintenance,"467061.80");assert.equal(s.totalIncludingMaintenance,"5137679.80");
}
console.log("PASS Kawn reference payment plans match four sample installments and reconcile exactly");
