export type WorkspaceRoute={view:"home"|"studio"|"plans";projectId:string;unitCode:string;unitFloor:string};
export function readWorkspaceRoute(path:string,search:string):WorkspaceRoute{
 const q=new URLSearchParams(search),projectId=q.get("projectId")||"";
 const view=path==="/plans"?"plans":path==="/studio"&&projectId?"studio":"home";
 return {view,projectId:view==="home"?"":projectId,unitCode:view==="studio"?q.get("unitCode")||"":"",unitFloor:view==="studio"?q.get("unitFloor")||"":""};
}
export function workspaceHref(view:WorkspaceRoute["view"],projectId="",shared=false){
 if(view==="home")return shared?"/shared":"/studio";
 return (view==="plans"?"/plans":"/studio")+(projectId?"?projectId="+encodeURIComponent(projectId):"");
}
export function workspaceProject(route:WorkspaceRoute,ids:string[],last=""){
 if(route.view==="home")return "";
 if(route.projectId)return ids.includes(route.projectId)?route.projectId:"";
 return ids.includes(last)?last:ids.includes("cairo-plaza")?"cairo-plaza":ids[0]||"";
}
