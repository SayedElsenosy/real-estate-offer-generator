export const engagementKinds=["open","plan_view","schedule_open","drawing_open","materials_open","contact_click"] as const;
export type EngagementKind=typeof engagementKinds[number];
export function engagementMetric(kind:EngagementKind){return "customer_"+kind;}
export function engagementAllowed(kind:EngagementKind,planId:string|undefined,planIds:string[]){
 return kind==="plan_view"||kind==="schedule_open"?!!planId&&planIds.includes(planId):planId===undefined;
}
export function engagementKey(kind:EngagementKind,planId?:string){return JSON.stringify([kind,planId||""]);}
export function engagementEnabled(consent:boolean,preview:boolean,visible:boolean){return consent&&!preview&&visible;}
