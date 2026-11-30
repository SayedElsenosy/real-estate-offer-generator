export type MarketingAsset={key:string;projectId:string;en:string;ar:string;kind:"image"|"pdf";driveId:string;filename:string;direct?:boolean};
const a=(key:string,projectId:string,en:string,ar:string,kind:MarketingAsset["kind"],driveId:string,filename:string,direct=false):MarketingAsset=>({key,projectId,en,ar,kind,driveId,filename,direct});
export const marketingAssets:MarketingAsset[]=[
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
export function projectAssets(id:string){return marketingAssets.filter(a=>a.projectId===id);}
