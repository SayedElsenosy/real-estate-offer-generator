import {normalize,detectInventoryHeader,inventoryReadRange} from "@/lib/inventory-columns";
import { readGoogleAccount, saveGoogleAccessToken } from "@/lib/public-data";
import { getExcelInventory } from "@/lib/excel-inventory";
import { kawnRowBelongs } from "@/lib/kawn-inventory-scope";
import { unitTypeColumnForProject } from "@/lib/unit-type";
import type { CairoFoodPricing } from "@/lib/cairo-food-pricing";

export type InventoryUnit = {
  code: string;
  price: string;
  area: string;
  floor: string;
  status: string;
  project: string;
  /** Official optional type/category from the live inventory heading. */
  type?: string;
  /** Verified restaurant indoor/outdoor rate breakdown; absent for other units. */
  foodPricing?: CairoFoodPricing;
  /** Server-only raw source fields. Never include in inventory list responses. */
  sourceHeaders?: string[];
  sourceCells?: string[];
};

import {isAvailable} from "@/lib/availability";
export {isAvailable} from "@/lib/availability";

let inventoryToken: { email: string; token: string; expiresAt: number } | undefined;

function base64Url(bytes: Uint8Array): string {
  return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(""))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function inventoryServiceToken(credentials: string): Promise<string> {
  const { client_email: email, private_key: pem } = JSON.parse(credentials) as {
    client_email?: string;
    private_key?: string;
  };
  if (!email || !pem) throw new Error("Inventory service account configuration is incomplete");

  const now = Math.floor(Date.now() / 1000);
  if (inventoryToken?.email === email && inventoryToken.expiresAt > now + 90)
    return inventoryToken.token;

  const tokenUrl = "https://oauth2.googleapis.com/token";
  const encoder = new TextEncoder();
  const keyBytes = Uint8Array.from(
    atob(pem.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, "")),
    char => char.charCodeAt(0)
  );
  const key = await crypto.subtle.importKey(
    "pkcs8", keyBytes, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]
  );
  const claims = {
    iss: email,
    scope: "https://www.googleapis.com/auth/spreadsheets.readonly https://www.googleapis.com/auth/drive.readonly",
    aud: tokenUrl,
    iat: now,
    exp: now + 3600
  };
  const unsigned = base64Url(encoder.encode(JSON.stringify({ alg: "RS256", typ: "JWT" }))) +
    "." + base64Url(encoder.encode(JSON.stringify(claims)));
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, encoder.encode(unsigned));
  const response = await fetch(tokenUrl, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: unsigned + "." + base64Url(new Uint8Array(signature))
    }),
    cache: "no-store"
  });
  if (!response.ok) {
    console.warn("Inventory service account token request failed", { status: response.status });
    throw new Error("Google inventory service authorization failed");
  }
  const payload = await response.json() as { access_token?: string; expires_in?: number };
  if (!payload.access_token || typeof payload.expires_in !== "number")
    throw new Error("Google returned an incomplete inventory service token");
  inventoryToken = { email, token: payload.access_token, expiresAt: now + payload.expires_in };
  return inventoryToken.token;
}

async function accessToken(userId: string): Promise<string> {
  const credentials = process.env.GOOGLE_INVENTORY_SERVICE_ACCOUNT;
  if (credentials) return inventoryServiceToken(credentials);

  const account = await readGoogleAccount(userId);
  if (!account) throw new Error("Google account is not connected");
  if (account.access_token && account.expires_at &&
    account.expires_at > Math.floor(Date.now() / 1000) + 90)
    return account.access_token;
  if (!account.refresh_token)
    throw new Error("Google authorization needs renewal. Sign out and sign in again.");
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: account.refresh_token,
      grant_type: "refresh_token"
    }),
    cache: "no-store"
  });
  if (!response.ok) throw new Error("Google token refresh failed. Please sign in again.");
  const payload = await response.json() as { access_token: string; expires_in: number };
  await saveGoogleAccessToken(account.id, payload.access_token, Math.floor(Date.now() / 1000) + payload.expires_in);
  return payload.access_token;
}

