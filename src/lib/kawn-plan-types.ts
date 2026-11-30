export const KAWN_FLOORS = {"0":{"driveId":"10KI3I20-iXG_fzJB7Upu3L5QuwvfBIAZ","name":"Ground","count":21},"1":{"driveId":"1nbTI9xIE-qF6iHfBwoL3zcBEXAa7v9Pp","name":"First","count":0},"2":{"driveId":"18jvES8jG_sMOEB3hnSpIABNA5AzB8MfL","name":"Second","count":12},"3":{"driveId":"1j9BCWVuyPJ6sf9oitLKtfhOTNvFybyef","name":"Third","count":68},"4":{"driveId":"1OCmzWH8XKgGw9GyKzWP6RSSdUDQQ6ni9","name":"Fourth","count":14},"5":{"driveId":"1Jw2T3KgJgWGLchjABkZeW8yB0PcbVpIY","name":"Fifth","count":0},"6":{"driveId":"1vYNpzesNrdMESjgfoEgjrtVBmoN89yop","name":"Sixth","count":0},"7":{"driveId":"1K4suZUJvp7KQj8HdgOHXwhDr9BSE0Sbn","name":"Seventh","count":0}} as const;
export type KawnFloorKey=keyof typeof KAWN_FLOORS;
export type KawnShape={code:string;d:string;review:boolean;method:"source-label"|"typical-floor-inference"};
export type KawnFloorData={floor:string;name:string;viewBox:string;sourceHash:string;sourceType:string;image:string;units:KawnShape[]};
export const KAWN_SOURCE_HASH="06cd3144f8827a16629b1a33028030060450ae3a6153630c7dc9e868e46850de";
export function kawnFloorKey(raw:string):KawnFloorKey|null {
 const s=String(raw||"").normalize("NFKC").trim().toLowerCase().replace(/\s+/g,"");
 if(/^(?:0?[0-7])$/.test(s))return String(Number(s)) as KawnFloorKey;
 const words:Record<string,KawnFloorKey>={ground:"0",gr:"0",first:"1","1st":"1",second:"2","2nd":"2",third:"3","3rd":"3",fourth:"4","4th":"4",fifth:"5","5th":"5",sixth:"6","6th":"6",seventh:"7","7th":"7","الأرضي":"0","الارضي":"0","الأول":"1","الاول":"1","الثاني":"2","الثالث":"3","الرابع":"4","الخامس":"5","السادس":"6","السابع":"7"};
 const label=s.replace(/^0?[0-7][-_]/,"");
 return words[label]??null;
}
