import test from "node:test";
import assert from "node:assert/strict";
import { hasTenantPermissionForScope, type AccessScopePolicy, type AccessPrincipalContext } from "../src/core/access-policy.js";

const baseContext: AccessPrincipalContext = {
  userId: "user-1",
  role: "manager",
  permissions: ["documents.read", "time-tracking.manage"]
};
const policy = (overrides: Partial<AccessScopePolicy>): AccessScopePolicy => ({
  id: "policy-1",
  tenantId: "tenant-1",
  principalType: "user",
  principalId: "user-1",
  permissionKey: "documents.read",
  effect: "allow",
  scopeType: "organization",
  scopeId: "org-1",
  status: "active",
  createdBy: "owner",
  updatedBy: "owner",
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides
});

test("Bee Access never grants a permission absent from the effective role permissions", () => {
  assert.equal(hasTenantPermissionForScope(baseContext, "documents.write", { type: "tenant" }), false);
});

test("organization grants include units within that organization only", () => {
  const context = { ...baseContext, accessScopePolicies: [policy({})] };
  assert.equal(hasTenantPermissionForScope(context, "documents.read", { type: "organization", id: "org-1" }), true);
  assert.equal(hasTenantPermissionForScope(context, "documents.read", { type: "unit", id: "unit-1", organizationId: "org-1" }), true);
  assert.equal(hasTenantPermissionForScope(context, "documents.read", { type: "organization", id: "org-2" }), false);
});

test("explicit deny overrides matching allow policies", () => {
  const context = { ...baseContext, accessScopePolicies: [
    policy({ effect: "allow" }),
    policy({ id: "policy-2", effect: "deny", scopeType: "unit", scopeId: "unit-1", organizationId: "org-1" })
  ] };
  assert.equal(hasTenantPermissionForScope(context, "documents.read", { type: "unit", id: "unit-1", organizationId: "org-1" }), false);
  assert.equal(hasTenantPermissionForScope(context, "documents.read", { type: "unit", id: "unit-2", organizationId: "org-1" }), true);
});

test("custom-role policies match only the active custom role", () => {
  const context = { ...baseContext, customRoleId: "role-1", accessScopePolicies: [
    policy({ principalType: "custom_role", principalId: "role-1", effect: "deny", scopeType: "tenant", scopeId: undefined })
  ] };
  assert.equal(hasTenantPermissionForScope(context, "documents.read", { type: "tenant" }), false);
  assert.equal(hasTenantPermissionForScope({ ...context, customRoleId: "role-2" }, "documents.read", { type: "tenant" }), true);
});

test("owner permission remains protected from tenant-authored scope restrictions", () => {
  const context = { ...baseContext, role: "owner", accessScopePolicies: [
    policy({ effect: "deny", scopeType: "tenant", scopeId: undefined })
  ] };
  assert.equal(hasTenantPermissionForScope(context, "documents.read", { type: "tenant" }), true);
});


test("missing effective permissions fail closed without throwing", () => {
  assert.equal(hasTenantPermissionForScope({ userId: "user-1", role: "admin" } as AccessPrincipalContext, "documents.read", { type: "tenant" }), false);
});


test("Teams read and management permissions obey Bee Access allow and deny decisions", () => {
  const context = {
    ...baseContext,
    permissions: ["members.read", "members.manage"],
    accessScopePolicies: [
      policy({ permissionKey: "members.manage", effect: "deny", scopeType: "tenant", scopeId: undefined })
    ]
  };
  assert.equal(hasTenantPermissionForScope(context, "members.read", { type: "tenant" }), true);
  assert.equal(hasTenantPermissionForScope(context, "members.manage", { type: "tenant" }), false);
});
