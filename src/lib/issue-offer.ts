import {getBrochureOfferArtwork} from "@/lib/brochure-offer-assets";
import {catalogSchedule,catalogSnapshot} from "@/lib/broker-catalog";
import {pdfActivityReceipt} from "@/lib/pdf-activity-receipt";
import {markAccountActivity} from "@/lib/workspace-account";
import {recordStudy} from "@/lib/usage-study";
import {recordOffer} from "@/lib/activity-store";
import { NextResponse } from "next/server";
import { z } from "zod";
import { readPublicProject, readOfferPlans } from "@/lib/public-data";
import { currentUserWithAccess } from "@/lib/guards";
import { isAvailable } from "@/lib/sheets";
import { getRecentInventory } from "@/lib/inventory-cache";
import {brokerDate,brokerSnapshot,brokerHash,brokerSchedule,eligibleBrokerPlan} from "@/lib/broker-service";
import { calculateVidaWorkbookSchedule, isVidaWorkbookPlanId } from "@/lib/vida-payments";
import { getCairoOfferLocation } from "@/lib/cairo-offer-location";
import { getKawnOfferArtwork } from "@/lib/kawn-offer-assets";
import { getKawnOfferLocation } from "@/lib/kawn-offer-location";
import { getNasaOfferLocation } from "@/lib/nasa-offer-location";
import { getVidaOfferArtwork } from "@/lib/vida-offer-assets";
import { vidaOfferDetails } from "@/lib/vida-offer-details";
import {getAqmarPdfDrawing} from "@/lib/aqmar-offer-drawing";
import { getVidaPdfDrawing } from "@/lib/vida-brochure-download";
import { getCairoPremiumArtwork } from "@/lib/cairo-premium-assets";
import { dynamicUnitShapes,partitionKey } from "@/lib/dynamic-unit-geometry";
import { unitKey } from "@/lib/unit-code";
import type { FloorGeometry } from "@/lib/pdf";
import { createPropertyOfferPdf } from "@/lib/workers-pdf";
import { CAIRO_PLAZA_PROJECT_ID, hasAuthoritativeCairoDwgSource } from "@/lib/cairo-architectural-source";

