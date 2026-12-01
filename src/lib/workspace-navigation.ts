export type WorkspaceRoute={view:"home"|"studio"|"plans"|"overview"|"marketing"|"search"|"compare"|"content";projectId:string;unitCode:string;unitFloor:string;planId?:string};
export function readWorkspaceRoute(path:string,search:string):WorkspaceRoute{
 const q=new URLSearchParams(search),projectId=q.get("projectId")||"";
 const section=q.get("view");
 const view:WorkspaceRoute["view"]=path==="/studio"&&section==="content"?"content":path==="/studio"&&section==="compare"?"compare":path==="/studio"&&section==="search"?"search":path==="/plans"?"plans":path==="/studio"&&projectId?(section==="overview"?"overview":section==="marketing"?"marketing":"studio"):"home";
 return {view,projectId:view==="home"?"":projectId,unitCode:(view==="studio"||view==="content")?q.get("unitCode")||"":"",unitFloor:(view==="studio"||view==="content")?q.get("unitFloor")||"":"",planId:(view==="studio"||view==="content")?q.get("planId")||"":""};
}
export function workspaceHref(view:WorkspaceRoute["view"],projectId="",shared=false){
 if(view==="content")return "/studio?view=content"+(projectId?"&projectId="+encodeURIComponent(projectId):"");
 if(view==="compare")return "/studio?view=compare";
 if(view==="search")return "/studio?view=search"+(projectId?"&projectId="+encodeURIComponent(projectId):"");
 if(view==="home")return shared?"/shared":"/studio";
 return (view==="plans"?"/plans":"/studio")+(projectId?"?projectId="+encodeURIComponent(projectId):"")+(projectId&&(view==="overview"||view==="marketing")?"&view="+view:"");
}
export function workspaceProject(route:WorkspaceRoute,ids:string[],last=""){
 if(route.view==="home")return "";
 if(route.projectId)return ids.includes(route.projectId)?route.projectId:"";
 return ids.includes(last)?last:ids.includes("cairo-plaza")?"cairo-plaza":ids[0]||"";
}
