import { db } from "@/lib/db";
import { getExcelInventory } from "@/lib/excel-inventory";

export type InventoryUnit = {
  code: string;
  price: string;
  area: string;
  floor: string;
  status: string;
  project: string;
  brokerDetails?: { type: string; rate: string; outdoorArea: string; outdoorRate: string };
};

export function isAvailable(status: string): boolean {
  const normalized = String(status).normalize("NFKC").trim().toLowerCase().replace(/\s+/g, "");
  return ["available", "avail", "for sale", "forsale", "متاح", "متاحة", "متوفر", "متوفرة"].includes(normalized);
}

async function accessToken(userId: string): Promise<string> {
  const account = await db().account.findFirst({ where: { userId, provider: "google" } });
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
  await db().account.update({
    where: { id: account.id },
    data: { access_token: payload.access_token,
      expires_at: Math.floor(Date.now() / 1000) + payload.expires_in }
  });
  return payload.access_token;
}

function normalize(value: string): string {
  return String(value).normalize("NFKC").toLowerCase().replace(/[\s_\-().\n/]/g, "");
}
type ColumnKey = "code" | "price" | "area" | "floor" | "status";
type Layout = { columns: Record<ColumnKey, number>; expected: Partial<Record<ColumnKey, string[]>> };
const layoutByProject: Record<string, Layout> = {
  kawn: {
    columns: { code: 0, price: 12, area: 8, floor: 3, status: 10 },
    expected: { code: ["unitcode"], price: ["totalprice"], area: ["grossarea"],
      floor: ["floorno"], status: ["status"] }
  },
  nasa: {
    columns: { code: 4, price: 10, area: 5, floor: 2, status: 13 },
    expected: { code: ["unitcode"], price: ["totalunit"], area: ["grossarea"],
      floor: ["floor"], status: ["status"] }
  },
  aqmar: {
    columns: { code: 5, price: 20, area: 15, floor: 4, status: 6 },
    expected: { code: ["unit"], price: ["totalunitprice"], area: ["bua"],
      floor: ["floor"], status: ["status"] }
  },
  vida: {
    columns: { code: 4, price: 16, area: 7, floor: 3, status: 9 },
    expected: { code: ["unitcode"], price: ["totalprice"], area: ["bua"],
      floor: ["floor"], status: ["status"] }
  }
};
const defaultColumnNames: Record<ColumnKey, string[]> = {
  code: ["unitcode", "code", "unitid", "unitnumber", "كودالوحدة", "الوحدة"],
  price: ["totalprice", "totalunitprice", "totalunit", "price", "unitprice", "sellingprice", "السعر"],
  area: ["grossarea", "bua", "area", "netarea", "unitarea", "المساحة"],
  floor: ["floorno", "floor", "floornumber", "الطابق", "الدور"],
  status: ["status", "availability", "unitstatus", "الحالة"]
};
function getColumns(projectName: string, headers: string[]): Record<ColumnKey, number> {
  const normalizedName = projectName.toLowerCase().replace(/\s+/g, "-");
  const layout = layoutByProject[normalizedName];
  const columns = {} as Record<ColumnKey, number>;
  for (const key of Object.keys(defaultColumnNames) as ColumnKey[]) {
    const preferred = layout?.expected[key] || [];
    const exact = headers.map((h, i) => preferred.includes(normalize(h)) ? i : -1).filter(i => i >= 0);
    const aliases = headers.map((h, i) => defaultColumnNames[key].includes(normalize(h)) ? i : -1).filter(i => i >= 0);
    const matches = exact.length ? exact : aliases;
    if (matches.length > 1) throw new Error("Ambiguous inventory header for " + key + ". No price was guessed.");
    columns[key] = matches[0] ?? -1;
  }
  return columns;
}
export async function getLiveInventory(
  userId: string, spreadsheetId: string, range: string, projectName: string, includeBrokerDetails = false
): Promise<InventoryUnit[]> {
  const token = await accessToken(userId);
  if (projectName.toLowerCase().replace(/\s+/g, "-") === "cairo-plaza") {
    return getExcelInventory(token, spreadsheetId, range, projectName, includeBrokerDetails);
  }
  const url = "https://sheets.googleapis.com/v4/spreadsheets/" +
    encodeURIComponent(spreadsheetId) + "/values/" + encodeURIComponent(range);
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
  const [headersRaw, ...rows] = result.values || [];
  if (!headersRaw || !rows.some(row => row.some(cell => String(cell ?? "").trim()))) return [];
  const headers = headersRaw.map(String);
  const columns = getColumns(projectName, headers);
  if (Object.values(columns).some(index => index < 0))
    throw new Error("Sheet must include Unit Code, Total Price, Area, Floor and Status columns.");
  const unique = new Map<string, InventoryUnit>();
  for (const row of rows) {
    const cell = (column: number): string =>
      column < 0 ? "" : String(row[column] ?? "").trim();
    const code = cell(columns.code);
    if (!code) continue;
    const rawPrice = cell(columns.price);
    const priceValue = Number(rawPrice.replace(/[,\s]/g, ""));
    if (!Number.isFinite(priceValue) || priceValue <= 0) continue;
    const status = cell(columns.status);
    if (!status) continue;
    const identity = JSON.stringify([code, cell(columns.floor)]);
    if (unique.has(identity)) throw new Error("Duplicate inventory unit and floor: " + code);
    unique.set(identity, {
      code, price: rawPrice, area: cell(columns.area), floor: cell(columns.floor),
      status, project: projectName
    });
  }
  return [...unique.values()];
}