export { accessToken as getGoogleAccessToken };

/** Small metadata check to avoid repeatedly downloading and parsing Cairo Plaza XLSX.
 * Requires the same read-only Google Drive scope as its normal download.
 */
export async function getDriveFileRevision(userId: string, fileId: string): Promise<string> {
  const token = await accessToken(userId);
  const url = "https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(fileId) +
    "?fields=" + encodeURIComponent("id,version,modifiedTime,md5Checksum");
  const response = await fetch(url, {
    headers: { Authorization: "Bearer " + token }, cache: "no-store"
  });
  if (!response.ok) throw new Error("Google Drive could not verify the Excel file version");
  const info = await response.json() as { version?: string; modifiedTime?: string; md5Checksum?: string };
  const revision = [info.version || "",info.md5Checksum || "",info.modifiedTime || ""].join(":");
  if (!revision.replace(/:/g,"")) throw new Error("Google Drive returned no Excel file version");
  return revision;
}

export async function getLiveInventory(
  userId: string, spreadsheetId: string, range: string, projectName: string
): Promise<InventoryUnit[]> {
  const token = await accessToken(userId);
  if (projectName.toLowerCase().replace(/\s+/g, "-") === "cairo-plaza") {
    return getExcelInventory(token, spreadsheetId, range, projectName);
  }
  const url = "https://sheets.googleapis.com/v4/spreadsheets/" +
    encodeURIComponent(spreadsheetId) + "/values/" + encodeURIComponent(inventoryReadRange(range));
  const response = await fetch(url, {
    headers: { Authorization: "Bearer " + token }, cache: "no-store"
  });
  if (!response.ok) {
    if (response.status === 403)
      throw new Error("Google Sheets permission denied: this Google account needs Reader access and Sheets scope.");
    if (response.status === 404)
      throw new Error("Spreadsheet was not found or the selected worksheet is unavailable.");
    if (response.status === 400)
      throw new Error("Google Sheets cannot read this range or document. Check that it is a native Google Sheet and verify its tab.");
    throw new Error("Google Sheets returned HTTP " + response.status);
  }
  const result = await response.json() as { values?: (string | number)[][] };
  const source=result.values||[];
  const {index,headers,columns}=detectInventoryHeader(projectName,source);
  const rows=source.slice(index+1);
  const typeColumn = unitTypeColumnForProject(headers,projectName);
  const kawnProjectColumn = projectName.trim().toLowerCase()==="kawn" ? headers.findIndex(h=>["project","projectname","المشروع"].includes(normalize(h))) : -1;
  const unique = new Map<string, InventoryUnit>();
  for (const row of rows) {
    const cell = (column: number): string =>
      column < 0 ? "" : String(row[column] ?? "").trim();
    if(kawnProjectColumn>=0&&!kawnRowBelongs(cell(kawnProjectColumn)))continue;
    const code = cell(columns.code);
    if (!code) continue;
    const rawPrice = cell(columns.price);
    const priceValue = Number(rawPrice.replace(/[,\s]/g, ""));
    if (!Number.isFinite(priceValue) || priceValue <= 0) continue;
    const status = cell(columns.status);
    if (!status) continue;
    const identity = JSON.stringify([code, cell(columns.floor)]);
    const sourceCells=Array.from(row,v=>String(v??"").trim());
    const previous=unique.get(identity);
    if(previous){if(JSON.stringify(previous.sourceCells)===JSON.stringify(sourceCells))continue;throw new Error(projectName+" inventory schema: conflicting duplicate unit and floor "+code); }
    unique.set(identity, {
      code, price: rawPrice, area: cell(columns.area), floor: cell(columns.floor),
      status, project: projectName, type: cell(typeColumn),
      sourceHeaders: headers, sourceCells
    });
  }
  return [...unique.values()];
}
