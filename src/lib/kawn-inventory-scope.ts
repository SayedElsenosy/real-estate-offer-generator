// Kawn shares a worksheet with other projects. Honor its explicit project field.
// Missing project labels are retained for compatibility; never reclassify a named foreign project.
export function kawnRowBelongs(project:string):boolean{
 const value=String(project||"").normalize("NFKC").trim().toLowerCase().replace(/\s+/g,"");
 return value===""||value==="kawn";
}
