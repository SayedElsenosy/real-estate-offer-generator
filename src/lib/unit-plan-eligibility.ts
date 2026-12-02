type UnitUse={type?:string|null;floor:string};
type PlanTerm={months:number};
const norm=(s:string)=>s.normalize("NFKC").trim().toLowerCase().replace(/[\u064b-\u065f]/g,"").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/\s+/g," ");
const offices=new Set(["office","offices","admin","administrative","sky office","اداري","مكتب","مكاتب"]);
const clinics=new Set(["clinic","clinics","medical","طبي","عياده","عيادات"]);
const restaurants=new Set(["food and beverage","food & beverage","f&b","f & b","restaurant","restaurants","مطعم","مطاعم"]);
const shops=new Set(["retail","shop","shops","commercial","commercail","تجاري","محل","محلات"]);
const firstFloors=new Set(["1","01","first","1st","first floor","01-1st","01-first","1-first","1-1st","1st floor","الاول","الدور الاول","اول"]);
/** Recommendation policy ONLY for Rafiq. Never use to hide configured plans or reject manual offers. Cairo Plaza 80-month recommendations remain limited to first-floor shops, offices, clinics and restaurants; other projects unrestricted. */
export function isRafiqPlanEligible(projectId:string,unit:UnitUse,plan:PlanTerm):boolean{
 if(projectId!=="cairo-plaza"||plan.months!==80)return true;
 const type=norm(unit.type||"");
 return restaurants.has(type)||offices.has(type)||clinics.has(type)||(shops.has(type)&&firstFloors.has(norm(unit.floor)));
}
