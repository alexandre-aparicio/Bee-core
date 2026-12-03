import { test } from "node:test";
import assert from "node:assert/strict";
import { MongoClient } from "mongodb";
import { BUILT_IN_PLANS, RETIRED_PACKAGE_POLICIES, TRUSTED_PLUGIN_PACKAGES } from "../src/plugins/plugin-manifest-registry.js";
import { getTenantSubscription } from "../src/core/plugin-entitlements.js";
import {
  ensurePlatformPluginRegistry,
  listPlatformPluginPackages,
  migrateLegacyPlatformPackageInstalls,
  retireBundledPlatformPackage,
  seedBundledPlatformPackages,
  setPlatformPackageAvailable,
  setPlatformPackageInstalled
} from "../src/core/platform-plugin-registry.js";

const mongoUri = process.env.MONGODB_TEST_URI;

test("clean tenant provisioning installs all six Bee foundation modules and is idempotent", { skip: !mongoUri }, async () => {
  const client = new MongoClient(mongoUri!);
  await client.connect();
  const db = client.db("bee_six_system_modules_" + Date.now());
  const tenantId = "tenant-system-modules";
  const expected = [
    "bee-identity",
    "bee-relationships",
    "bee-organizations",
    "bee-accounts",
    "bee-access",
    "bee-personal-area"
  ];
  try {
    await ensurePlatformPluginRegistry(db);
    await seedBundledPlatformPackages(db, TRUSTED_PLUGIN_PACKAGES);

    for (const pluginId of expected) {
      const globalPackage = await db.collection("platform_plugin_packages").findOne({ pluginId });
      assert.equal(globalPackage?.status, "installed", pluginId + " must be installed in the Core package registry");
      assert.equal(globalPackage?.source, "bundled", pluginId + " must ship with Core");
      assert.equal(globalPackage?.runtimeState, "loaded", pluginId + " must be runtime-ready");
      assert.equal(globalPackage?.version, "0.1.0");
    }

    await getTenantSubscription(db, tenantId);
    await getTenantSubscription(db, tenantId);

    for (const pluginId of expected) {
      const installation = await db.collection("tenant_plugin_installations").findOne({ tenantId, pluginId });
      assert.ok(installation, pluginId + " must be provisioned for a new Tenant");
      assert.equal(installation?.version, "0.1.0");
      assert.equal(installation?.status, "installed");
      assert.equal(installation?.enabled, true);
      assert.equal(
        await db.collection("tenant_plugin_installations").countDocuments({ tenantId, pluginId }),
        1,
        pluginId + " provisioning must be idempotent"
      );
    }
  } finally {
    await db.dropDatabase();
    await client.close();
  }
});

test("existing tenant backfill preserves subscription and repairs all six system module installations", { skip: !mongoUri }, async () => {
  const client = new MongoClient(mongoUri!);
  await client.connect();
  const db = client.db("bee_existing_tenant_system_modules_" + Date.now());
  const tenantId = "tenant-existing-system-modules";
  const originalInstalledAt = new Date("2025-01-15T10:00:00.000Z");
  try {
    await ensurePlatformPluginRegistry(db);
    await seedBundledPlatformPackages(db, TRUSTED_PLUGIN_PACKAGES);
    await db.collection("tenant_subscriptions").insertOne({
      id: "existing-subscription",
      tenantId,
      planId: "enterprise",
      status: "active",
      startedAt: originalInstalledAt,
      currentPeriodEnd: null,
      updatedAt: originalInstalledAt
    });
    // Simulate an older tenant: one outdated/disabled system module and no other system rows.
    await db.collection("tenant_plugin_installations").insertOne({
      id: "old-identity-installation",
      tenantId,
      pluginId: "bee-identity",
      version: "0.0.1",
      status: "installed",
      enabled: false,
      installedAt: originalInstalledAt,
      updatedAt: originalInstalledAt
    });

    const subscription = await getTenantSubscription(db, tenantId);
    assert.equal(subscription.id, "existing-subscription");
    assert.equal(subscription.planId, "enterprise");
    assert.equal(subscription.status, "active");

    const expected = [
      "bee-identity",
      "bee-relationships",
      "bee-organizations",
      "bee-accounts",
      "bee-access",
      "bee-personal-area"
    ];
    for (const pluginId of expected) {
      const installation = await db.collection("tenant_plugin_installations").findOne({ tenantId, pluginId });
      assert.ok(installation, pluginId + " must be backfilled for an existing Tenant");
      assert.equal(installation?.version, "0.1.0");
      assert.equal(installation?.status, "installed");
      assert.equal(installation?.enabled, true);
      assert.equal(
        await db.collection("tenant_plugin_installations").countDocuments({ tenantId, pluginId }),
        1,
        pluginId + " backfill must not create duplicates"
      );
    }
    const repairedIdentity = await db.collection("tenant_plugin_installations").findOne({ tenantId, pluginId: "bee-identity" });
    assert.equal(repairedIdentity?.id, "old-identity-installation");
    assert.equal(repairedIdentity?.installedAt?.toISOString(), originalInstalledAt.toISOString());

    // A second startup/backfill must leave the six installations stable.
    await getTenantSubscription(db, tenantId);
    assert.equal(await db.collection("tenant_plugin_installations").countDocuments({ tenantId, pluginId: { $in: expected } }), 6);
    const subscriptionCount = await db.collection("tenant_subscriptions").countDocuments({ tenantId });
    assert.equal(subscriptionCount, 1, "backfill must not replace or duplicate the existing subscription");
  } finally {
    await db.dropDatabase();
    await client.close();
  }
});