const inputSchema = z.object({
  projectId: z.string().min(1),
  unitCode: z.string().min(1),
  unitFloor: z.string().min(1),
  planIds: z.array(z.string()).min(1).max(5),
  language: z.enum(["ar","en"]).default("ar")
});
function trustedLogo(url: string | null): string | null {
  if (!url) return null;
  if (url.length<=380000 && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(url)) return url;
  try {
    const parsed = new URL(url);
    const allowed = (process.env.ALLOWED_LOGO_HOSTS || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
    return parsed.protocol === "https:" && (allowed.includes(parsed.hostname.toLowerCase()) || parsed.hostname.toLowerCase().endsWith(".fbcdn.net")) ? url : null;
  } catch { return null; }
}
export async function issueOffer(req:Request,broker?:{userId:string;day:string;hash?:string;catalog?:boolean}) {
  const access=broker?null:await currentUserWithAccess();
  const user = broker ? {id:broker.userId} : access?.user;
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { projectId, unitCode, unitFloor, planIds, language } = inputSchema.parse(await req.json());
    if(broker && ((!broker.catalog&&projectId!==CAIRO_PLAZA_PROJECT_ID) || planIds.length!==1 || language!=="ar"))return NextResponse.json({error:"Invalid broker scope"},{status:403});
    const project = await readPublicProject(projectId, unitFloor);
    if (!project?.spreadsheetId) return NextResponse.json({ error: "Project inventory is not connected" }, { status: 409 });
    const { units } = await getRecentInventory(user.id, project.spreadsheetId, project.sheetRange, project.name, true);
    const matchingUnits = units.filter(value =>
      unitKey(value.code) === unitKey(unitCode) && value.floor === unitFloor);
    if (matchingUnits.length > 1)
      return NextResponse.json({ error: "Ambiguous unit code and floor. Cannot issue offer." }, { status: 409 });
    const unit = matchingUnits.length === 1 ? matchingUnits[0] : undefined;
    if (!unit) return NextResponse.json({ error: "Unit does not exist in the live inventory" }, { status: 404 });
    if (!isAvailable(unit.status)) return NextResponse.json({ error: "Unit is no longer available" }, { status: 409 });
    const uniquePlanIds = [...new Set(planIds)];
    if (uniquePlanIds.length !== planIds.length) return NextResponse.json({ error: "Duplicate plan selection" }, { status: 400 });
    const plans = await readOfferPlans(projectId, uniquePlanIds);
    if (plans.length !== uniquePlanIds.length || (broker && !broker.catalog && !eligibleBrokerPlan(plans[0]))) return NextResponse.json({ error: "Invalid payment plan" }, { status: 400 });
    const date = broker ? brokerDate(broker.day) : new Date();
    const legacyBrokerSchedule = broker && !broker.catalog ? brokerSchedule(unit,plans[0],date) : null;
    const brokerScheduleResult = broker?.catalog ? catalogSchedule(projectId,unit,plans[0],date) : legacyBrokerSchedule;
    const schedules = brokerScheduleResult ? [brokerScheduleResult] : plans.map(plan => projectId==="vida" && isVidaWorkbookPlanId(plan.id)
      ? calculateVidaWorkbookSchedule(unit.price,plan.id,date)
      : brokerSchedule(unit,plan,date));
    const catalog=broker?.catalog&&brokerScheduleResult
      ?await catalogSnapshot(projectId,project.name,unit,plans[0],date,brokerScheduleResult):null;
    if(broker && (broker.catalog ? (!catalog || (broker.hash&&catalog.snapshotHash!==broker.hash)) :
      (!legacyBrokerSchedule || await brokerHash(await brokerSnapshot(unit,plans[0],legacyBrokerSchedule))!==broker.hash)))
      return NextResponse.json({error:"Offer changed or unavailable"},{status:409});
    const validatedHash=catalog?.snapshotHash??broker?.hash;
    const match = project.floorPlans.find(f => f.floor === unit.floor && f.reviewStatus === "APPROVED" &&
      (projectId !== CAIRO_PLAZA_PROJECT_ID || hasAuthoritativeCairoDwgSource(f)));
    const rawShapes = match?.shapes as { unitCode: string; d: string }[] | undefined;
    const geometry: FloorGeometry = match ? { viewBox: match.viewBox, backgroundData: match.backgroundData || null,
      shapes: dynamicUnitShapes((rawShapes || []).map(shape=>({...shape,code:shape.unitCode})),units.filter(value=>value.floor===unit.floor)).map(shape => {
        const candidates = units.filter(value => value.floor === unit.floor &&
          partitionKey(value.code) === partitionKey(shape.code));
        const current = candidates.length === 1 ? candidates[0] : undefined;
        const status: "AVAILABLE" | "UNAVAILABLE" | "SOLD_OUT" = !current
          ? "SOLD_OUT" : isAvailable(current.status) ? "AVAILABLE" : "UNAVAILABLE";
        return { unitCode: current?.code || shape.code, d: shape.d, status };
      }) } : null;
    const issuedAt = date.toISOString().slice(0, 10);
    const location = projectId === CAIRO_PLAZA_PROJECT_ID
      ? await getCairoOfferLocation(unit.code, unit.floor, units) : null;
    const nasaLocation = projectId==="nasa"
      ? await getNasaOfferLocation(user.id,unit.code,unit.floor,units) : null;
    const kawnArtwork=projectId==="kawn"?await getKawnOfferArtwork(user.id,unit):null;
    const kawnLocation=projectId==="kawn"?await getKawnOfferLocation(user.id,unit.code,unit.floor,units):null;
    const vidaArtwork=projectId==="vida"?await getVidaOfferArtwork(user.id):null;
    const vidaDetails=projectId==="vida"?vidaOfferDetails(unit):null;
    const vidaDrawing = projectId==="vida" ? await getVidaPdfDrawing(user.id,unit) : null;
    const [aqmarDrawing,brochureArtwork]=await Promise.all([
      projectId==="aqmar"?getAqmarPdfDrawing(user.id,unit):null,
      getBrochureOfferArtwork(user.id,projectId)
    ]);
    const cairoPremium=projectId===CAIRO_PLAZA_PROJECT_ID;
    const cairoArtwork=cairoPremium?await getCairoPremiumArtwork(user.id):null;
    // Workers-safe PDF engine. The former renderer relied on a Node URL/file
    // environment and failed with "Invalid URL string" on Cloudflare.
    // Only the approved sales-facing fields (including validated restaurant pricing)
    // go into the downloaded offer response. Never send entire private XLSX rows.
    const { sourceHeaders: _sourceHeaders, sourceCells: _sourceCells, ...offerUnit } = unit;
    const common = {
      company: project.companyName, logoUrl: trustedLogo(project.logoUrl),
      project: project.name, unit: offerUnit, issuedAt, floor: geometry, location, nasaLocation, kawnLocation, vidaDrawing,
      vidaArtwork,vidaDetails,kawnArtwork,aqmarDrawing,brochureArtwork,cairoPremium,cairoArtwork,schedules
    };
    // The studio renders its PDF locally. Prices, availability and financial
    // schedules still come exclusively from the authenticated server checks.
    if (req.headers.get("accept")?.includes("application/json")) {
      if(!broker)await recordOffer(projectId,unit,plans);
      await recordStudy(req,"pdf_prepared",access,undefined,Boolean(broker),projectId);
      const activityReceipt=access?.account?await pdfActivityReceipt(access.account.id):null;
      return NextResponse.json({ offer: common, language, ...(catalog?{broker:catalog}:{}), ...(activityReceipt?{activityReceipt}:{}) }, {
        headers: { "Cache-Control": "private, no-store", ...(validatedHash?{"x-offer-snapshot-sha256":validatedHash}:{}) }
      });
    }
    const pdfBytes = language==="ar"
      ? await (await import("@/lib/arabic-pdf")).createArabicOfferPdf(common)
      : await createPropertyOfferPdf(common);
    // PDF is generated in-memory and streamed directly to the browser.
    // Never persist quotation PDF, unit snapshot, schedules, or quote history.
    await recordOffer(projectId,unit,plans);
    await recordStudy(req,"pdf_prepared",access,undefined,Boolean(broker),projectId);
    const safeCode = unit.code.replace(/[^a-z0-9_-]/gi, "_");
    if(access?.account) await markAccountActivity(access.account.id,"made_offer");
    return new Response(new Uint8Array(pdfBytes), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": 'attachment; filename="' + (language==="ar"?"Arabic-Offer-":"Offer-") + safeCode + '.pdf"',
        "Cache-Control": "no-store", ...(validatedHash?{"x-offer-snapshot-sha256":validatedHash}:{}) }
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not issue offer" }, { status: 400 });
  }
}
