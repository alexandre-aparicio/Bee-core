import test from "node:test";
import assert from "node:assert/strict";
import { hasTenantPermissionForScope, type AccessScopePolicy } from "../src/core/access-policy.js";

const policy = (overrides: Partial<AccessScopePolicy> = {}): AccessScopePolicy => ({
  id: "policy-1", tenantId: "tenant-1", principalType: "membership_role", principalId: "manager",
  permissionKey: "bee-organizations.read", effect: "allow", scopeType: "organization", scopeId: "org-1",
  status: "active", createdBy: "owner-1", updatedBy: "owner-1", createdAt: new Date(), updatedAt: new Date(),
  ...overrides
});
const manager = (accessScopePolicies: AccessScopePolicy[] = []) => ({
  userId: "manager-1", role: "manager", permissions: ["bee-organizations.read"], accessScopePolicies
});

test("Bee Access scope checks never grant a permission the principal does not already have", () => {
  assert.equal(hasTenantPermissionForScope({ ...manager(), permissions: [] }, "bee-organizations.read", { type: "organization", id: "org-1" }), false);
});

test("Bee Access preserves tenant-wide behavior when no scope policy exists", () => {
  assert.equal(hasTenantPermissionForScope(manager(), "bee-organizations.read", { type: "organization", id: "org-99" }), true);
});

test("Bee Access allow policies constrain access to matching organizations and their units", () => {
  const context = manager([policy()]);
  assert.equal(hasTenantPermissionForScope(context, "bee-organizations.read", { type: "organization", id: "org-1" }), true);
  assert.equal(hasTenantPermissionForScope(context, "bee-organizations.read", { type: "unit", id: "unit-1", organizationId: "org-1" }), true);
  assert.equal(hasTenantPermissionForScope(context, "bee-organizations.read", { type: "organization", id: "org-2" }), false);
  assert.equal(hasTenantPermissionForScope(context, "bee-organizations.read", { type: "unit", id: "unit-2", organizationId: "org-2" }), false);
});

test("Bee Access unit policies do not grant access to sibling units or parent organization scope", () => {
  const context = manager([policy({ scopeType: "unit", scopeId: "unit-1", organizationId: "org-1" })]);
  assert.equal(hasTenantPermissionForScope(context, "bee-organizations.read", { type: "unit", id: "unit-1", organizationId: "org-1" }), true);
  assert.equal(hasTenantPermissionForScope(context, "bee-organizations.read", { type: "unit", id: "unit-2", organizationId: "org-1" }), false);
  assert.equal(hasTenantPermissionForScope(context, "bee-organizations.read", { type: "organization", id: "org-1" }), false);
});

test("Bee Access deny policies override matching allow policies", () => {
  const context = manager([
    policy({ scopeType: "tenant", scopeId: undefined }),
    policy({ id: "deny-1", effect: "deny", scopeType: "unit", scopeId: "unit-secret", organizationId: "org-1" })
  ]);
  assert.equal(hasTenantPermissionForScope(context, "bee-organizations.read", { type: "unit", id: "unit-public", organizationId: "org-1" }), true);
  assert.equal(hasTenantPermissionForScope(context, "bee-organizations.read", { type: "unit", id: "unit-secret", organizationId: "org-1" }), false);
});

test("Bee Access policies are principal-specific and owners retain protected full scope", () => {
  const policyForManager = policy();
  assert.equal(hasTenantPermissionForScope({ ...manager([policyForManager]), role: "member" }, "bee-organizations.read", { type: "organization", id: "org-2" }), true);
  assert.equal(hasTenantPermissionForScope({ ...manager([policyForManager]), role: "owner" }, "bee-organizations.read", { type: "organization", id: "org-2" }), true);
  assert.equal(hasTenantPermissionForScope({ ...manager([policyForManager]), role: "custom", customRoleId: "custom-1" }, "bee-organizations.read", { type: "organization", id: "org-2" }), true);
  const customPolicy = policy({ principalType: "custom_role", principalId: "custom-1" });
  assert.equal(hasTenantPermissionForScope({ ...manager([customPolicy]), role: "custom", customRoleId: "custom-1" }, "bee-organizations.read", { type: "organization", id: "org-1" }), true);
  assert.equal(hasTenantPermissionForScope({ ...manager([customPolicy]), role: "custom", customRoleId: "custom-2" }, "bee-organizations.read", { type: "organization", id: "org-1" }), true);
});

test("Bee Access disabled policies do not constrain the principal", () => {
  const disabled = policy({ status: "disabled" });
  assert.equal(hasTenantPermissionForScope(manager([disabled]), "bee-organizations.read", { type: "organization", id: "org-2" }), true);
});

test("Bee Access user-specific policies do not constrain other users", () => {
  const userPolicy = policy({ principalType: "user", principalId: "manager-1" });
  assert.equal(hasTenantPermissionForScope(manager([userPolicy]), "bee-organizations.read", { type: "organization", id: "org-2" }), false);
  assert.equal(hasTenantPermissionForScope({ ...manager([userPolicy]), userId: "manager-2" }, "bee-organizations.read", { type: "organization", id: "org-2" }), true);
});

test("Bee Access tenant-wide deny overrides narrower allow policies", () => {
  const context = manager([
    policy({ scopeType: "organization", scopeId: "org-1" }),
    policy({ id: "deny-tenant", effect: "deny", scopeType: "tenant", scopeId: undefined })
  ]);
  assert.equal(hasTenantPermissionForScope(context, "bee-organizations.read", { type: "organization", id: "org-1" }), false);
  assert.equal(hasTenantPermissionForScope(context, "bee-organizations.read", { type: "unit", id: "unit-1", organizationId: "org-1" }), false);
});

test("Bee Access tenant-wide allow covers organizations and units unless a narrower deny applies", () => {
  const context = manager([
    policy({ scopeType: "tenant", scopeId: undefined }),
    policy({ id: "deny-unit", effect: "deny", scopeType: "unit", scopeId: "unit-secret", organizationId: "org-1" })
  ]);
  assert.equal(hasTenantPermissionForScope(context, "bee-organizations.read", { type: "organization", id: "org-2" }), true);
  assert.equal(hasTenantPermissionForScope(context, "bee-organizations.read", { type: "unit", id: "unit-public", organizationId: "org-1" }), true);
  assert.equal(hasTenantPermissionForScope(context, "bee-organizations.read", { type: "unit", id: "unit-secret", organizationId: "org-1" }), false);
});

test("Bee Access policies for another permission never narrow the requested permission", () => {
  const context = manager([policy({ permissionKey: "bee-organizations.write" })]);
  assert.equal(hasTenantPermissionForScope(context, "bee-organizations.read", { type: "organization", id: "org-99" }), true);
  assert.equal(hasTenantPermissionForScope(context, "bee-organizations.write", { type: "organization", id: "org-99" }), false);
});

test("Bee Access protected owners bypass scope restrictions but never bypass missing base permissions", () => {
  const owner = { ...manager([policy({ effect: "deny", scopeType: "tenant", scopeId: undefined })]), role: "owner" };
  assert.equal(hasTenantPermissionForScope(owner, "bee-organizations.read", { type: "organization", id: "org-99" }), true);
  assert.equal(hasTenantPermissionForScope({ ...owner, permissions: [] }, "bee-organizations.read", { type: "organization", id: "org-99" }), false);
});