test("system module provisioning is isolated per tenant", { skip: !mongoUri }, async () => {
  const client = new MongoClient(mongoUri!);
  await client.connect();
  const db = client.db("bee_system_module_tenant_isolation_" + Date.now());
  const tenantA = "tenant-isolation-a";
  const tenantB = "tenant-isolation-b";
  const expected = [
    "bee-identity",
    "bee-relationships",
    "bee-organizations",
    "bee-accounts",
    "bee-access",
    "bee-personal-area"
  ];
  try {
    await ensurePlatformPluginRegistry(db);
    await seedBundledPlatformPackages(db, TRUSTED_PLUGIN_PACKAGES);
    await getTenantSubscription(db, tenantA);
    await getTenantSubscription(db, tenantB);

    for (const pluginId of expected) {
      const rows = await db.collection("tenant_plugin_installations")
        .find({ pluginId, tenantId: { $in: [tenantA, tenantB] } })
        .toArray();
      assert.deepEqual(rows.map(row => row.tenantId).sort(), [tenantA, tenantB].sort(),
        pluginId + " must have an independent installation for each tenant");
      assert.equal(await db.collection("tenant_plugin_installations").countDocuments({ tenantId: tenantA, pluginId }), 1);
      assert.equal(await db.collection("tenant_plugin_installations").countDocuments({ tenantId: tenantB, pluginId }), 1);
    }

    await db.collection("tenant_plugin_installations").updateOne(
      { tenantId: tenantA, pluginId: "bee-access" },
      { $set: { enabled: false } }
    );
    assert.equal((await db.collection("tenant_plugin_installations").findOne({ tenantId: tenantA, pluginId: "bee-access" }))?.enabled, false);
    assert.equal((await db.collection("tenant_plugin_installations").findOne({ tenantId: tenantB, pluginId: "bee-access" }))?.enabled, true,
      "changing one tenant's installation must not alter another tenant's installation");
  } finally {
    await db.dropDatabase();
    await client.close();
  }
});

