import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/guards";
import { getLiveInventory, isAvailable } from "@/lib/sheets";
import { schedulesFor, renderOriginalOffer } from "@/lib/render-offer";
import { unitKey } from "@/lib/unit-code";

export const runtime = "nodejs";
export const maxDuration = 60;
const inputSchema = z.object({
  projectId: z.string().min(1),
  unitCode: z.string().min(1),
  unitFloor: z.string().min(1),
  planIds: z.array(z.string()).min(1).max(5)
});
export async function POST(req: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { projectId, unitCode, unitFloor, planIds } = inputSchema.parse(await req.json());
    const project = await db().project.findUnique({ where: { id: projectId }, include: { floorPlans: true } });
    if (!project?.spreadsheetId) return NextResponse.json({ error: "Project inventory is not connected" }, { status: 409 });
    const units = await getLiveInventory(user.id, project.spreadsheetId, project.sheetRange, project.name);
    const matchingUnits = units.filter(value =>
      unitKey(value.code) === unitKey(unitCode) && value.floor === unitFloor);
    if (matchingUnits.length > 1)
      return NextResponse.json({ error: "Ambiguous unit code and floor. Cannot issue offer." }, { status: 409 });
    const unit = matchingUnits.length === 1 ? matchingUnits[0] : undefined;
    if (!unit) return NextResponse.json({ error: "Unit does not exist in the live inventory" }, { status: 404 });
    if (!isAvailable(unit.status)) return NextResponse.json({ error: "Unit is no longer available" }, { status: 409 });
    const uniquePlanIds = [...new Set(planIds)];
    if (uniquePlanIds.length !== planIds.length) return NextResponse.json({ error: "Duplicate plan selection" }, { status: 400 });
    const plans = await db().paymentPlan.findMany({ where: { id: { in: uniquePlanIds }, projectId } });
    if (plans.length !== uniquePlanIds.length) return NextResponse.json({ error: "Invalid payment plan" }, { status: 400 });
    const date = new Date();
    const schedules = schedulesFor(unit, plans, date);
    const pdfBytes = await renderOriginalOffer(project, units, unit, schedules, date);
    // PDF is generated in-memory and streamed directly to the browser.
    // Never persist quotation PDF, unit snapshot, schedules, or quote history.
    const safeCode = unit.code.replace(/[^a-z0-9_-]/gi, "_");
    return new Response(new Uint8Array(pdfBytes), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": 'attachment; filename="Offer-' + safeCode + '.pdf"',
        "Cache-Control": "no-store" }
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not issue offer" }, { status: 400 });
  }
}
export async function GET() {
  return NextResponse.json({ error: "Offer history is disabled. Downloaded proposals are not stored." },
    { status: 410, headers: { "Cache-Control": "no-store" } });
}
