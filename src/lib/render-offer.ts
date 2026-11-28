import React from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import type { db } from "@/lib/db";
import { isAvailable, type InventoryUnit } from "@/lib/sheets";
import { calculateSchedule } from "@/lib/payment";
import { unitKey } from "@/lib/unit-code";
import { OfferDocument, type FloorGeometry } from "@/lib/pdf";
import { CAIRO_PLAZA_PROJECT_ID, hasAuthoritativeCairoDwgSource } from "@/lib/cairo-architectural-source";

function trustedLogo(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const allowed = (process.env.ALLOWED_LOGO_HOSTS || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
    return parsed.protocol === "https:" && allowed.includes(parsed.hostname.toLowerCase()) ? url : null;
  } catch { return null; }
}
type ProjectWithFloors = NonNullable<Awaited<ReturnType<ReturnType<typeof db>["project"]["findUnique"]>>> & { floorPlans: {floor:string|null;reviewStatus:string;sourceFileSha256:string|null;shapes:unknown;viewBox:string;backgroundData:string|null}[] };
type Plan = {name:string;downPaymentPct:{toString():string};months:number;maintenancePct:{toString():string};startOffsetMonths:number;installmentIntervalMonths:number;deliveryDate:string|null;deliveryCollectionEnabled:boolean;deliveryCollectionPct:{toString():string}};
export function schedulesFor(unit:InventoryUnit,plans:Plan[],date:Date) {
 return plans.map(plan => calculateSchedule(unit.price, {
      name: plan.name, downPaymentPct: plan.downPaymentPct.toString(), months: plan.months,
      maintenancePct: plan.maintenancePct.toString(), startOffsetMonths: plan.startOffsetMonths,
      installmentIntervalMonths: plan.installmentIntervalMonths, deliveryDate: plan.deliveryDate,
      deliveryCollectionEnabled: plan.deliveryCollectionEnabled,
      deliveryCollectionPct: plan.deliveryCollectionPct.toString()
    }, date));
}
export async function renderOriginalOffer(project:ProjectWithFloors,units:InventoryUnit[],unit:InventoryUnit,schedules:ReturnType<typeof schedulesFor>,date:Date){
    const match = project.floorPlans.find(f => f.floor === unit.floor && f.reviewStatus === "APPROVED" &&
      (project.id !== CAIRO_PLAZA_PROJECT_ID || hasAuthoritativeCairoDwgSource(f)));
    const rawShapes = match?.shapes as { unitCode: string; d: string }[] | undefined;
    const geometry: FloorGeometry = match ? { viewBox: match.viewBox, backgroundData: match.backgroundData || null,
      shapes: (rawShapes || []).map(shape => {
        const candidates = units.filter(value => value.floor === unit.floor &&
          unitKey(value.code) === unitKey(shape.unitCode));
        const current = candidates.length === 1 ? candidates[0] : undefined;
        const status: "AVAILABLE" | "UNAVAILABLE" | "SOLD_OUT" = !current
          ? "SOLD_OUT" : isAvailable(current.status) ? "AVAILABLE" : "UNAVAILABLE";
        return { unitCode: current?.code || shape.unitCode, d: shape.d, status };
      }) } : null;
    const issuedAt = date.toISOString().slice(0, 10);
    const pdfNode = React.createElement(OfferDocument, {
      company: project.companyName, logo: trustedLogo(project.logoUrl),
      project: project.name, unit, issuedAt, floor: geometry, schedules
    });
    const pdfBytes = await renderToBuffer(pdfNode as unknown as Parameters<typeof renderToBuffer>[0]);
    return pdfBytes;
}