test("platform package registry separates global package state from tenant installations", { skip: !mongoUri }, async () => {
  const client = new MongoClient(mongoUri!);
  await client.connect();
  const db = client.db("bee_platform_packages_" + Date.now());
  try {
    await ensurePlatformPluginRegistry(db);
    await seedBundledPlatformPackages(db, [{
      id: "documents",
      name: "Documents",
      version: "1.0.0",
      description: "Document library",
      category: "platform",
      dependencies: ["files"]
    }]);
    await db.collection("tenant_plugin_installations").insertOne({
      tenantId: "super-org",
      pluginId: "documents",
      version: "1.0.0",
      status: "installed"
    });

    assert.equal(await migrateLegacyPlatformPackageInstalls(db, "super-org"), 1);
    assert.equal(await migrateLegacyPlatformPackageInstalls(db, "super-org"), 0, "legacy migration is idempotent");
    const [pkg] = await listPlatformPluginPackages(db);
    assert.equal(pkg?.pluginId, "documents");
    assert.equal(pkg?.status, "installed");
    assert.equal(pkg?.source, "bundled");

    await setPlatformPackageAvailable(db, "documents");
    const available = await db.collection("platform_plugin_packages").findOne({ pluginId: "documents" });
    assert.equal(available?.status, "available");

    await setPlatformPackageInstalled(db, "documents", "1.1.0", "super-admin");
    const installed = await db.collection("platform_plugin_packages").findOne({ pluginId: "documents" });
    assert.equal(installed?.status, "installed");
    assert.equal(installed?.version, "1.1.0");
    assert.equal(installed?.installedBy, "super-admin");
  } finally {
    await db.dropDatabase();
    await client.close();
  }
});

test("bundled synchronization never overwrites a ZIP package record", { skip: !mongoUri }, async () => {
  const client = new MongoClient(mongoUri!);
  await client.connect();
  const db = client.db("bee_platform_package_zip_" + Date.now());
  try {
    await ensurePlatformPluginRegistry(db);
    await db.collection("platform_plugin_packages").insertOne({
      pluginId: "external.crm",
      name: "External CRM",
      version: "2.0.0",
      description: "Uploaded CRM",
      category: "crm",
      dependencies: [],
      status: "installed",
      source: "zip",
      installedAt: new Date(),
      installedBy: "super-admin",
      createdAt: new Date(),
      updatedAt: new Date()
    });
    await seedBundledPlatformPackages(db, [{
      id: "external.crm",
      name: "Bundled fallback",
      version: "0.1.0",
      description: "Should not replace uploaded metadata",
      category: "platform",
      dependencies: []
    }]);
    await setPlatformPackageAvailable(db, "external.crm");
    await setPlatformPackageInstalled(db, "external.crm", "0.1.0", "worker");

    const pkg = await db.collection("platform_plugin_packages").findOne({ pluginId: "external.crm" });
    assert.equal(pkg?.name, "External CRM");
    assert.equal(pkg?.version, "2.0.0");
    assert.equal(pkg?.status, "installed");
    assert.equal(pkg?.source, "zip");
  } finally {
    await db.dropDatabase();
    await client.close();
  }
});


test("retired bundled packages stay hidden and are not re-migrated while tenant history is preserved", { skip: !mongoUri }, async () => {
  const client = new MongoClient(mongoUri!);
  await client.connect();
  const db = client.db("bee_retired_bundled_package_" + Date.now());
  try {
    await ensurePlatformPluginRegistry(db);
    await db.collection("tenant_plugin_installations").insertOne({
      tenantId: "super-org",
      pluginId: "time-tracking",
      version: "0.2.0",
      status: "installed"
    });
    await db.collection("plugin_catalog").insertOne({
      id: "time-tracking",
      name: "Control Horario",
      version: "0.2.0",
      status: "published",
      codeAvailable: true
    });

    assert.equal(await migrateLegacyPlatformPackageInstalls(db, "super-org"), 1);
    await retireBundledPlatformPackage(db, "time-tracking");

    const legacyPackage = await db.collection("platform_plugin_packages").findOne({ pluginId: "time-tracking" });
    assert.equal(legacyPackage?.status, "deprecated");
    assert.equal(legacyPackage?.source, "bundled");
    assert.equal(await migrateLegacyPlatformPackageInstalls(db, "super-org"), 0, "retired legacy records must not be revived on restart");
    assert.equal((await listPlatformPluginPackages(db)).some(item => item.pluginId === "time-tracking"), false);
    const catalogEntry = await db.collection("plugin_catalog").findOne({ id: "time-tracking" });
    assert.equal(catalogEntry?.status, "deprecated");
    assert.equal(catalogEntry?.codeAvailable, false);
    assert.equal(await db.collection("tenant_plugin_installations").countDocuments({ tenantId: "super-org", pluginId: "time-tracking" }), 1, "tenant history must not be deleted");
  } finally {
    await db.dropDatabase();
    await client.close();
  }
});

