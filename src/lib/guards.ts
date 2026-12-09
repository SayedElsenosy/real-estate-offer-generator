import { currentWorkspaceAccount, workspaceInventoryOwner } from "@/lib/workspace-account";

/** Application identity and the preauthorized inventory integration are separate. */
export async function currentUserWithAccess() {
  const account = await currentWorkspaceAccount();
  if (!account) return null;
  const user = await workspaceInventoryOwner();
  return user ? { user, shared: false, account } : null;
}
export async function currentUser() {
  return (await currentUserWithAccess())?.user ?? null;
}
export async function currentAdmin() {
  const account = await currentWorkspaceAccount();
  if (account?.role !== "admin") return null;
  const user=await workspaceInventoryOwner();
  return user ? {...user,email:account.email} : null;
}
