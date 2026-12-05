export function normalize(value: string): string {
  return String(value).normalize("NFKC").toLowerCase().replace(/[\s_\-().\n/]/g, "");
}
type ColumnKey = "code" | "price" | "area" | "floor" | "status";
type Layout = { expected: Partial<Record<ColumnKey, string[]>> };
const layoutByProject: Record<string, Layout> = {
  "cairo-plaza": { expected: { code: ["column1","unitcode","unit"], price: ["totalprice"], area: ["grossareasqm","grossarea"], floor: ["floornumber"], status: ["availabilitystatus"] } },
  kawn: {
    expected: { code: ["unitcode"], price: ["totalprice"], area: ["grossarea"],
      floor: ["floorno"], status: ["status"] }
  },
  nasa: {
    expected: { code: ["unitcode"], price: ["totalunit"], area: ["grossarea"],
      floor: ["floor"], status: ["status"] }
  },
  aqmar: {
    expected: { code: ["unit", "unitcode"], price: ["totalunitprice", "totalsellingprice"], area: ["bua"],
      floor: ["floor"], status: ["status"] }
  },
  vida: {
    expected: { code: ["unitcode"], price: ["totalsellingprice", "totalprice"], area: ["bua"],
      floor: ["floor"], status: ["status"] }
  }
};
const defaultColumnNames: Record<ColumnKey, string[]> = {
  code: ["unitcode", "unit", "code", "unitid", "unitnumber", "كودالوحدة", "كودالوحده", "رقمالوحدة", "الوحدة"],
  price: ["totalprice", "totalunitprice", "totalunit", "totalsellingprice", "إجماليالسعر", "اجماليالسعر", "سعرالوحدةالكلي"],
  area: ["grossarea", "grossareasqm", "bua", "area", "areasqm", "unitarea", "المساحة", "المساحةالإجمالية", "المساحةالاجمالية"],
  floor: ["floorno", "floor", "floornumber", "الطابق", "الدور"],
  status: ["status", "availability", "availabilitystatus", "unitstatus", "الحالة", "حالةالوحدة", "حالةالاتاحة"]
};
export function getColumns(projectName: string, headers: string[]): Record<ColumnKey, number> {
  const normalizedName = projectName.trim().toLowerCase().replace(/\s+/g, "-");
  const layout = layoutByProject[normalizedName];
  const columns = {} as Record<ColumnKey, number>;
  for (const key of Object.keys(defaultColumnNames) as ColumnKey[]) {
    const preferred = layout?.expected[key] || [];
    const exact = headers.map((h,i) => preferred.includes(normalize(h)) ? i : -1).filter(i => i >= 0);
    const aliases = headers.map((h,i) => defaultColumnNames[key].includes(normalize(h)) ? i : -1).filter(i => i >= 0);
    // Vida offers use the full selling total (including garage fees), not
    // Original Price, After Discount, Contract Price or the per-metre rate.
    const vidaSelling = ["vida","aqmar"].includes(normalizedName)&&key==="price"
      ? headers.flatMap((h,i)=>normalize(h)==="totalsellingprice"?[i]:[]) : [];
    const matches = vidaSelling.length ? vidaSelling : exact.length ? exact : ["vida","aqmar"].includes(normalizedName)&&key==="price" ? [] : aliases;
    if (matches.length > 1) throw new Error("Ambiguous inventory header for " + key + ". No price was guessed.");
    columns[key] = matches[0] ?? -1;
  }
  return columns;
}

// Configured whole-column ranges are legacy width hints, not schema limits.
// Read the complete named worksheet; preserve deliberately bounded row ranges.
export function inventoryReadRange(range:string):string{
 const m=/^(.+)!\$?[A-Z]+:\$?[A-Z]+$/i.exec(range.trim());
 if(!m)return range;
 const tab=m[1];
 return tab.startsWith("'")&&tab.endsWith("'")?tab:"'"+tab.replace(/'/g,"''")+"'";
}
export function requireInventoryColumns(projectName:string,headers:string[]){
 const columns=getColumns(projectName,headers);
 const missing=Object.entries(columns).filter(([,i])=>i<0).map(([key])=>key);
 if(missing.length)throw Error(projectName+" inventory missing column(s): "+missing.join(", ")+". No price was guessed.");
 return columns;
}

/** Only a complete, unambiguous set of authoritative headings qualifies. Never infer positions. */
export function detectInventoryHeader(projectName:string,source:readonly (readonly unknown[])[]){
 const candidates:{index:number;headers:string[];columns:ReturnType<typeof requireInventoryColumns>}[]=[];
 let reason="";
 for(let index=0;index<Math.min(source.length,25);index++){
  const headers=Array.from(source[index],v=>String(v??"").trim());
  try{candidates.push({index,headers,columns:requireInventoryColumns(projectName,headers)});}
  catch(e){if(!reason||String(e).includes("Ambiguous"))reason=e instanceof Error?e.message:String(e);}
 }
 if(!candidates.length)throw new Error(projectName+" inventory schema: "+(reason||"no complete header found")+". No price was guessed.");
 // Some workbooks have consecutive summary/detail headings. Permit only
 // adjacent headers with exactly the same authoritative field positions.
 const first=candidates[0];
 if(candidates.some((c,i)=>c.index!==first.index+i||Object.keys(first.columns).some(k=>c.columns[k as ColumnKey]!==first.columns[k as ColumnKey])))throw new Error(projectName+" inventory schema: multiple possible header rows. No price was guessed.");
 return candidates[candidates.length-1];
}