test("retiring a bundled package never hides a package already replaced by a signed ZIP", { skip: !mongoUri }, async () => {
  const client = new MongoClient(mongoUri!);
  await client.connect();
  const db = client.db("bee_retire_zip_package_" + Date.now());
  try {
    await ensurePlatformPluginRegistry(db);
    await db.collection("platform_plugin_packages").insertOne({
      pluginId: "time-tracking",
      name: "Control Horario",
      version: "0.2.0",
      description: "Signed package",
      category: "productivity",
      dependencies: ["auth", "organizations"],
      status: "installed",
      source: "zip",
      runtimeState: "loaded",
      installedAt: new Date(),
      installedBy: "super-admin",
      createdAt: new Date(),
      updatedAt: new Date()
    });
    await db.collection("plugin_catalog").insertOne({
      id: "time-tracking",
      name: "Control Horario",
      status: "published",
      codeAvailable: true
    });

    await retireBundledPlatformPackage(db, "time-tracking");
    const packageRecord = await db.collection("platform_plugin_packages").findOne({ pluginId: "time-tracking" });
    assert.equal(packageRecord?.source, "zip");
    assert.equal(packageRecord?.status, "installed");
    assert.equal(packageRecord?.runtimeState, "loaded");
    const catalogEntry = await db.collection("plugin_catalog").findOne({ id: "time-tracking" });
    assert.equal(catalogEntry?.status, "published");
    assert.equal(catalogEntry?.codeAvailable, true);
  } finally {
    await db.dropDatabase();
    await client.close();
  }
});


test("permanent retirement hides a replaced package while preserving tenant data and installation history", { skip: !mongoUri }, async () => {
  const client = new MongoClient(mongoUri!);
  await client.connect();
  const db = client.db("bee_retired_workspace_module_" + Date.now());
  try {
    await ensurePlatformPluginRegistry(db);
    await db.collection("platform_plugin_packages").insertOne({
      pluginId: "notes",
      name: "Team Notes",
      version: "0.1.0",
      description: "Previously uploaded package",
      category: "productivity",
      dependencies: [],
      status: "installed",
      source: "zip",
      runtimeState: "loaded",
      installedAt: new Date(),
      installedBy: "super-admin",
      createdAt: new Date(),
      updatedAt: new Date()
    });
    await db.collection("plugin_catalog").insertOne({
      id: "notes",
      name: "Team Notes",
      status: "published",
      codeAvailable: true
    });
    await db.collection("tenant_plugin_installations").insertOne({
      tenantId: "tenant-legacy",
      pluginId: "notes",
      version: "0.1.0",
      status: "installed"
    });
    await db.collection("tenant_notes").insertOne({
      tenantId: "tenant-legacy",
      id: "legacy-row",
      title: "Keep this data",
      content: "Retirement must not delete tenant content"
    });

    await retireBundledPlatformPackage(db, "notes", true);

    const packageRecord = await db.collection("platform_plugin_packages").findOne({ pluginId: "notes" });
    assert.equal(packageRecord?.status, "deprecated");
    assert.equal(packageRecord?.source, "zip");
    assert.equal(packageRecord?.runtimeState, "loaded");
    const catalogEntry = await db.collection("plugin_catalog").findOne({ id: "notes" });
    assert.equal(catalogEntry?.status, "deprecated");
    assert.equal(catalogEntry?.codeAvailable, false);
    assert.equal(await db.collection("tenant_plugin_installations").countDocuments({ tenantId: "tenant-legacy", pluginId: "notes" }), 1);
    assert.deepEqual(await db.collection("tenant_notes").findOne({ tenantId: "tenant-legacy", id: "legacy-row" }), {
      _id: (await db.collection("tenant_notes").findOne({ tenantId: "tenant-legacy", id: "legacy-row" }))!._id,
      tenantId: "tenant-legacy",
      id: "legacy-row",
      title: "Keep this data",
      content: "Retirement must not delete tenant content"
    });
    assert.equal(await migrateLegacyPlatformPackageInstalls(db, "tenant-legacy"), 0, "retired records must not be migrated back into the platform catalogue");
    assert.equal((await listPlatformPluginPackages(db)).some(item => item.pluginId === "notes"), false);
  } finally {
    await db.dropDatabase();
    await client.close();
  }
});


