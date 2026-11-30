export const KAWN_FLOORS = {"0":{"driveId":"1r1Ed8GdEJfGhLqC0PKGgSYy4GJRZn_w1","name":"Ground","count":208,"sharedCodes":[]},"1":{"driveId":"1SlEX8KhnIbxym7wq6pf-Rt3WyY-We4sn","name":"First","count":33,"sharedCodes":[]},"2":{"driveId":"1wGUVxVQVjo2dJSxpfNAlMK9JtuNRZRe2","name":"Second","count":135,"sharedCodes":["B-off-2nd-019","B-off-2nd-020"]},"3":{"driveId":"1i6bJuwpYFmubxLYS_O5LVePQnxw5QohL","name":"Third","count":68,"sharedCodes":["B-off-3rd-019","B-off-3rd-020"]},"4":{"driveId":"1IHeJj4kFfODRjix1clsxDOVpvu1bgb29","name":"Fourth","count":123,"sharedCodes":["B-off-4th-019","B-off-4th-020"]},"5":{"driveId":"1YRA2tWB-KVF4ugBC0wAkrh3hNv7gORwo","name":"Fifth","count":64,"sharedCodes":["B-off-5th-019","B-off-5th-020"]},"6":{"driveId":"1C-tDA-GbVPNk1UqHuXKa9VnyQVFoy_LM","name":"Sixth","count":68,"sharedCodes":["B-off-6th-019","B-off-6th-020"]},"7":{"driveId":"1fcNaiYn4Ht8a3W4gnogmup-b5tQY1vAf","name":"Seventh","count":68,"sharedCodes":["B-off-7th-019","B-off-7th-020"]}} as const;
export type KawnFloorKey=keyof typeof KAWN_FLOORS;
export type KawnShape={code:string;d:string;review:boolean;method:"source-label"|"typical-floor-inference"};
export type KawnFloorData={floor:string;name:string;viewBox:string;sourceHash:string;sourceType:string;image:string;units:KawnShape[]};
export const KAWN_SOURCE_HASH="4b8731ccc3b8da4302370c3ef6cd32cf4ca96808de21b4f3c90312ddef0036f9";
export function kawnFloorKey(raw:string):KawnFloorKey|null {
 const s=String(raw||"").normalize("NFKC").trim().toLowerCase().replace(/\s+/g,"");
 if(/^(?:0?[0-7])$/.test(s))return String(Number(s)) as KawnFloorKey;
 const words:Record<string,KawnFloorKey>={ground:"0",gr:"0",first:"1","1st":"1",second:"2","2nd":"2",third:"3","3rd":"3",fourth:"4","4th":"4",fifth:"5","5th":"5",sixth:"6","6th":"6",seventh:"7","7th":"7","الأرضي":"0","الارضي":"0","الأول":"1","الاول":"1","الثاني":"2","الثالث":"3","الرابع":"4","الخامس":"5","السادس":"6","السابع":"7"};
 const label=s.replace(/^0?[0-7][-_]/,"");
 return words[label]??null;
}
