import {assets as nasa} from "./marketing-nasa-assets.ts";
import {assets as cairo} from "./marketing-cairo-assets.ts";
import {assets as vida} from "./marketing-vida-assets.ts";
import {assets as aqmar} from "./marketing-aqmar-assets.ts";
import {assets as kawn} from "./marketing-kawn-assets.ts";
import {assets as panorama} from "./marketing-panorama-assets.ts";
import {assets as logos} from "./marketing-logos-assets.ts";
export type MarketingAsset={key:string;projectId:string;en:string;ar:string;kind:"image"|"pdf"|"video"|"design";driveId:string;filename:string;direct?:boolean;mime?:string;size?:number;folder?:string;source?:"drive-folder"};
const a=(key:string,projectId:string,en:string,ar:string,kind:MarketingAsset["kind"],driveId:string,filename:string,direct=false):MarketingAsset=>({key,projectId,en,ar,kind,driveId,filename,direct});
const curatedAssets:MarketingAsset[]=[
 a("cairo-facade","cairo-plaza","Project facade","واجهة المشروع","image","1KYzGnhSebTMEinPxLfNrS2IWCB_2Ujya","cairo-facade.jpg"),
 a("cairo-aerial","cairo-plaza","Aerial view","منظر علوي","image","1td4nbjJ0TbNKD1IMR8meovOpBYqpBeri","cairo-aerial.jpg"),
 a("cairo-master","cairo-plaza","Masterplan","الماستر بلان","image","11H_qpZtBRjId-fz8ivvQzOkpsxqMGfD0","cairo-masterplan.jpg"),
 a("cairo-alt","cairo-plaza","Facade render","صورة إضافية للواجهة","image","1_H20eliPEPH3sGN2YaCIY0wznMuaop8v","cairo-facade-2.jpg"),
 a("kawn-intro","kawn","Project presentation","عرض تعريفي بالمشروع","pdf","1IuViHYf0GTWD0NYqq7aKlJqiK9wd-G91","kawn-presentation.pdf"),
 a("kawn-clinics","kawn","Clinic presentation","عرض العيادات","pdf","10mSLpEA7sCdVY3KxSEfaq9aodNgqnb33","kawn-clinics.pdf"),
 a("vida-intro","vida","Project presentation","عرض تعريفي بالمشروع","pdf","1Ru2Jd3Y9ryAJdVhyzOf-O1lEAtNQTNuY","vida-presentation.pdf"),
 a("vida-p1","vida","Phase 1 brochure","بروشور المرحلة الأولى","pdf","1RXDrlnuomdCXzM8EkeYx2FDUE7CdCd_H","vida-phase-1.pdf",true),
 a("vida-p2","vida","Phase 2 brochure","بروشور المرحلة الثانية","pdf","1hqf7bSgYHtimTZTGTihgqAlIRUT_hZUT","vida-phase-2.pdf",true),
 a("vida-club","vida","Club Park Phase 2","كلوب بارك المرحلة الثانية","pdf","1GDPqcCAM8qzrnIoHiy43TXbCGiI5lWnz","vida-club-park.pdf",true),
 a("aqmar-main","aqmar","Project brochure","بروشور المشروع","pdf","1Z6LmgsEX3zZcwJjdzp1oCdr7YNAmkScf","aqmar-brochure.pdf",true),
 a("aqmar-p2","aqmar","Phase 2 brochure","بروشور المرحلة الثانية","pdf","18nUEL9FZC19dU0tPmEJ0cKoRwlQwmqEj","aqmar-phase-2.pdf",true)
];
const additionalLogos:MarketingAsset[]=[
 {key:"vida-logo-source",projectId:"vida",en:"Vida Logo.ai",ar:"Vida Logo.ai",kind:"design",driveId:"1OXfjDxzxlbtgnhaRCGKj0omFKiYc2-Lh",filename:"Copy of Vida Logo.ai",direct:true,mime:"application/postscript",size:307266,folder:"LOGO",source:"drive-folder"},
 {key:"aqmar-logo-source",projectId:"aqmar",en:"Aqmar.ai",ar:"Aqmar.ai",kind:"design",driveId:"1wy8wGih7CtzSV0HkxftV548NsL_hR9QZ",filename:"Copy of Aqmar.ai",direct:true,mime:"application/postscript",size:435255,folder:"LOGO",source:"drive-folder"}
];
const source=[...nasa,...cairo,...vida,...aqmar,...kawn,...panorama,...logos,...additionalLogos];
const byProjectFile=new Map<string,MarketingAsset>();
for(const a of curatedAssets)byProjectFile.set(a.projectId+":"+a.driveId,a);
for(const a of source){
 const key=a.projectId+":"+a.driveId;
 const old=byProjectFile.get(key);
 byProjectFile.set(key,{...a,key:"drive-"+a.projectId+"-"+a.driveId,en:old?.source==="drive-folder"?a.en:old?.en||a.en,ar:old?.source==="drive-folder"?a.ar:old?.ar||a.ar});
}
export const marketingAssets=[...byProjectFile.values()];
export function projectAssets(id:string){return marketingAssets.filter(a=>a.projectId===id);}
export const marketingOnlyProjects=[{id:"panorama",name:"PANORAMA"},{id:"company",name:"ELAF DEVELOPMENTS"}] as const;
export const marketingFolders:Record<string,string[]>={
 "cairo-plaza":["1SQ1cZidgkICM5th2jDjZ2D7JEF1JwzMY"],nasa:["1pgUlds_Qy4AGoPnkO5yqdPz6fu4hOH6X"],
 vida:["1cm9ttNwfwk2gTBvBG2V_NqJinSexhUAg","1rq4kFLd3bn-fPRzgn1M--nKreOfQUH0a"],aqmar:["1KlcNSQ0UrV_DX6RsSZfl4tPWVjKEIFtt","124yKTZaZTzBxzC7KGkW1LoaB1_wtI0zP"],
 kawn:["1G2-wfH0m63pKwZPBx0BgOyyf_G3G57pt"],panorama:["1jxqn9898lzRYYo-_kYPoN7sxFbk8nBMN"],company:["1gvdY631Hrj8OUZinZnkX_nGo_n3tz_z-"]
};