test("Connected Devices retires only the bundled fallback and preserves ZIP, tenant installs and device data", { skip: !mongoUri }, async () => {
  const client = new MongoClient(mongoUri!);
  await client.connect();
  const db = client.db("bee_connected_devices_zip_only_" + Date.now());
  const now = new Date();
  try {
    await ensurePlatformPluginRegistry(db);
    await db.collection("tenant_plugin_installations").insertOne({
      tenantId: "super-org",
      pluginId: "connected-devices",
      version: "0.1.0",
      status: "installed"
    });
    await db.collection("plugin_catalog").insertOne({
      id: "connected-devices",
      name: "Connected Devices",
      version: "0.1.0",
      status: "published",
      codeAvailable: true
    });
    await db.collection("connected_devices").insertOne({
      id: "legacy-device",
      tenantId: "tenant-legacy",
      name: "Keep scanner",
      status: "active",
      credentialHash: "a".repeat(64)
    });
    await db.collection("connected_device_pairing_challenges").insertOne({
      id: "legacy-challenge",
      tenantId: "tenant-legacy",
      status: "issued",
      tokenHash: "b".repeat(64),
      expiresAt: new Date(now.getTime() + 60_000)
    });

    assert.equal(await migrateLegacyPlatformPackageInstalls(db, "super-org"), 1);
    await retireBundledPlatformPackage(db, "connected-devices", false);

    const bundled = await db.collection("platform_plugin_packages").findOne({ pluginId: "connected-devices" });
    assert.equal(bundled?.source, "bundled");
    assert.equal(bundled?.status, "deprecated");
    assert.equal(await migrateLegacyPlatformPackageInstalls(db, "super-org"), 0, "retired fallback must not be recreated at startup");
    assert.equal((await listPlatformPluginPackages(db)).some(item => item.pluginId === "connected-devices"), false);
    const catalog = await db.collection("plugin_catalog").findOne({ id: "connected-devices" });
    assert.equal(catalog?.status, "deprecated");
    assert.equal(catalog?.codeAvailable, false);

    assert.equal(await db.collection("tenant_plugin_installations").countDocuments({ tenantId: "super-org", pluginId: "connected-devices" }), 1);
    assert.ok(await db.collection("connected_devices").findOne({ tenantId: "tenant-legacy", id: "legacy-device" }));
    assert.ok(await db.collection("connected_device_pairing_challenges").findOne({ tenantId: "tenant-legacy", id: "legacy-challenge" }));

    await db.collection("platform_plugin_packages").updateOne(
      { pluginId: "connected-devices" },
      { $set: { source: "zip", status: "installed", runtimeState: "loaded", version: "0.1.0", updatedAt: new Date() } }
    );
    await db.collection("plugin_catalog").updateOne(
      { id: "connected-devices" },
      { $set: { status: "published", codeAvailable: true, updatedAt: new Date() } }
    );
    await retireBundledPlatformPackage(db, "connected-devices", false);
    const signedZip = await db.collection("platform_plugin_packages").findOne({ pluginId: "connected-devices" });
    assert.equal(signedZip?.source, "zip");
    assert.equal(signedZip?.status, "installed");
    assert.equal(signedZip?.runtimeState, "loaded");
    const publishedCatalog = await db.collection("plugin_catalog").findOne({ id: "connected-devices" });
    assert.equal(publishedCatalog?.status, "published");
    assert.equal(publishedCatalog?.codeAvailable, true);
  } finally {
    await db.dropDatabase();
    await client.close();
  }
});


test("Connected Devices is not a trusted bundle or built-in plan entitlement", () => {
  assert.equal(TRUSTED_PLUGIN_PACKAGES.some(plugin => plugin.id === "connected-devices"), false);
  assert.equal(BUILT_IN_PLANS.some(plan => plan.visiblePluginIds.includes("connected-devices") || plan.includedPluginIds.includes("connected-devices")), false);
  assert.equal(RETIRED_PACKAGE_POLICIES.some(policy => policy.id === "connected-devices"), false, "legacy feature packages are retired by generic ownership discovery, not a Connected Devices Core exception");
});


