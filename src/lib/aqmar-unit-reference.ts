import {aqmarBuildingType,parseAqmarCode,aqmarFloorReference} from "./aqmar-site-map.ts";
type Unit={code:string;floor:string;area:string;type?:string};
type Ref=[number,string,number]; // source gross area, original crop suffix, source page
const ref=(area:number,asset:string):Ref=>[area,asset,Number(asset.split("-")[0])];
const floors=["ground","first","second","third","fourth","fifth"];
/** Match original brochure groups by documented building type, floor, wing/position,
 * and a maximum 0.25 m² source rounding difference. Never infer a missing type by area.
 * The source itself groups mirrored variants; do not claim an exact unit outline. */
export function aqmarUnitReference(u:Unit){
 const p=parseAqmarCode(u.code);if(!p)return null;
 const type=aqmarBuildingType(p.building);if(type===null||type==="H")return null;
 const f=u.floor.trim().toLowerCase();
 if(f!==floors[p.floor]&&!f.startsWith(floors[p.floor]+"+")&&!f.startsWith(floors[p.floor]+" +"))return null;
 const n=p.unit,wing=p.wing;
 if((type===6||type===7)?!!wing:!["A","B"].includes(wing))return null;
 const a=wing==="B"?5-n:n;
 let r:Ref|undefined;
 const pick=(list:Ref[],position=a)=>list[position-1];
 switch(type){
 case 1:r=p.floor===0?pick([ref(100,"31-L"),ref(127.7,"31-R"),ref(110.4,"32-L"),ref(109.8,"32-R")]):pick([ref(130.9,"34-L"),ref(131.7,"34-R"),ref(111.4,"35-L"),ref(106.3,"35-R")]);break;
 case 2:r=p.floor===0?pick([ref(88,"39-L"),ref(135.8,"39-R"),ref(101.6,"40-L"),ref(100.5,"40-R")]):pick([ref(129,"42-L"),ref(131.3,"42-R"),ref(102.9,"43-L"),ref(101.5,"43-R")]);break;
 case 3:r=p.floor===0?pick([ref(88.5,"47-L"),ref(146,"47-R"),ref(138.75,"48-L"),ref(139,"48-R")]):p.floor===5?([1,4].includes(a)?ref(170.5,"54-F"):[2,3].includes(a)?ref(172.25,"55-F"):undefined):pick([ref(140.9,"50-L"),ref(142.5,"50-R"),ref(142.5,"51-L"),ref(140,"51-R")]);break;
 case 4:
  if(p.floor===0)r=a===1?ref(115.8,"60-L"):a===4?ref(75.7,"60-R"):undefined;
  else if([1,4].includes(a))r=ref(108.5,p.floor===1?"61-R":"62-R");
  else if([2,3].includes(a)&&p.floor===2)r=ref(217,"63-F");
  else if([2,3].includes(a)&&p.floor===4)r=ref(257,"64-F");
  break;
 case 5:
  if(p.floor===0)r=a===1?ref(112.5,"68-L"):a===4?ref(117,"68-R"):undefined;
  else if(p.floor===1)r=a===1?ref(108.5,"73-L"):a===4?ref(110.6,"73-R"):undefined;
  else if(p.floor===2)r=a===1?ref(108.5,"79-L"):a===4?ref(109.9,"79-R"):a===2?ref(230.25,"77-F"):a===3?ref(238,"78-F"):undefined;
  else if(p.floor===4)r=a===2?ref(287,"82-F"):a===3?ref(285.9,"83-F"):undefined;
  break;
 case 6:r=p.floor===0?pick([ref(98.15,"87-L"),ref(156.25,"87-R"),ref(156.25,"88-L"),ref(136.9,"88-R")],n):[1,4].includes(n)?ref(136,"90-L"):[2,3].includes(n)?ref(159.5,"90-R"):undefined;break;
 case 7:r=p.floor===0?pick([ref(106.25,"94-L"),ref(197.25,"94-R"),ref(197.25,"94-R"),ref(108.45,"95-L"),ref(78,"95-R")],n):[1,4].includes(n)?ref(113,"97-L"):[2,3].includes(n)?ref(201.65,"97-R"):n===5?ref(115.5,"98-L"):undefined;break;
 }
 const area=Number(u.area.replace(/,/g,"").trim());
 if(!r||!Number.isFinite(area)||area<=0||Math.abs(area-r[0])>0.2500001)return null;
 return {building:p.building,wing,architecturalType:type,floor:p.floor,unit:p.unit,area:r[0],asset:"unit-"+r[1],page:r[2],floorPage:aqmarFloorReference(p.building,p.floor)};
}
