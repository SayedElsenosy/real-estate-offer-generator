// Separate cron worker; no public fetch access. Main worker handles OAuth and inventory validation.
const projects=["cairo-plaza","kawn","nasa","vida","aqmar"];
export default {
 async fetch(){return new Response("Not found",{status:404});},
 async scheduled(controller,env,ctx){
  for(const projectId of projects){
   try{
    const response=await env.STUDIO.fetch("https://real-estate-offer-generator.sayedelsenosy65.workers.dev/api/internal/stock-monitor",{method:"POST",headers:{"Authorization":"Bearer "+env.STOCK_MONITOR_SECRET,"Content-Type":"application/json"},body:JSON.stringify({projectId})});
    console.log("stock-monitor",projectId,response.status);
    await response.text();
   }catch{console.warn("stock-monitor failed",projectId);}
  }
  for(let batch=0;batch<20;batch++){
   try{const response=await env.STUDIO.fetch("https://real-estate-offer-generator.sayedelsenosy65.workers.dev/api/internal/push-dispatch",{method:"POST",headers:{"Authorization":"Bearer "+env.STOCK_MONITOR_SECRET}});if(!response.ok){console.warn("push dispatch",response.status);break;}const data=await response.json();console.log("push dispatch",data.processed,data.sent,data.failed);if(data.processed<6)break;}catch{console.warn("push dispatch failed");break;}
  }
 }
};
