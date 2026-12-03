import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Script } from "node:vm";
import { buildPluginPackages } from "../scripts/build-plugin-packages.mjs";
import { installSignedPluginZip } from "../src/core/plugin-zip-installer.js";
import { CORE_RUNTIME_PLUGIN_IDS } from "../src/core/plugin-package.js";
import { BUILT_IN_PLANS, TRUSTED_PLUGIN_PACKAGES, resolvePluginDependencyOrder } from "../src/core/plugin-entitlements.js";

const distReady = existsSync(join(process.cwd(), "dist/plugins/documents/documents.plugin.js"));



test("system identity modules ship in Core, cannot be shadowed by ZIPs, and remain permission-aware", async () => {
  const runtime = await readFile(join(process.cwd(), "src/index.ts"), "utf8");
  const registry = await readFile(join(process.cwd(), "src/core/platform-plugin-registry.ts"), "utf8");
  const entitlements = await readFile(join(process.cwd(), "src/core/plugin-entitlements.ts"), "utf8");
  const tenantContext = await readFile(join(process.cwd(), "src/core/tenant-context.ts"), "utf8");
  const organizations = await readFile(join(process.cwd(), "src/plugins/organizations/organizations.plugin.ts"), "utf8");
  const platformAdmin = await readFile(join(process.cwd(), "src/plugins/platform-admin/platform-admin.plugin.ts"), "utf8");
  for (const id of ["bee-identity", "bee-relationships", "bee-organizations", "bee-accounts", "bee-personal-area", "bee-access"]) {
    assert.equal(CORE_RUNTIME_PLUGIN_IDS.has(id), true);
    const exportNames: Record<string, string> = {
      "bee-identity": "beeIdentityPlugin",
      "bee-relationships": "beeRelationshipsPlugin",
      "bee-organizations": "beeOrganizationsPlugin",
      "bee-accounts": "beeAccountsPlugin",
      "bee-access": "beeAccessPlugin",
      "bee-personal-area": "beePersonalAreaPlugin"
    };
    assert.ok(runtime.includes("plugins.register(" + exportNames[id] + ")"), id + " must be registered in the Core runtime");
  }
  assert.match(runtime, /pluginId:\s*\{\s*\$nin:\s*\[\.\.\.CORE_RUNTIME_PLUGIN_IDS\]/, "signed ZIPs must not shadow system modules bundled in Core");
  assert.match(registry, /definition\.system\s*\?\s*\{\s*status:\s*"installed"/, "system packages must be installed in the platform registry at startup");
  assert.match(entitlements, /\.filter\(plugin => plugin\.system\)/, "system packages must be provisioned regardless of tenant plan");
  assert.match(tenantContext, /system:\s*true/, "system packages must remain entitled for authorization even under custom plans");
  assert.match(organizations, /await getTenantSubscription\(db,id\)/, "new tenants must receive system plugin installations before activation");
  assert.match(platformAdmin, /for\(const tenant of activeTenants\)await getTenantSubscription\(db,tenant\.id\)/, "existing tenants must be backfilled at startup");
  assert.match(runtime, /plugin\.category !== "platform" \|\| plugin\.system/, "system package permissions must be available to tenant authorization");
});

test("all six Bee foundation modules are non-purchasable system packages included in every clean plan", () => {
  const expected = ["bee-identity", "bee-relationships", "bee-organizations", "bee-accounts", "bee-personal-area", "bee-access"];
  for (const id of expected) {
    const definition = TRUSTED_PLUGIN_PACKAGES.find(item => item.id === id);
    assert.ok(definition, id + " must be present in the trusted system package registry");
    assert.equal(definition.system, true);
    assert.equal(definition.marketplaceVisible, false);
    assert.equal(definition.purchasable, false);
    assert.deepEqual(definition.includedInPlans.sort(), ["enterprise", "pro", "starter"]);
    assert.equal(definition.activationPolicy, "automatic");
    assert.deepEqual((definition.permissions ?? []).map(permission => permission.key).sort(), [id + ".read", id + ".write"]);
    for (const plan of BUILT_IN_PLANS) assert.ok(plan.includedPluginIds.includes(id), plan.id + " must include " + id);
  }
  assert.deepEqual(resolvePluginDependencyOrder("bee-organizations"), ["bee-identity", "bee-relationships"]);
});

test("RSA publisher keys use SHA-256 and are accepted by the runtime ZIP verifier", { skip: !distReady }, async () => {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 3072 });
  const root = await mkdtemp(join(tmpdir(), "bee-rsa-publisher-packages-"));
  try {
    const built = await buildPluginPackages({
      privateKeyPem: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
      publicKeyPem: publicKey.export({ type: "spki", format: "pem" }).toString(),
      outputDir: join(root, "archives")
    });
    const timeTracking = built.find(item => item.id === "time-tracking");
    assert.ok(timeTracking);
    const installed = await installSignedPluginZip({
      archive: await readFile(timeTracking.path),
      storageRoot: join(root, "installed"),
      publisherPublicKey: publicKey.export({ type: "spki", format: "pem" }).toString(),
      runtimeVersion: "0.3.1"
    });
    assert.equal(installed.manifest.id, "time-tracking");
    assert.equal(installed.manifest.version, "0.2.3");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("five distributable first-party modules build as independently signed ZIP packages; six system modules stay out of ZIPs", { skip: !distReady }, async () => {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const root = await mkdtemp(join(tmpdir(), "bee-first-party-packages-"));
  try {
    const archivesDirectory = join(root, "archives");
    await mkdir(archivesDirectory, { recursive: true });
    await writeFile(join(archivesDirectory, "connected-devices-0.3.0.zip"), "stale package");
    await writeFile(join(archivesDirectory, "connected-devices-0.3.2.zip"), "previous release");
    const privateKeyPem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
    const publicKeyPem = publicKey.export({ type: "spki", format: "pem" }).toString();
    const built = await buildPluginPackages({
      privateKeyPem,
      publicKeyPem,
      outputDir: join(root, "archives")
    });
    const mismatchedPair = generateKeyPairSync("ed25519");
    await assert.rejects(
      () => buildPluginPackages({
        privateKeyPem,
        publicKeyPem: mismatchedPair.publicKey.export({ type: "spki", format: "pem" }).toString(),
        outputDir: join(root, "rejected")
      }),
      /does not match/
    );
    assert.deepEqual(built.map(item => item.id).sort(), ["connected-devices", "documents", "hello-world", "time-tracking", "time-tracking-connected"]);
    for (const systemId of ["bee-identity", "bee-relationships", "bee-organizations", "bee-accounts", "bee-access", "bee-personal-area"]) {
      assert.equal(built.some(item => item.id === systemId), false, systemId + " is bundled in Bee Core and must never be published as a tenant ZIP");
      assert.equal(existsSync(join(archivesDirectory, systemId + "-0.1.0.zip")), false, systemId + " must not leave a stale system-module ZIP in the release directory");
    }
    assert.equal(existsSync(join(archivesDirectory, "connected-devices-0.3.0.zip")), false, "a stale Connected Devices ZIP must be removed after a successful release build");
    assert.equal(existsSync(join(archivesDirectory, "connected-devices-0.3.2.zip")), false, "the previous Connected Devices release must be removed after a successful release build");
    assert.ok(existsSync(join(archivesDirectory, "connected-devices-0.4.1.zip")), "the current Connected Devices release must be the only ZIP left in the output directory");
    for (const item of built) {
      assert.ok(item.bytes > 100);
      const installed = await installSignedPluginZip({
        archive: await readFile(item.path),
        storageRoot: join(root, "installed"),
        publisherPublicKey: publicKeyPem,
        runtimeVersion: "0.3.1"
      });
      assert.equal(installed.manifest.id, item.id);
      assert.ok(installed.extractedFiles >= 4);
      assert.equal(installed.manifest.deviceConnector, item.id === "time-tracking-connected" ? true : undefined,
        "only the explicitly marked Time Tracking Connected package may carry the device connector marker");
      if (item.id === "hello-world") {
        assert.equal(installed.manifest.frontend.entrypoint, "frontend/index.html");
        assert.ok(installed.manifest.frontend.assets?.includes("frontend/main.js"));
        const html = await readFile(join(installed.packageDirectory, "frontend/index.html"), "utf8");
        const script = await readFile(join(installed.packageDirectory, "frontend/main.js"), "utf8");
        assert.match(html, /Hola Mundo/);
        assert.match(script, /bee-plugin:ready/);
      } else if (item.id === "connected-devices") {
        assert.equal(installed.manifest.version, "0.4.1");
        assert.deepEqual(installed.manifest.migrations, [], "the release must not migrate or rewrite existing device credentials");
        assert.deepEqual(installed.manifest.dependencies.map(dependency => dependency.pluginId).sort(), ["auth", "organizations"]);
        assert.deepEqual(installed.manifest.tenantDependencies, []);
        assert.deepEqual(installed.manifest.frontend.routes, [{ path: "/dashboard/connected-devices", component: "connected-devices" }]);
        assert.equal(installed.manifest.frontend.remoteEntry, "frontend/remoteEntry.json");
        assert.equal(installed.manifest.frontend.remoteName, "connectedDevices");
        assert.equal(installed.manifest.frontend.exposedModule, "./Component");
        assert.ok(installed.manifest.frontend.assets.includes("frontend/remoteEntry.json"));
        assert.ok(installed.manifest.frontend.assets.includes("frontend/importmap.json"));
        assert.ok(existsSync(join(installed.packageDirectory, installed.manifest.frontend.remoteEntry)));
        const remoteEntry = JSON.parse(await readFile(join(installed.packageDirectory, installed.manifest.frontend.remoteEntry), "utf8"));
        assert.equal(remoteEntry.name, installed.manifest.frontend.remoteName);
        assert.ok(remoteEntry.exposes.some((entry: { key?: string }) => entry.key === installed.manifest.frontend.exposedModule));
        assert.ok(Array.isArray(remoteEntry.shared) && remoteEntry.shared.length > 0);
        assert.ok(existsSync(join(installed.packageDirectory, installed.manifest.backend.entrypoint)));
        const bundledPairingRoutes = await readFile(join(installed.packageDirectory, "dist/plugins/connected-devices/connected-devices.routes.js"), "utf8");
        assert.match(bundledPairingRoutes, /pairingSecret/);
        assert.match(bundledPairingRoutes, /deviceCredential/, "the signed ZIP keeps the credential response compatible with older Android builds");
        const remoteComponent = await readFile(resolve(process.cwd(), "plugins/connected-devices/frontend/src/connected-devices.component.ts"), "utf8");
        const remoteTemplate = await readFile(resolve(process.cwd(), "plugins/connected-devices/frontend/src/connected-devices.component.html"), "utf8");
        const frontendRegistry = await readFile(resolve(process.cwd(), "apps/web/src/app/plugins/plugin-frontend-registrations.ts"), "utf8");
        assert.doesNotMatch(frontendRegistry, /connected-devices|connectedDevices/i);
        assert.equal(existsSync(resolve(process.cwd(), "apps/web/src/app/connected-devices/connected-devices.component.ts")), false);
        assert.match(remoteComponent, /pairing-challenges/);
        assert.match(remoteComponent, /async approve\(/);
        assert.match(remoteComponent, /assets\/qrcode\.min\.js/);
        assert.match(remoteTemplate, /Device display mode/);
        assert.doesNotMatch(remoteComponent + remoteTemplate, /iframe|postMessage|marketplace/);
        const remoteConfig = await readFile(resolve(process.cwd(), "plugins/connected-devices/frontend/federation.config.js"), "utf8");
        assert.match(remoteConfig, /shareAll\(\{ singleton:\s*true, strictVersion:\s*true/);
        const outlet = await readFile(resolve(process.cwd(), "apps/web/src/app/plugins/plugin-outlet.component.ts"), "utf8");
        assert.match(outlet, /loadRemoteModule/);
        assert.match(outlet, /runtime\.transport === "native-federation"/);
        assert.ok(outlet.includes("if (body !== undefined)"), "generic API proxy must omit Content-Type when DELETE has no body");
        const simulator = await readFile(resolve(process.cwd(), "apps/web/src/assets/device-simulator/device-simulator.js"), "utf8");
        assert.ok(simulator.includes('method:"POST",body:"{}"'));
      } else if (item.id === "time-tracking-connected") {
        assert.equal(installed.manifest.version, "0.1.4");
        assert.equal(installed.manifest.deviceConnector, true);
        assert.deepEqual(installed.manifest.permissions.map(permission => permission.key), [
          "time-tracking-connected.clock-in", "time-tracking-connected.clock-out", "time-tracking-connected.records.read", "time-tracking-connected.corrections.request"
        ]);
      } else if (item.id === "time-tracking") {
        assert.equal(installed.manifest.version, "0.2.3", "the package version bump must exercise the tenant upgrade path");
        assert.deepEqual(installed.manifest.dependencies.map(dependency => dependency.pluginId).sort(), ["auth", "organizations"]);
        assert.deepEqual(installed.manifest.tenantDependencies, []);
        assert.equal(installed.manifest.backend.entrypoint, "dist/backend/index.mjs");
        assert.deepEqual(installed.manifest.frontend.routes, [{ path: "/dashboard/time-tracking", component: "time-tracking" }]);
        assert.equal(installed.manifest.frontend.remoteEntry, "frontend/remoteEntry.json");
        assert.equal(installed.manifest.frontend.remoteName, "timeTracking");
        assert.equal(installed.manifest.frontend.exposedModule, "./Component");
        assert.ok(installed.manifest.frontend.apiPrefixes.includes("/time-tracking"));
        assert.ok(installed.manifest.frontend.assets.includes("frontend/remoteEntry.json"));
        assert.ok(installed.manifest.frontend.assets.some((asset: string) => asset.endsWith(".js")), "the signed ZIP must include the Time Tracking remote JavaScript assets");
        for (const asset of installed.manifest.frontend.assets as string[]) {
          assert.ok(existsSync(join(installed.packageDirectory, asset)), "missing signed Time Tracking frontend asset: " + asset);
        }
        assert.ok(existsSync(join(installed.packageDirectory, installed.manifest.frontend.remoteEntry)));
        const timeTrackingRemoteEntry = JSON.parse(await readFile(join(installed.packageDirectory, installed.manifest.frontend.remoteEntry), "utf8"));
        assert.equal(timeTrackingRemoteEntry.name, installed.manifest.frontend.remoteName);
        assert.ok(timeTrackingRemoteEntry.exposes.some((entry: { key?: string }) => entry.key === installed.manifest.frontend.exposedModule));
        assert.ok(existsSync(join(installed.packageDirectory, installed.manifest.backend.entrypoint)));
      } else if (item.id === "documents") {
        assert.deepEqual(installed.manifest.dependencies.map(dependency => dependency.pluginId).sort(), ["auth", "files", "organizations"]);
        assert.equal(installed.manifest.version, "0.1.5", "clean package builds must publish the current Documents version, never the stale 0.1.0 release");
        assert.deepEqual(installed.manifest.tenantDependencies, [], "Files is a host runtime dependency and must not be installed as a tenant package dependency");
        assert.equal(installed.manifest.activationPolicy, "manual", "Documents must be installed explicitly, not auto-provisioned with Files");
        const documentsPlugin = await readFile(resolve(process.cwd(), "src/plugins/documents/documents.plugin.ts"), "utf8");
        const documentsService = await readFile(resolve(process.cwd(), "src/plugins/documents/documents.service.ts"), "utf8");
        assert.match(documentsPlugin, /dependencies:\["auth","organizations","files"\]/, "Documents may depend on the host Files service");
        assert.match(documentsPlugin, /version:"0\.1\.5"/, "the backend entrypoint must report the same current package version");
        assert.match(documentsPlugin, /activationPolicy:"manual"/, "Documents must be independently installed, not auto-provisioned with Files");
        const documentsManifest = await readFile(resolve(process.cwd(), "src/plugins/documents/plugin.manifest.ts"), "utf8");
        assert.match(documentsManifest, /version:\s*"0\.1\.5"/);
        assert.match(documentsManifest, /dependencies:\s*\["files"\]/, "Files remains an explicit runtime dependency");
        assert.match(documentsManifest, /tenantDependencies:\s*\[\]/, "Files must not be installed as a tenant dependency of Documents");
        assert.match(documentsManifest, /activationPolicy:\s*"manual"/);
        assert.doesNotMatch(documentsManifest, /fileStoragePath/, "Documents must not receive Files filesystem configuration");
        const filesAdapter = await readFile(resolve(process.cwd(), "src/plugins/documents/files-storage.adapter.ts"), "utf8");
        assert.match(filesAdapter, /this\.files\.getMetadata/);
        assert.match(filesAdapter, /this\.files\.list/, "Documents must discover files created by other modules through Files service");
        assert.match(filesAdapter, /this\.files\.read/);
        assert.doesNotMatch(filesAdapter, /tenant_files|readFile|storageKey|storageRoot/, "Documents must not inspect Files collections or physical storage");
        const filesPluginSource = await readFile(resolve(process.cwd(), "src/plugins/files/files.plugin.ts"), "utf8");
        assert.match(filesPluginSource, /ctx\.services\?\.register\("files\.storage",\s*storageService\)/, "Files must publish the storage contract");
        const runtimeSource = await readFile(resolve(process.cwd(), "src/index.ts"), "utf8");
        assert.doesNotMatch(runtimeSource, /import\s*\{\s*documentsPlugin\s*\}/, "Documents backend must not be bundled into the host runtime");
        assert.doesNotMatch(runtimeSource, /plugins\.register\(documentsPlugin\)/, "Documents must only load through its signed package");
        assert.doesNotMatch(runtimeSource, /builtinFallbacks[\s\S]*documents/, "a failed or absent Documents ZIP must not silently activate a bundled 0.1.0 fallback");
        assert.match(documentsService, /await hasPluginEntitlement\(db,tenant\.tenantId,"documents"\).*await isPluginInstalled\(db,tenant\.tenantId,"documents"\).*await isPluginEnabled\(db,tenant\.tenantId,"documents"\)/);
        assert.match(documentsService, /Documents is not entitled, installed or enabled/, "Documents must fail closed when its package access is unavailable");
        assert.equal(installed.manifest.frontend.entrypoint, "frontend/index.html");
        assert.deepEqual(installed.manifest.frontend.apiPrefixes, ["/documents", "/public/documents"], "Documents may call the host Files API without owning or installing Files");
        assert.ok(installed.manifest.frontend.assets?.includes("frontend/main.js"));
        const html = await readFile(join(installed.packageDirectory, "frontend/index.html"), "utf8");
        const script = await readFile(join(installed.packageDirectory, "frontend/main.js"), "utf8");
        assert.match(html, /Documents/);
        assert.match(script, /bee-plugin:api-request/);
        assert.match(script, /__beeBinary/);
        assert.match(script, /saveFolderShares/);
        assert.match(script, /dragstart/);
        assert.doesNotThrow(() => new Script(script), "the standalone Documents frontend must be valid JavaScript");
      } else if (item.id === "bee-identity") {
        assert.equal(installed.manifest.version, "0.1.0");
        assert.deepEqual(installed.manifest.dependencies.map(dependency => dependency.pluginId).sort(), ["auth", "organizations"]);
        assert.deepEqual(installed.manifest.tenantDependencies, []);
        assert.deepEqual(installed.manifest.frontend.apiPrefixes, ["/identity"]);
        assert.deepEqual(installed.manifest.permissions.map(permission => permission.key).sort(), ["bee-identity.read", "bee-identity.write"]);
      } else if (item.id === "bee-relationships") {
        assert.equal(installed.manifest.version, "0.1.0");
        assert.deepEqual(installed.manifest.dependencies.map(dependency => dependency.pluginId).sort(), ["auth", "bee-identity", "organizations"]);
        assert.deepEqual(installed.manifest.tenantDependencies, ["bee-identity"]);
        assert.deepEqual(installed.manifest.frontend.apiPrefixes, ["/relationships"]);
        assert.deepEqual(installed.manifest.permissions.map(permission => permission.key).sort(), ["bee-relationships.read", "bee-relationships.write"]);
      } else if (item.id === "bee-personal-area") {
        assert.equal(installed.manifest.version, "0.1.0");
        assert.deepEqual(installed.manifest.dependencies.map(dependency => dependency.pluginId).sort(), ["auth", "bee-accounts", "bee-identity", "bee-relationships", "organizations"]);
        assert.deepEqual(installed.manifest.tenantDependencies, ["bee-identity", "bee-relationships", "bee-accounts"]);
        assert.deepEqual(installed.manifest.frontend.apiPrefixes, ["/personal-area"]);
        assert.deepEqual(installed.manifest.permissions.map(permission => permission.key).sort(), ["bee-personal-area.read", "bee-personal-area.write"]);
      } else if (item.id === "bee-access") {
        assert.equal(installed.manifest.version, "0.1.0");
        assert.deepEqual(installed.manifest.dependencies.map(dependency => dependency.pluginId).sort(), ["auth", "bee-identity", "bee-organizations", "bee-relationships", "organizations"]);
        assert.deepEqual(installed.manifest.tenantDependencies, ["bee-identity", "bee-relationships", "bee-organizations"]);
        assert.equal(installed.manifest.activationPolicy, "automatic");
        assert.deepEqual(installed.manifest.frontend.apiPrefixes, ["/access"]);
        assert.deepEqual(installed.manifest.permissions.map(permission => permission.key).sort(), ["bee-access.read", "bee-access.write"]);
      } else if (item.id === "bee-accounts") {
        assert.equal(installed.manifest.version, "0.1.0");
        assert.deepEqual(installed.manifest.dependencies.map(dependency => dependency.pluginId).sort(), ["auth", "bee-identity", "organizations"]);
        assert.deepEqual(installed.manifest.tenantDependencies, ["bee-identity"]);
        assert.deepEqual(installed.manifest.frontend.apiPrefixes, ["/accounts"]);
        assert.deepEqual(installed.manifest.permissions.map(permission => permission.key).sort(), ["bee-accounts.read", "bee-accounts.write"]);
      } else if (item.id === "bee-organizations") {
        assert.equal(installed.manifest.version, "0.1.0");
        assert.deepEqual(installed.manifest.dependencies.map(dependency => dependency.pluginId).sort(), ["auth", "bee-identity", "bee-relationships", "organizations"]);
        assert.deepEqual(installed.manifest.tenantDependencies, ["bee-identity", "bee-relationships"]);
        assert.equal(installed.manifest.activationPolicy, "automatic");
        assert.deepEqual(installed.manifest.frontend.apiPrefixes, ["/business-organizations"]);
        assert.deepEqual(installed.manifest.permissions.map(permission => permission.key).sort(), ["bee-organizations.read", "bee-organizations.write"]);
      } else {
        assert.equal(installed.manifest.frontend.routes.length, 0);
      }
      const entrypoint = join(installed.packageDirectory, installed.manifest.backend.entrypoint);
      const loaded = await import(pathToFileURL(entrypoint).href) as { default?: { manifest?: { name?: string; version?: string }; tenantMigrations?: Array<{ id: string; checksum: string; phase?: string }> } };
      assert.equal(loaded.default?.manifest?.name, item.id);
      assert.equal(loaded.default?.manifest?.version, item.version);
      if (item.id === "time-tracking") {
        assert.deepEqual(installed.manifest.migrations, [{
          id: "001_create_time_tracking_indexes",
          checksum: "cab33997679133194d812b3f7ef827097ca45a925dcfcc55083a58bc90321b37",
          phase: "install"
        }], "Control Horario ZIP must declare the tenant migration it ships");
        assert.deepEqual(loaded.default?.tenantMigrations?.map(migration => ({
          id: migration.id, checksum: migration.checksum, phase: migration.phase
        })), installed.manifest.migrations, "runtime migration implementation must match the signed ZIP manifest");
      }
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});



test("Hello Mundo is not registered or advertised as a bundled plugin", async () => {
  const runtimeSource = await readFile(join(process.cwd(), "src/index.ts"), "utf8");
  const entitlementSource = await readFile(join(process.cwd(), "src/core/plugin-entitlements.ts"), "utf8");
  const registrySource = await readFile(join(process.cwd(), "src/core/platform-plugin-registry.ts"), "utf8");
  const platformAdminSource = await readFile(join(process.cwd(), "src/plugins/platform-admin/platform-admin.plugin.ts"), "utf8");
  const manifestRegistrySource = await readFile(join(process.cwd(), "src/plugins/plugin-manifest-registry.ts"), "utf8");

  assert.doesNotMatch(runtimeSource, /import\s*\{\s*helloWorldPlugin\s*\}/);
  assert.doesNotMatch(runtimeSource, /plugins\.register\(helloWorldPlugin\)/);
  assert.match(runtimeSource, /loadSignedZipPlugins\(\)/, "Hello Mundo remains loadable through the signed ZIP runtime");
  assert.doesNotMatch(entitlementSource, /hello-world/, "Hello Mundo must not be seeded as a built-in catalog item or included in built-in plans");
  assert.match(registrySource, /retireBundledPlatformPackage/, "legacy bundled records must be retired");
  assert.match(registrySource, /status:\s*"deprecated"/, "retired package records must be hidden from active listings");
  assert.match(platformAdminSource, /RETIRED_PACKAGE_POLICIES/, "platform startup must consume the central retirement policy");
  assert.match(manifestRegistrySource, /id:\s*"hello-world",\s*retireSignedZip:\s*false/, "Hello Mundo retirement must be declared in the central package registry");
});


test("Control Horario backend is independent from Files and scopes tenant-owned persistence through its repository", async () => {
  const pluginSource = await readFile(join(process.cwd(), "src/plugins/time-tracking/time-tracking.plugin.ts"), "utf8");
  const packageSource = await readFile(join(process.cwd(), "scripts/build-plugin-packages.mjs"), "utf8");
  const entitlementSource = await readFile(join(process.cwd(), "src/core/plugin-entitlements.ts"), "utf8");
  const repositorySource = await readFile(join(process.cwd(), "src/plugins/time-tracking/time-tracking.repository.ts"), "utf8");
  const handlersSource = await readFile(join(process.cwd(), "src/plugins/time-tracking/time-tracking.handlers.ts"), "utf8");
  const platformAdminSource = await readFile(join(process.cwd(), "src/plugins/platform-admin/platform-admin.plugin.ts"), "utf8");

  assert.match(pluginSource, /dependencies:\s*\["auth",\s*"organizations"\]/);
  assert.doesNotMatch(pluginSource, /files|FilesStorageAdapter/i);
  assert.doesNotMatch(entitlementSource, /id: "time-tracking",\s*name: "Control Horario"/, "Control Horario must not remain a trusted bundled marketplace package");
  const manifestRegistrySource = await readFile(join(process.cwd(), "src/plugins/plugin-manifest-registry.ts"), "utf8");
  assert.match(platformAdminSource, /RETIRED_PACKAGE_POLICIES/, "platform startup must consume the central retirement policy");
  assert.match(manifestRegistrySource, /id:\s*"time-tracking",\s*retireSignedZip:\s*false/, "Control Horario bundled retirement must be declared centrally");
  assert.match(packageSource, /id:\s*"time-tracking"[\s\S]*?dependencies:\s*\["auth",\s*"organizations"\]/);
  assert.doesNotMatch(packageSource.match(/\{ id: "time-tracking"[\s\S]*?\},/)?.[0] ?? "", /files|marketplace/i);
  assert.match(repositorySource, /sessionsForTenant/);
  assert.match(repositorySource, /schedulesForTenant/);
  assert.match(repositorySource, /correctionsForTenant/);
  assert.match(repositorySource, /membershipsForTenant/);
  assert.doesNotMatch(handlersSource, /new TenantCollection/);
  const runtimeSource = await readFile(join(process.cwd(), "src/index.ts"), "utf8");
  const timeTrackingFrontendSource = await readFile(join(process.cwd(), "plugins/time-tracking/frontend/src/time-tracking.component.ts"), "utf8");
  const federationSource = await readFile(join(process.cwd(), "plugins/time-tracking/frontend/federation.config.mjs"), "utf8");
  const packageBuilderSource = await readFile(join(process.cwd(), "scripts/build-plugin-packages.mjs"), "utf8");
  const frontendRegistrationsSource = await readFile(join(process.cwd(), "apps/web/src/app/plugins/plugin-frontend-registrations.ts"), "utf8");
  assert.doesNotMatch(runtimeSource, /import\s*\{\s*timeTrackingPlugin\s*\}/, "Control Horario backend must load from its signed ZIP only");
  assert.doesNotMatch(runtimeSource, /plugins\.register\(timeTrackingPlugin\)/, "Control Horario must not retain a bundled backend fallback");
  assert.match(timeTrackingFrontendSource, /export class BeeTimeTrackingComponent/);
  assert.match(federationSource, /withNativeFederation/);
  assert.match(packageBuilderSource, /time-tracking[\s\S]*?frontendDist:/);
  assert.match(packageBuilderSource, /remoteName: "timeTracking"/);
  assert.doesNotMatch(frontendRegistrationsSource, /timeTrackingFrontend|time-tracking/i, "Control Horario must be loaded from its signed ZIP remote, not statically registered in the host");
  const outletSource = await readFile(join(process.cwd(), "apps/web/src/app/plugins/plugin-outlet.component.ts"), "utf8");
  assert.ok(outletSource.indexOf("this.registry.resolve(pluginId)") < outletSource.indexOf("this.loadRemoteRuntime(pluginId)"), "native plugin frontends must render before the remote iframe fallback");
  assert.match(handlersSource, /repository\.sessionsForTenant/);
  assert.match(handlersSource, /repository\.schedulesForTenant/);
  assert.match(handlersSource, /repository\.correctionsForTenant/);
  assert.match(handlersSource, /repository\.membershipsForTenant/);
});
