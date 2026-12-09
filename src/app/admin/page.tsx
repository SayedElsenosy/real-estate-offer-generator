import { redirect } from "next/navigation";
import Link from "next/link";
import { currentWorkspaceAccount } from "@/lib/workspace-account";
import { AccountAdminOverview, AccountLogout } from "@/components/AccountAdminOverview";
import { sharedOwnerEmail } from "@/lib/shared-access";
import { db } from "@/lib/db";
import AdminPanel from "@/components/AdminPanel";
import { CAIRO_PLAZA_PROJECT_ID, hasAuthoritativeCairoDwgSource } from "@/lib/cairo-architectural-source";
import { T } from "@/components/LanguageProvider";
export const dynamic = "force-dynamic";
export default async function AdminPage() {
  const account = await currentWorkspaceAccount();
  if (!account) redirect("/login?next=admin");
  if (account.role !== "admin") return <main style={{padding:40}}><h1><T text="Administrator access required" /></h1><p><T text="Only authorized administrators can configure inventory sources and payment plans." /></p><Link href="/studio"><T text="Back to Studio" /></Link></main>;
  const projects = await db().project.findMany({ include: { paymentPlans: true, floorPlans: true }, orderBy: { name: "asc" } });
  const safeProjects = projects.map(project => project.id === CAIRO_PLAZA_PROJECT_ID
    ? {...project, floorPlans: project.floorPlans.map(f => hasAuthoritativeCairoDwgSource(f) ? f
        : {...f, shapes: [], markers: [], backgroundData: null, reviewStatus: "DRAFT"})}
    : project);
  return <><AccountAdminOverview/><AdminPanel email={account.email} canManageAccounts={account.email===sharedOwnerEmail()} projects={JSON.parse(JSON.stringify(safeProjects))} logout={<AccountLogout/>}/></>;
}
