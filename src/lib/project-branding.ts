export type BrandImage={key:string;crop?:[number,number,number,number,number,number]};
export type ProjectBrand={ar:string;en:string;accent:string;palette:string;logo?:BrandImage;cover?:BrandImage;darkLogo?:boolean};
const asset=(project:string,id:string,crop?:BrandImage["crop"]):BrandImage=>({key:"drive-"+project+"-"+id,crop});
export const projectBrand:Record<string,ProjectBrand>={
 "cairo-plaza":{ar:"تجاري · إداري · طبي",en:"Commercial · office · medical",accent:"#87623c",palette:"sand",logo:asset("cairo-plaza","19-0oNmhx8D0d0hzx9uNvJCbK7IoJLipo",[380,350,320,455,1080,1080]),cover:{key:"cairo-facade"}},
 kawn:{ar:"تجاري · إداري · طبي",en:"Commercial · office · medical",accent:"#326c58",palette:"mint",logo:asset("kawn","1KPDkMZvrDUILHp4UIqZWHnAsrtTHetyU",[252,372,691,350,1080,1080]),cover:asset("kawn","1TB7wOhKPhu_CjbdCvvtI4E9gm4vkjNw_")},
 nasa:{ar:"تجاري · إداري · طبي",en:"Commercial · office · medical",accent:"#6559b9",palette:"blue",logo:asset("nasa","1PY16ZHQU7-0wWBtrMXHBi4hjsmsXWjsA",[45,1110,690,155,1080,1350]),darkLogo:true},
 vida:{ar:"سكني",en:"Residential",accent:"#657d48",palette:"sage",logo:asset("vida","1YJJvoV4VePcPhDoJcKMW7ji2K9jIDD1z",[236,504,562,235,1080,1080]),cover:asset("vida","16rxrEUXoqeJ9WmyIIkrcyYNRqE4TqMM7")},
 aqmar:{ar:"سكني",en:"Residential",accent:"#a64237",palette:"rose",logo:asset("aqmar","104omaFOzHGjQd_NwC_hidDh5Q304rskA",[135,218,810,543,1080,1080]),cover:asset("aqmar","1NKGLkh7oqaaUGws7KeOsYoqLpUlEdVdA")},
 panorama:{ar:"مكتبة تسويقية فقط",en:"Marketing library only",accent:"#3e6359",palette:"mint",logo:asset("panorama","1t8He40a-12XRrZacUo1i8cm_LHiQnLB2"),darkLogo:true},
 company:{ar:"مكتبة الشركة",en:"Company library",accent:"#303e36",palette:"sage",logo:asset("company","1IDl6j-IaSB34yD_cugiwtcfQQ-_SNBsC")}
};
export function brandFor(id:string):ProjectBrand{return projectBrand[id]||{ar:"مشروع عقاري",en:"Real estate project",accent:"#32735d",palette:"mint"};}
export function brandImageUrl(projectId:string,image:BrandImage){return "/api/marketing?"+new URLSearchParams({projectId,asset:image.key,preview:"1"});}
