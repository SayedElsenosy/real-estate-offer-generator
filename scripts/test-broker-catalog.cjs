const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const ts=require('typescript');
const cache=new Map();
const vida={id:'vida',name:'VIDA',paymentPlans:[{id:'vida-sheet-8-years',months:96}]};
const units=[{code:'A-50',status:'Available',type:'Apartment',floor:'1',area:'50',price:'1000000'},
 {code:'Amb',status:'Available',floor:'1',area:'90',price:'2000000'},
 {code:'Amb',status:'Reserved',floor:'1',area:'91',price:'2000000'},
 {code:'Sold',status:'Sold',floor:'0',area:'20',price:'300000'}];
let quotes=0,reads=0;
const fake={
 '@/lib/broker-service':{brokerUser:async req=>req.headers.get('authorization')==='Bearer TEST'?{id:'synthetic-user'}:null,brokerDate:day=>new Date(day+'T12:00:00Z')},
 '@/lib/public-data':{readStudioProjects:async()=>[vida,{id:'cairo-plaza',name:'Cairo Plaza',paymentPlans:[{id:'cairo-plan',months:60}]}],readPublicProject:async()=>({spreadsheetId:'synthetic',name:'VIDA'})},
 '@/lib/inventory-cache':{getRecentInventory:async()=>{reads++;return {units};}},
 '@/lib/issue-offer':{issueOffer:async(req,scope)=>{quotes++;assert.equal(scope.catalog,true);assert.equal(scope.userId,'synthetic-user');assert.equal((await req.json()).projectId,'vida');return new Response('test');}}
};
function load(path){
 if(cache.has(path))return cache.get(path).exports;
 const m={exports:{}};cache.set(path,m);
 const js=ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 const local=id=>fake[id]??(id.startsWith('@/')?load('src/'+id.slice(2)+'.ts'):require(id));
 new Function('require','module','exports',js)(local,m,m.exports);
 return m.exports;
}
(async()=>{
 const date='2026-12-07', at=new Date(date+'T12:00:00Z');
 const c=load('src/lib/broker-catalog.ts');
 const raw=units[0];
 const plan={id:'vida-sheet-8-years',months:96};
 const schedule=c.catalogSchedule('vida',raw,plan,at);
 const q=await c.catalogSnapshot('vida','VIDA',raw,plan,at,schedule);
 assert.equal(q.snapshot.project,'vida');assert.equal(q.snapshot.area,50);assert.equal(q.snapshot.schedule.durationMonths,96);assert.equal(q.snapshot.schedule.rows.at(-1).type,'MAINTENANCE');
 assert.notEqual((await c.catalogSnapshot('vida','VIDA',{...raw,area:'51'},plan,at,schedule)).snapshotHash,q.snapshotHash);
 await assert.rejects(c.catalogSnapshot('vida','VIDA',raw,plan,at,{...schedule,totalPrice:'1.00'}),/mismatch/);
 const route=load('src/app/api/broker/v2/catalog/route.ts');
 const url='https://example.invalid/api/broker/v2/catalog?date='+date+'&projectId=vida';
 assert.equal((await route.GET(new Request(url))).status,401);
 assert.equal(reads,0);
 const body=await (await route.GET(new Request(url,{headers:{authorization:'Bearer TEST'}}))).json();
 assert.deepEqual(body.available,[{code:'A-50',floor:'1',area:50}]);
 const send=load('src/app/api/broker/v2/offer/route.ts');
 const req=(id,auth)=>new Request('https://example.invalid/api/broker/v2/offer',{method:'POST',headers:{authorization:auth,'Content-Type':'application/json'},
  body:JSON.stringify({date,projectId:id,code:'A-50',floor:'1',planId:plan.id})});
 assert.equal((await send.POST(req('vida','wrong'))).status,401);
 assert.equal((await send.POST(req('cairo-plaza','Bearer TEST'))).status,400);
 assert.equal(quotes,0);
 assert.equal((await send.POST(req('vida','Bearer TEST'))).status,200);
 assert.equal(quotes,1);
 console.log('PASS: signed multi-project catalog, duplicate unit exclusion, VIDA workbook schedule, snapshot and quote scope');
})().catch(e=>{console.error(e);process.exitCode=1});
