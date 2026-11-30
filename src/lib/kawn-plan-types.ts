export const KAWN_FLOORS = {"0":{"driveId":"1r1Ed8GdEJfGhLqC0PKGgSYy4GJRZn_w1","name":"Ground","count":208,"sharedCodes":[],"reviewCount":0},"1":{"driveId":"1JPmgv7Wbh8yCTbX75Y1arvhaaHpRubzG","name":"First","count":79,"sharedCodes":[],"reviewCount":0},"2":{"driveId":"1wGUVxVQVjo2dJSxpfNAlMK9JtuNRZRe2","name":"Second","count":135,"sharedCodes":["B-off-2nd-019","B-off-2nd-020"],"reviewCount":0},"3":{"driveId":"1_VrIQR_-pOV4NmO3Q4nyqLT6IBiEO_8e","name":"Third","count":139,"sharedCodes":["B-off-3rd-019","B-off-3rd-020"],"reviewCount":0},"4":{"driveId":"1IHeJj4kFfODRjix1clsxDOVpvu1bgb29","name":"Fourth","count":123,"sharedCodes":["B-off-4th-019","B-off-4th-020"],"reviewCount":0},"5":{"driveId":"1NDvG274x6Xy3RVX6LmATwjySadsbuSLO","name":"Fifth","count":130,"sharedCodes":["B-off-5th-019","B-off-5th-020"],"reviewCount":0},"6":{"driveId":"1a88SZ5RM_yrMpM-Yn71HKFngXHSRbQJb","name":"Sixth","count":139,"sharedCodes":["B-off-6th-019","B-off-6th-020"],"reviewCount":0},"7":{"driveId":"1jg5uD1PIRXbvQfTuC1g2BHoZCEq2fYtV","name":"Seventh","count":139,"sharedCodes":["B-off-7th-019","B-off-7th-020"],"reviewCount":0}} as const;
export type KawnFloorKey=keyof typeof KAWN_FLOORS;
export type KawnShape={code:string;d:string;review:boolean;method:"source-label"|"typical-floor-inference"};
export type KawnFloorData={floor:string;name:string;viewBox:string;sourceHash:string;sourceType:string;image:string;units:KawnShape[];unassigned?:{id:string;d:string}[]};
export const KAWN_SOURCE_HASH="4b8731ccc3b8da4302370c3ef6cd32cf4ca96808de21b4f3c90312ddef0036f9";
export function kawnFloorKey(raw:string):KawnFloorKey|null {
 const s=String(raw||"").normalize("NFKC").trim().toLowerCase().replace(/\s+/g,"");
 if(/^(?:0?[0-7])$/.test(s))return String(Number(s)) as KawnFloorKey;
 const words:Record<string,KawnFloorKey>={ground:"0",gr:"0",first:"1","1st":"1",second:"2","2nd":"2",third:"3","3rd":"3",fourth:"4","4th":"4",fifth:"5","5th":"5",sixth:"6","6th":"6",seventh:"7","7th":"7","الأرضي":"0","الارضي":"0","الأول":"1","الاول":"1","الثاني":"2","الثالث":"3","الرابع":"4","الخامس":"5","السادس":"6","السابع":"7"};
 const label=s.replace(/^0?[0-7][-_]/,"");
 return words[label]??null;
}

export const KAWN_ASSET_REVISION="autocad-coded-3";
