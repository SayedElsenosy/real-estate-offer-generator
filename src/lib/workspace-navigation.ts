export type WorkspaceRoute={view:"home"|"studio"|"plans"|"overview"|"marketing"|"search"|"compare"|"content";projectId:string;unitCode:string;unitFloor:string;planId?:string};
export function readWorkspaceRoute(path:string,search:string):WorkspaceRoute{
 const q=new URLSearchParams(search),projectId=q.get("projectId")||"";
 const section=q.get("view");
 const allowed:WorkspaceRoute["view"][]=["home","studio","plans","overview","marketing","search","compare","content"];
 const view:WorkspaceRoute["view"]=section&&allowed.includes(section as WorkspaceRoute["view"])?section as WorkspaceRoute["view"]:path==="/plans"?"plans":projectId?"studio":"home";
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

/** Change the section query without crossing Next route boundaries or restarting the workspace. */
export function workspaceSessionHref(path:string,route:WorkspaceRoute){
 const q=new URLSearchParams();if(route.view!=="home"){q.set("view",route.view);if(route.projectId)q.set("projectId",route.projectId);if(route.unitCode)q.set("unitCode",route.unitCode);if(route.unitFloor)q.set("unitFloor",route.unitFloor);if(route.planId)q.set("planId",route.planId);}else if(path==="/plans")q.set("view","home");
 return path+(q.size?"?"+q:"");
}
