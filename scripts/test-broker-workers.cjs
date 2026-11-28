const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {createHash}=require('node:crypto');
const ts=require('typescript');
const cache=new Map();
const plan={projectId:'cairo-plaza',id:'synthetic-plan',name:'Fixture plan',downPaymentPct:'10',months:60,maintenancePct:'6',startOffsetMonths:1,installmentIntervalMonths:3,discountPct:'0',secondDownPaymentPct:'0',secondDownOffsetMonths:0,quarterlyEndAtTerm:false,ordinaryInstallmentRebate:'0',deliveryMonths:null,deliveryCollectionEnabled:false,deliveryCollectionPct:'0'};
const unit={code:'TEST-ONLY',project:'Cairo Plaza',status:'Available',type:'Food and beverage',floor:'3',area:'60',price:'7000000',sourceHeaders:['Price per sqm','Out Area','Price per sqm ( Out area )'],sourceCells:['100','30','33.333333333333'],foodPricing:{indoorRateEgp:'100000.00',outdoorRateEgp:'33333.33'}};
let ownerReads=0;
function load(path){
 if(cache.has(path))return cache.get(path).exports;
 const m={exports:{}};cache.set(path,m);
 const code=ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 const local=id=>id==='@/lib/broker-oidc'?{verifyBrokerIdentity:async token=>token==='fixture-verified'}:id==='@/lib/shared-access'?{sharedOwnerEmail:()=> 'fixture@example.invalid'}:id==='@/lib/sheets'?{isAvailable:s=>s==='Available'}:id==='@/lib/public-data'?{readSharedOwner:async()=>{ownerReads++;return {id:'fixture-user'}},readOfferPlans:async()=>[plan],readBrokerPlans:async()=>[plan,{...plan,id:'discounted',discountPct:'5'}],readPublicProject:async()=>({spreadsheetId:'fixture',sheetRange:'Sheet1',name:'Cairo Plaza'})}:id==='@/lib/inventory-cache'?{getRecentInventory:async()=>({units:[unit,{...unit,code:'UNAVAILABLE',status:'Reserved'}]})}:id.startsWith('@/')?load('src/'+id.slice(2)+'.ts'):require(id);
 new Function('require','module','exports',code)(local,m,m.exports);
 return m.exports;
}
(async()=>{
 const b=load('src/lib/broker-service.ts'),date=new Date('2026-11-28T12:00:00Z');
 const schedule=b.brokerSchedule(unit,plan,date);
 const snap=await b.brokerSnapshot(unit,plan,schedule);
 assert.equal(snap.totalMinor,700000000);assert.equal(snap.pricePerMeterMinor,10000000);assert.equal(snap.outdoorPricePerMeterMinor,3333333);assert.equal(snap.plan.payments.at(-1).kind,'maintenance');assert.equal(snap.plan.payments.at(-1).dueDate,'');
 assert.equal(snap.plan.payments.filter(x=>x.kind!=='maintenance').reduce((a,x)=>a+x.amountMinor,0),snap.totalMinor);
 assert.equal(await b.brokerHash(snap),createHash('sha256').update(JSON.stringify(snap)).digest('hex'));
 await assert.rejects(b.brokerSnapshot({...unit,status:'Reserved'},plan,schedule));
 await assert.rejects(b.brokerSnapshot({...unit,sourceCells:['200','30','33.333333333333']},plan,schedule));
 process.env.BROKER_INVENTORY_EMAIL='fixture@example.invalid';process.env.BROKER_PAYMENT_PLAN_ID=plan.id;
 assert.equal(await b.brokerUser(new Request('https://example.invalid',{headers:{Authorization:'Bearer bad'}})),null);assert.equal(ownerReads,0);
 assert.equal((await b.brokerUser(new Request('https://example.invalid',{headers:{Authorization:'Bearer fixture-verified'}}))).id,'fixture-user');
 const regular={...unit,type:'Retail',price:'6000000',sourceCells:['100','','-'],foodPricing:null};
 const regularSnap=await b.brokerSnapshot(regular,plan,b.brokerSchedule(regular,plan,date));assert.equal(regularSnap.outdoorArea,null);assert.equal(regularSnap.pricePerMeterMinor,10000000);
 await assert.rejects(b.brokerSnapshot({...regular,sourceCells:['100','','5']},plan,b.brokerSchedule(regular,plan,date)));
 assert.equal((await b.brokerPlans()).length,1);
 const inv=await b.brokerInventory('fixture-user',date);assert.equal(inv.length,1);assert.equal(inv[0].status,'AVAILABLE');assert.equal(inv[0].revision,snap.revision);
 console.log('PASS: scoped authorization, original schedule, rate reconciliation, undated maintenance, canonical hash and availability filtering');
})().catch(e=>{console.error(e);process.exitCode=1});