// End-to-end integration of the six foundation modules through their real Fastify routes.
test("six Bee foundation modules integrate identity, account, relationship, organization, access and personal area flows", { skip: !mongoUri }, async () => {
  const { default: Fastify } = await import("fastify");
  const { default: fastifyJwt } = await import("@fastify/jwt");
  const { beeIdentityPlugin } = await import("../src/plugins/bee-identity/bee-identity.plugin.js");
  const { beeRelationshipsPlugin } = await import("../src/plugins/bee-relationships/bee-relationships.plugin.js");
  const { beeOrganizationsPlugin } = await import("../src/plugins/bee-organizations/bee-organizations.plugin.js");
  const { beeAccountsPlugin } = await import("../src/plugins/bee-accounts/bee-accounts.plugin.js");
  const { beeAccessPlugin } = await import("../src/plugins/bee-access/bee-access.plugin.js");
  const { beePersonalAreaPlugin } = await import("../src/plugins/bee-personal-area/bee-personal-area.plugin.js");
  const { maskTenantId, maskUserId } = await import("../src/core/session-id.js");
  const client = new MongoClient(mongoUri!);
  await client.connect();
  const db = client.db("bee_six_modules_http_integration_" + Date.now());
  const app = Fastify();
  const secret = "integration-session-secret-that-is-at-least-32-chars";
  const tenantId = "tenant-six-module-flow";
  const userId = "user-six-module-flow";
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  const dashboardSessionId = "session-dashboard-six-modules";
  const publicSessionId = "session-public-six-modules";
  const expected = ["bee-identity", "bee-relationships", "bee-organizations", "bee-accounts", "bee-access", "bee-personal-area"];
  try {
    await app.register(fastifyJwt, { secret: "integration-jwt-secret-that-is-at-least-32-chars" });
    await ensurePlatformPluginRegistry(db);
    await seedBundledPlatformPackages(db, TRUSTED_PLUGIN_PACKAGES);
    await db.collection("tenants").insertOne({ id: tenantId, kind: "super", status: "active" });
    await db.collection("users").insertOne({ id: userId, email: "integration@example.test", enabled: true, allowedClients: ["dashboard", "public"] });
    await db.collection("memberships").insertOne({ userId, tenantId, role: "owner", status: "active" });
    await db.collection("tenant_plugin_installations").insertMany(expected.map(pluginId => ({ tenantId, pluginId, version: "0.1.0", status: "installed", enabled: true })));
    await db.collection("plugin_catalog").insertMany(TRUSTED_PLUGIN_PACKAGES.filter(item => expected.includes(item.id)).map(item => ({
      id: item.id, name: item.name, version: item.version, status: "published", system: true, permissions: item.permissions ?? []
    })));
    await db.collection("refresh_sessions").insertMany([
      { id: dashboardSessionId, userId, tenantId, client: "dashboard", expiresAt, revokedAt: null },
      { id: publicSessionId, userId, tenantId, client: "public", expiresAt, revokedAt: null }
    ]);
    const ctx = {
      appName: "Bee-Core integration", version: "0.3.1", events: {} as any,
      logger: { info() {}, warn() {}, error() {} }, server: app, mongoClient: client,
      config: { mongoDbName: db.databaseName, sessionIdSecret: secret }
    } as any;
    for (const plugin of [beeIdentityPlugin, beeRelationshipsPlugin, beeOrganizationsPlugin, beeAccountsPlugin, beeAccessPlugin, beePersonalAreaPlugin]) {
      await plugin.initialize?.(ctx);
    }
    await app.ready();
    const authHeader = async (sessionId: string, clientType: "dashboard" | "public") => {
      const session = { sessionId, expiresAt };
      const token = app.jwt.sign({
        aud: "bee-core", client: clientType, sid: sessionId,
        sub: maskUserId(userId, session, secret), tenantRef: maskTenantId(tenantId, session, secret)
      });
      return { authorization: "Bearer " + token };
    };
    const dashboard = await authHeader(dashboardSessionId, "dashboard");
    const publicClient = await authHeader(publicSessionId, "public");

    const accountResponse = await app.inject({ method: "GET", url: "/accounts/me", headers: dashboard });
    assert.equal(accountResponse.statusCode, 200, accountResponse.body);
    const accountIdentityId = accountResponse.json().identity.id as string;

    // Enforce the client boundary: public sessions must not enter dashboard APIs,
    // and dashboard sessions must not impersonate the public Personal Area client.
    for (const [url, label] of [
      ["/accounts/me", "Bee Accounts"],
      ["/identity/parties", "Bee Identity"],
      ["/access/permissions", "Bee Access"]
    ] as const) {
      const denied = await app.inject({ method: "GET", url, headers: publicClient });
      assert.equal(denied.statusCode, 403, label + " must reject public-client sessions");
    }
    const dashboardPersonalArea = await app.inject({
      method: "GET", url: "/personal-area/me", headers: dashboard
    });
    assert.equal(dashboardPersonalArea.statusCode, 403, "Bee Personal Area must reject dashboard sessions");

    const businessResponse = await app.inject({
      method: "POST", url: "/identity/parties", headers: dashboard,
      payload: { type: "business", displayName: "Integration Business", business: { legalName: "Integration Business SL", taxCountry: "ES", taxId: "B12345678" } }
    });
    assert.equal(businessResponse.statusCode, 201, businessResponse.body);
    const businessPartyId = businessResponse.json().party.id as string;

    const relationshipResponse = await app.inject({
      method: "POST", url: "/relationships", headers: dashboard,
      payload: { fromPartyId: accountIdentityId, toPartyId: businessPartyId, type: "employment", title: "Integration tester" }
    });
    assert.equal(relationshipResponse.statusCode, 201, relationshipResponse.body);

    const organizationResponse = await app.inject({
      method: "POST", url: "/business-organizations", headers: dashboard,
      payload: { businessPartyId }
    });
    assert.equal(organizationResponse.statusCode, 201, organizationResponse.body);
    const organizationId = organizationResponse.json().organization.id as string;
    const unitResponse = await app.inject({
      method: "POST", url: "/business-organizations/" + organizationId + "/units", headers: dashboard,
      payload: { name: "Integration Team", kind: "team", code: "INT" }
    });
    assert.equal(unitResponse.statusCode, 201, unitResponse.body);

    const personalResponse = await app.inject({ method: "GET", url: "/personal-area/me", headers: publicClient });
    assert.equal(personalResponse.statusCode, 200, personalResponse.body);
    assert.equal(personalResponse.json().person.id, accountIdentityId);
    const personalRelationships = await app.inject({ method: "GET", url: "/personal-area/relationships", headers: publicClient });
    assert.equal(personalRelationships.statusCode, 200, personalRelationships.body);
    assert.equal(personalRelationships.json().relationships.length, 1);
    assert.equal(personalRelationships.json().relationships[0].business.id, businessPartyId);

    const organizationList = await app.inject({ method: "GET", url: "/business-organizations", headers: dashboard });
    assert.equal(organizationList.statusCode, 200, organizationList.body);
    assert.equal(organizationList.json().organizations.length, 1);
    assert.equal(organizationList.json().organizations[0].businessPartyId, businessPartyId);
    const accessPermissions = await app.inject({ method: "GET", url: "/access/permissions", headers: dashboard });
    assert.equal(accessPermissions.statusCode, 200, accessPermissions.body);
    const permissionCatalog = accessPermissions.json().catalog as Array<{ key: string }>;
    for (const permissionKey of ["bee-identity.read", "bee-relationships.read", "bee-organizations.read", "bee-accounts.read", "bee-access.read", "bee-personal-area.read"]) {
      assert.ok(permissionCatalog.some(item => item.key === permissionKey), permissionKey + " must be exposed by Bee Access");
    }
    const registeredPermissions = await db.collection("plugin_catalog").find({ id: { $in: expected } }).toArray();
    assert.equal(registeredPermissions.length, 6, "Bee Access must resolve all six registered system modules");
  } finally {
    await app.close();
    await db.dropDatabase();
    await client.close();
  }
});
