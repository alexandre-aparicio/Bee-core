import { test } from "node:test";
import assert from "node:assert/strict";
import { MongoClient } from "mongodb";
import { hasTenantPermission, resolveTenantContext, resolveTenantUserAccessContext, type TenantClaims } from "../src/core/tenant-context.js";
import { hasTenantPermissionForScope } from "../src/core/access-policy.js";
import { maskResourceId, maskTenantId } from "../src/core/session-id.js";

const uri = process.env.MONGODB_TEST_URI;

test("tenant context requires a valid session, active membership and company", { skip: !uri }, async () => {
  const dbName = "bee_tenant_context_" + Date.now();
  const client = new MongoClient(uri!);
  await client.connect();
  const db = client.db(dbName);
  const sessionExpiry=new Date(Date.now()+60_000);
  const secret="test-secret-that-is-long-enough-for-session-references";
  const sessionContext={sessionId:"session-one",expiresAt:sessionExpiry};
  const claims: TenantClaims = {
    sub: maskResourceId("user-one","user",sessionContext,secret),
    email: "forged@example.test",
    tenantRef: maskTenantId("company-one",sessionContext,secret),
    sid: "session-one",
    client: "dashboard",
    aud: "bee-core"
  };
  try {
    await db.collection("users").insertOne({
      id: "user-one",
      email: "real@example.test",
      enabled: true,
      allowedClients: ["dashboard"]
    });
    await db.collection("tenants").insertOne({ id: "company-one", name: "Company One", status: "active" });
    await db.collection("memberships").insertOne({
      id: "membership-one",
      userId: "user-one",
      tenantId: "company-one",
      role: "manager",
      status: "active"
    });
    await db.collection("refresh_sessions").insertOne({
      id: "session-one",
      userId: "user-one",
      tenantId: "company-one",
      client: "dashboard",
      tokenHash: "hashed-refresh-token",
      expiresAt: sessionExpiry,
      revokedAt: null
    });

    await db.collection("platform_plugin_packages").insertOne({ pluginId: "documents", status: "installed", source: "zip", globallyEnabled: true });
    await db.collection("tenant_plugin_installations").insertOne({ tenantId: "company-one", pluginId: "documents", status: "installed", enabled: true });
    await db.collection("tenant_plugin_entitlements").insertOne({ tenantId: "company-one", pluginId: "documents", status: "granted" });
    await db.collection("plugin_catalog").insertOne({
      id: "documents", status: "published", permissions: [
        { key: "documents.read", module: "documents", resource: "documents", action: "read", label: "View documents", defaultGrants: { owner: true, admin: true, manager: true, member: true } },
        { key: "documents.write", module: "documents", resource: "documents", action: "write", label: "Manage documents", defaultGrants: { owner: true, admin: true, manager: true, member: false } }
      ]
    });

    const context = await resolveTenantContext(db, claims, {}, secret);
    assert.ok(context);
    assert.equal(context.userId, "user-one");
    assert.equal(context.email, "real@example.test");
    assert.equal(context.tenantId, "company-one");
    assert.equal(context.role, "manager");
    assert.ok(hasTenantPermission(context, "files.read"));
    assert.ok(hasTenantPermission(context, "documents.read"));
    assert.ok(hasTenantPermission(context, "documents.write"));
    assert.equal(hasTenantPermission(context, "members.manage"), false);

    await db.collection("company_roles").insertOne({
      id: "role-reader",
      tenantId: "company-one",
      name: "Reader",
      permissions: ["documents.read", "files.read"],
      createdBy: "user-one",
      updatedBy: "user-one",
      createdAt: new Date(),
      updatedAt: new Date()
    });
    await db.collection("memberships").updateOne({ id: "membership-one" }, { $set: { role: "custom", customRoleId: "role-reader" } });
    const customContext = await resolveTenantContext(db, claims, {}, secret);
    assert.ok(customContext);
    assert.equal(customContext.role, "custom");
    assert.equal(customContext.customRoleId, "role-reader");
    assert.ok(hasTenantPermission(customContext, "documents.read"));
    assert.equal(hasTenantPermission(customContext, "files.write"), false);
    await db.collection("company_roles").insertOne({
      id: "role-no-member-management",
      tenantId: "company-one",
      name: "User Restricted",
      description: "Deny member invitations while retaining the base role.",
      mode: "restriction",
      permissions: ["members.invite", "files.write"],
      createdBy: "user-one",
      updatedBy: "user-one",
      createdAt: new Date(),
      updatedAt: new Date()
    });
    await db.collection("memberships").updateOne({ id: "membership-one" }, {
      $set: { role: "admin", restrictionRoleIds: ["role-no-member-management"] },
      $unset: { customRoleId: "" }
    });
    const restrictedContext = await resolveTenantContext(db, claims, {}, secret);
    assert.ok(restrictedContext);
    assert.ok(hasTenantPermission(restrictedContext, "members.read"));
    assert.ok(hasTenantPermission(restrictedContext, "plugins.install"));
    assert.equal(hasTenantPermission(restrictedContext, "members.invite"), false);
    assert.equal(hasTenantPermission(restrictedContext, "files.write"), false);

    await db.collection("memberships").updateOne({ id: "membership-one" }, {
      $set: { role: "manager" },
      $unset: { customRoleId: "", restrictionRoleIds: "" }
    });

    const deviceOwnerContext = await resolveTenantUserAccessContext(db, "company-one", "user-one");
    assert.ok(deviceOwnerContext, "a linked device owner with active membership resolves without a dashboard JWT");
    assert.equal(deviceOwnerContext.role, "manager");
    assert.ok(hasTenantPermissionForScope(deviceOwnerContext, "documents.read", { type: "tenant" }));
    assert.ok(hasTenantPermissionForScope(deviceOwnerContext, "documents.write", { type: "tenant" }));

    await db.collection("access_scope_policies").insertOne({
      id: "deny-documents-for-manager",
      tenantId: "company-one",
      principalType: "membership_role",
      principalId: "manager",
      permissionKey: "documents.read",
      effect: "deny",
      scopeType: "tenant",
      status: "active",
      createdBy: "owner-one",
      updatedBy: "owner-one",
      createdAt: new Date(),
      updatedAt: new Date()
    });
    const restrictedDeviceOwner = await resolveTenantUserAccessContext(db, "company-one", "user-one");
    assert.ok(restrictedDeviceOwner);
    assert.equal(hasTenantPermissionForScope(restrictedDeviceOwner, "documents.read", { type: "tenant" }), false,
      "device authorization must apply Bee Access deny policies, not just role defaults");
    await db.collection("access_scope_policies").deleteOne({ id: "deny-documents-for-manager" });

    assert.equal(await resolveTenantContext(db, { ...claims, tenantRef: maskTenantId("company-two",sessionContext,secret) }, {}, secret), null);
    assert.equal(await resolveTenantContext(db, { ...claims, sid: "unknown-session" }, {}, secret), null);
    assert.equal(await resolveTenantContext(db, { ...claims, client: "public" }, {}, secret), null);

    await db.collection("memberships").updateOne({ id: "membership-one" }, { $set: { status: "suspended" } });
    assert.equal(await resolveTenantContext(db, claims, {}, secret), null);
    assert.equal(await resolveTenantUserAccessContext(db, "company-one", "user-one"), null, "device owner authorization must also fail when membership is suspended");
    await db.collection("memberships").updateOne({ id: "membership-one" }, { $set: { status: "active" } });

    await db.collection("users").updateOne({id:"user-one"},{$set:{platformRole:"superadmin"}});
    assert.equal(await resolveTenantContext(db,claims,{},secret),null,"a superadmin without active MFA must not use tenant/business routes");
    await db.collection("users").updateOne({id:"user-one"},{$set:{mfaSecretEnc:"encrypted-mfa-secret"}});
    assert.equal(await resolveTenantContext(db,claims,{},secret),null,"an enrolled superadmin must still verify MFA in the current session");
    await db.collection("refresh_sessions").updateOne({id:"session-one"},{$set:{mfaVerifiedAt:new Date(Date.now()+60_000)}});
    assert.equal(await resolveTenantContext(db,claims,{},secret),null,"a future MFA timestamp must not authorize a session");
    await db.collection("refresh_sessions").updateOne({id:"session-one"},{$set:{mfaVerifiedAt:new Date(Date.now()-16*60_000)}});
    assert.equal(await resolveTenantContext(db,claims,{},secret),null,"stale MFA verification must not authorize a session");
    await db.collection("refresh_sessions").updateOne({id:"session-one"},{$set:{mfaVerifiedAt:new Date()}});
    assert.ok(await resolveTenantContext(db,claims,{},secret),"a superadmin with recent session MFA may use tenant routes");
    await db.collection("users").updateOne({id:"user-one"},{$unset:{platformRole:"",mfaSecretEnc:""}});

    await db.collection("tenants").updateOne({ id: "company-one" }, { $set: { status: "suspended" } });
    assert.equal(await resolveTenantContext(db, claims, {}, secret), null);
    const allowSuspended = await resolveTenantContext(db, claims, { allowSuspendedCompany: true }, secret);
    assert.ok(allowSuspended);
  } finally {
    await client.db(dbName).dropDatabase();
    await client.close();
  }
});

test("tenant context rejects malformed claims", async () => {
  const fakeDb = {} as never;
  assert.equal(await resolveTenantContext(fakeDb, {}), null);
});
