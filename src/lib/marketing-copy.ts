export type MarketingFacts={project:string;checkedAt:number;unit?:{code:string;floor:string;area:string;type:string};plan?:{name:string;originalPrice:string;price:string;discountPct:string;down:string;secondDown:string;secondOffset:number;maintenance:string;months:number;interval:number;minInstallment:number|null;maxInstallment:number|null;deliveryDate:string|null};summary?:{count:number;minArea:number;maxArea:number;minPrice:number;maxPrice:number}};
export type MarketingFormat="facebook"|"whatsapp"|"broker";
export function marketingCopy(f:MarketingFacts,format:MarketingFormat,ar:boolean){
 const t=(en:string,a:string)=>ar?a:en,number=(n:string|number)=>new Intl.NumberFormat(ar?"ar-EG":"en-EG",{maximumFractionDigits:2}).format(Number(String(n).replace(/[,\s]/g,"")));
 const money=(n:string|number)=>number(n)+t(" EGP"," جنيه");
 const term=(months:number)=>[Math.floor(months/12)?Math.floor(months/12)+t(" years"," سنة"):"",months%12?months%12+t(" months"," شهر"):""].filter(Boolean).join(t(" and "," و"));
 const title=format==="broker"?t("Available for brokers — ","للبروكرز | ")+f.project:format==="facebook"?t("Discover available properties at ","اكتشف الوحدات المتاحة في ")+f.project:t("Property details — ","تفاصيل العقار | ")+f.project;
 const lines=[title];
 if(f.unit&&f.plan){const u=f.unit,p=f.plan;lines.push(t("Unit: ","الوحدة: ")+u.code+(u.type?" · "+u.type:""),t("Floor: ","الدور: ")+u.floor,t("Area: ","المساحة: ")+number(u.area)+" m²",t("Approved plan: ","نظام السداد: ")+p.name);
 if(Number(p.discountPct)>0)lines.push(t("Price before discount: ","السعر قبل الخصم: ")+money(p.originalPrice),t("Approved discount: ","الخصم المعتمد: ")+number(p.discountPct)+"%");
 lines.push(t("Sale price: ","سعر البيع: ")+money(p.price),t("Initial down payment: ","المقدم: ")+money(p.down));
 if(Number(p.secondDown)>0)lines.push(t("Second down payment: ","المقدم الثاني: ")+money(p.secondDown)+" · "+p.secondOffset+t(" months after contracting"," شهور بعد التعاقد"));
 if(p.minInstallment!==null&&p.maxInstallment!==null)lines.push(t("Installments: ","الأقساط: ")+(p.minInstallment===p.maxInstallment?money(p.minInstallment):money(p.minInstallment)+" – "+money(p.maxInstallment))+t(p.interval===3?" per quarter":" per month",p.interval===3?" كل 3 شهور":" شهريًا"));
 lines.push(t("Term: ","مدة السداد: ")+term(p.months),t("Maintenance (separate): ","الصيانة منفصلة: ")+money(p.maintenance));
 if(p.deliveryDate)lines.push(t("Expected delivery in current schedule: ","الاستلام حسب الجدول الحالي: ")+p.deliveryDate);
 }else if(f.summary){const s=f.summary;lines.push(t("Available inventory: ","الوحدات المتاحة: ")+number(s.count),t("Available area range: ","مساحات المتاح: ")+number(s.minArea)+" – "+number(s.maxArea)+" m²",t("Available list-price range: ","أسعار المتاح قبل خصومات السداد: ")+money(s.minPrice)+" – "+money(s.maxPrice),t("Ask for the eligible payment plans for your selected unit.","اسأل عن أنظمة السداد المعتمدة للوحدة المناسبة ليك."));}
 lines.push(format==="broker"?t("Contact sales for the current offer and details.","تواصل مع المبيعات للحصول على الأوفر والتفاصيل المحدثة."):t("Contact us for the full offer and current availability.","تواصل معانا لمعرفة الأوفر الكامل والإتاحة الحالية."));
 lines.push(t("Verified: ","آخر تحقق: ")+new Date(f.checkedAt).toLocaleString(ar?"ar-EG":"en-EG",{timeZone:"Africa/Cairo"}),t("Prices and availability are subject to change. Not a reservation.","الأسعار والإتاحة قابلة للتغيير، والمحتوى ليس حجزًا."));
 return lines.join("\n");
}
export function posterFacts(f:MarketingFacts,ar:boolean){
 const t=(en:string,a:string)=>ar?a:en,n=(v:string|number)=>new Intl.NumberFormat(ar?"ar-EG":"en-EG",{maximumFractionDigits:2}).format(Number(String(v).replace(/[,\s]/g,""))),money=(v:string|number)=>n(v)+t(" EGP"," جنيه");
 if(f.unit&&f.plan){const u=f.unit,p=f.plan;return [t("Unit ","الوحدة ")+u.code+" · "+n(u.area)+" m²",t("Sale price: ","سعر البيع: ")+money(p.price),t("Down: ","المقدم: ")+money(p.down),...(Number(p.secondDown)>0?[t("Second down: ","المقدم الثاني: ")+money(p.secondDown)+" / "+p.secondOffset+t(" months"," شهور")]:[]),t("Term: ","مدة السداد: ")+p.months+t(" months"," شهر"),t("Maintenance separate: ","الصيانة منفصلة: ")+money(p.maintenance)];}
 return f.summary?[t("Available areas: ","مساحات المتاح: ")+n(f.summary.minArea)+" – "+n(f.summary.maxArea)+" m²",t("List prices from: ","الأسعار قبل الخصم تبدأ من: ")+money(f.summary.minPrice),t("Ask about approved plans","اسأل عن أنظمة السداد المعتمدة")]:[];
}
