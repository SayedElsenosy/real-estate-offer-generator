export type FavoriteUnit={projectId:string;code:string;floor:string};
export const favoriteKey=(u:FavoriteUnit)=>JSON.stringify([u.projectId,u.code.normalize("NFKC").trim().toUpperCase(),u.floor]);
export function normalizeFavorites(value:unknown):FavoriteUnit[]{
 if(!Array.isArray(value))return [];
 const rows=value.filter((u):u is FavoriteUnit=>!!u&&typeof u.projectId==="string"&&u.projectId.length>0&&u.projectId.length<=80&&typeof u.code==="string"&&u.code.length>0&&u.code.length<=120&&typeof u.floor==="string"&&u.floor.length>0&&u.floor.length<=80);
 return [...new Map(rows.map(u=>[favoriteKey(u),{projectId:u.projectId,code:u.code,floor:u.floor}])).values()].slice(0,100);
}
export function toggleFavorite(rows:FavoriteUnit[],unit:FavoriteUnit){
 const key=favoriteKey(unit);
 return rows.some(u=>favoriteKey(u)===key)?rows.filter(u=>favoriteKey(u)!==key):normalizeFavorites([...rows,unit]);
}
