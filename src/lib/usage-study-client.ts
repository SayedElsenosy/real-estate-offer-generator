let memoryId="";
export function studyBrowser(){
 try{const key="atelier_usage_study_browser";const old=localStorage.getItem(key);if(old)return old;const id=crypto.randomUUID();localStorage.setItem(key,id);return id;}catch{return memoryId||(memoryId=crypto.randomUUID());}
}
export function studyEvent(event:string,projectId=""){
 try{const id=studyBrowser();void fetch("/api/usage-study",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({event,id,projectId}),keepalive:true}).catch(()=>{});}catch{/* Analytics never interrupts sales. */}
}
