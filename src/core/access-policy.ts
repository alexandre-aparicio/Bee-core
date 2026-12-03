export type AccessScopeType = "tenant" | "organization" | "unit";
export type AccessPolicyEffect = "allow" | "deny";
export type AccessPolicyPrincipalType = "membership_role" | "custom_role" | "user";

export type AccessScopePolicy = {
  id: string;
  tenantId: string;
  principalType: AccessPolicyPrincipalType;
  principalId: string;
  permissionKey: string;
  effect: AccessPolicyEffect;
  scopeType: AccessScopeType;
  scopeId?: string;
  organizationId?: string;
  status: "active" | "disabled";
  createdBy: string;
  updatedBy: string;
  createdAt: Date;
  updatedAt: Date;
};

export type AccessScopeRequest = {
  type: AccessScopeType;
  id?: string;
  organizationId?: string;
};

export type AccessPrincipalContext = {
  userId: string;
  role: string;
  customRoleId?: string;
  permissions: readonly string[];
  accessScopePolicies?: readonly AccessScopePolicy[];
};

export function accessPolicyMatchesPrincipal(policy: AccessScopePolicy, context: AccessPrincipalContext): boolean {
  if (policy.principalType === "membership_role") return policy.principalId === context.role;
  if (policy.principalType === "custom_role") return Boolean(context.customRoleId) && policy.principalId === context.customRoleId;
  return policy.principalId === context.userId;
}

export function accessPolicyMatchesScope(policy: AccessScopePolicy, scope: AccessScopeRequest): boolean {
  if (policy.scopeType === "tenant") return true;
  if (policy.scopeType === "organization") {
    return scope.type === "organization"
      ? scope.id === policy.scopeId
      : scope.type === "unit" && scope.organizationId === policy.scopeId;
  }
  return scope.type === "unit" && scope.id === policy.scopeId;
}

/**
 * Scope policies can only narrow an already-granted permission. They never
 * create a permission, and explicit deny policies override every allow policy.
 * With no matching policy the existing tenant-wide permission behavior remains.
 */
export function hasTenantPermissionForScope(
  context: AccessPrincipalContext,
  permissionKey: string,
  scope: AccessScopeRequest
): boolean {
  if (!Array.isArray(context.permissions) || !context.permissions.includes(permissionKey)) return false;
  if (context.role === "owner" || context.role === "super_admin") return true;
  const policies = (context.accessScopePolicies ?? []).filter(policy =>
    policy.status === "active" &&
    policy.permissionKey === permissionKey &&
    accessPolicyMatchesPrincipal(policy, context)
  );
  if (!policies.length) return true;
  if (policies.some(policy => policy.effect === "deny" && accessPolicyMatchesScope(policy, scope))) return false;
  const allows = policies.filter(policy => policy.effect === "allow");
  if (allows.length) return allows.some(policy => accessPolicyMatchesScope(policy, scope));
  return true;
}
