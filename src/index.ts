import Fastify from "fastify";
import websocket from "@fastify/websocket";
import jwt from "@fastify/jwt";
import { MongoClient } from "mongodb";
import { pathToFileURL } from "node:url";
import { readFile } from "node:fs/promises";
import { extname, isAbsolute, relative, resolve, sep } from "node:path";
import { BeeEventBus } from "./core/event-bus.js";
import { BeePluginManager } from "./core/plugin-manager.js";
import { BeeDynamicPluginRuntime } from "./core/dynamic-plugin-runtime.js";
import { validateEnvironment } from "./core/environment.js";
import type { BeeContext, BeeLogger, BeePlugin, BeePluginRuntimeControl } from "./core/types.js";
import { BeePluginServices } from "./core/plugin-services.js";
import { verifyStoredPluginDirectory } from "./core/plugin-zip-installer.js";
import { replaceRuntimePlugin, unregisterRuntimePlugin } from "./core/runtime-plugin-registry.js";
import { getTenantConnectorPermissionsFromCatalog, getTenantPluginCatalog, hasPluginEntitlement, isPluginInstalled, isPluginEnabled, isPlatformPluginEnabled, syncAutomaticPluginProvisioning, syncPluginPackageVersionUpdates } from "./core/plugin-entitlements.js";
import { resolveTenantContext, resolveTenantUserAccessContext, type TenantClaims } from "./core/tenant-context.js";
import { hasTenantPermissionForScope as evaluateTenantPermissionForScope } from "./core/access-policy.js";
import { CORE_RUNTIME_PLUGIN_IDS, satisfiesPluginVersion } from "./core/plugin-package.js";
import { helloPlugin } from "./plugins/hello.plugin.js";
import { authPlugin } from "./plugins/auth/auth.plugin.js";
import { organizationsPlugin } from "./plugins/organizations/organizations.plugin.js";
import { teamsPlugin } from "./plugins/teams/teams.plugin.js";
import { filesPlugin } from "./plugins/files/files.plugin.js";
import { marketplacePlugin } from "./plugins/marketplace/marketplace.plugin.js";
import { notificationsPlugin } from "./plugins/notifications/notifications.plugin.js";
import { mailPlugin } from "./plugins/mail/mail.plugin.js";
import { platformAdminPlugin } from "./plugins/platform-admin/platform-admin.plugin.js";
import { localizationPlugin } from "./plugins/localization/localization.plugin.js";
import { beeIdentityPlugin } from "./plugins/bee-identity/bee-identity.plugin.js";
import { beeRelationshipsPlugin } from "./plugins/bee-relationships/bee-relationships.plugin.js";
import { beeOrganizationsPlugin } from "./plugins/bee-organizations/bee-organizations.plugin.js";
import { beeAccessPlugin } from "./plugins/bee-access/bee-access.plugin.js";

import { beeAccountsPlugin } from "./plugins/bee-accounts/bee-accounts.plugin.js";
import { beePersonalAreaPlugin } from "./plugins/bee-personal-area/bee-personal-area.plugin.js";

const logger: BeeLogger = {
  info: (message, context) => console.log("[INFO]", message, context ?? ""),
  warn: (message, context) => console.warn("[WARN]", message, context ?? ""),
  error: (message, context) => console.error("[ERROR]", message, context ?? "")
};
const environment = validateEnvironment(process.env);
const trustProxyRaw = String(process.env.TRUST_PROXY ?? "").trim();
const trustProxy = trustProxyRaw.toLowerCase() === "true"
  ? true
  : trustProxyRaw.toLowerCase() === "false" || !trustProxyRaw
    ? false
    : trustProxyRaw.split(",").map(value => value.trim()).filter(Boolean);
const events = new BeeEventBus(undefined, new Set(["bee.started", "auth.login", "notification.request", "membership.status.changed"]));
const plugins = new BeePluginManager();
const app = Fastify({ logger: false, trustProxy });

// Capacitor serves the bundled app from https://localhost on Android.
// Keep the allowlist explicit; deployments can add trusted web origins through
// BEE_CORS_ORIGINS (comma-separated exact origins, without paths).
const corsAllowedOrigins = new Set(
  String(process.env.BEE_CORS_ORIGINS ?? "https://localhost,capacitor://localhost")
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean)
);
const corsAllowedMethods = new Set(["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]);
const corsAllowedHeaders = new Set([
  "authorization",
  "content-type",
  "x-device-pairing-secret"
]);

app.addHook("onSend", async (request, reply, payload) => {
  const origin = request.headers.origin;
  if (origin && corsAllowedOrigins.has(origin)) {
    reply.header("Access-Control-Allow-Origin", origin);
    reply.header("Vary", "Origin");
    reply.header("Access-Control-Allow-Methods", [...corsAllowedMethods].join(", "));
    reply.header("Access-Control-Allow-Headers", [...corsAllowedHeaders].join(", "));
    reply.header("Access-Control-Max-Age", "600");
  }
  return payload;
});

app.options("/*", async (request, reply) => {
  const origin = request.headers.origin;
  const requestedMethod = String(request.headers["access-control-request-method"] ?? "").toUpperCase();
  const requestedHeaders = String(request.headers["access-control-request-headers"] ?? "")
    .split(",")
    .map(header => header.trim().toLowerCase())
    .filter(Boolean);

  if (!origin || !corsAllowedOrigins.has(origin)) {
    return reply.code(403).send({ error: "Origin is not allowed." });
  }
  if (!corsAllowedMethods.has(requestedMethod)) {
    return reply.code(403).send({ error: "Requested CORS method is not allowed." });
  }
  if (requestedHeaders.some(header => !corsAllowedHeaders.has(header))) {
    return reply.code(403).send({ error: "Requested CORS header is not allowed." });
  }

  return reply.code(204).send();
});
const mongoClient = new MongoClient(environment.mongoUri, {
  maxPoolSize: 20,
  minPoolSize: 1,
  serverSelectionTimeoutMS: 10000
});
app.addHook("onClose", async () => { await mongoClient.close(); });

app.register(jwt, {
  secret: environment.jwtSecret,
  sign: { algorithm: "HS256", expiresIn: "20m", iss: "bee-core", aud: "bee-core" },
  verify: { algorithms: ["HS256"], allowedAud: "bee-core", allowedIss: "bee-core", requiredClaims: ["exp", "aud", "iss"] }
});
app.register(websocket);


let dynamicPluginRuntime: BeeDynamicPluginRuntime | undefined;
const pluginRuntimeControl: BeePluginRuntimeControl = {
  mountStoredPackage: async (pluginId: string) => {
    const db = mongoClient.db(environment.mongoDbName);
    const item = await db.collection("platform_plugin_packages").findOne({ pluginId, source: "zip", status: "installed" });
    if (!item || item.globallyEnabled === false) throw new Error("Enabled signed plugin package was not found");
    logger.info("Plugin runtime lifecycle: loading stored package", { pluginId, version: item.version });
    const plugin = await loadSignedZipPlugin(item);
    if (!dynamicPluginRuntime) throw new Error("Dynamic plugin runtime has not been initialized");
    await dynamicPluginRuntime.mount(plugin);
    replaceRuntimePlugin(plugin);
    const now = new Date();
    await db.collection("platform_plugin_packages").updateOne({ pluginId, version: item.version }, { $set: { runtimeState: "loaded", runtimeError: null, updatedAt: now } });
    await db.collection("platform_plugin_package_versions").updateOne({ pluginId, version: item.version }, { $set: { runtimeState: "loaded", runtimeError: null, runtimeCheckedAt: now } });
    await db.collection("plugin_catalog").updateOne({ id: pluginId }, { $set: { codeAvailable: true, updatedAt: now } });
    await dynamicPluginRuntime.afterRuntimeLoaded(pluginId);
    logger.info("Plugin runtime lifecycle: package mounted and available", { pluginId, version: plugin.manifest.version, apiPrefixes: plugin.manifest.apiPrefixes ?? [] });
    return { version: plugin.manifest.version };
  },
  unmount: async (pluginId: string) => {
    logger.info("Plugin runtime lifecycle: unloading package", { pluginId });
    if (!dynamicPluginRuntime) throw new Error("Dynamic plugin runtime has not been initialized");
    await dynamicPluginRuntime.unmount(pluginId);
    unregisterRuntimePlugin(pluginId);
    const db = mongoClient.db(environment.mongoDbName);
    await db.collection("platform_plugin_packages").updateOne({ pluginId, source: "zip", status: "installed" }, { $set: { runtimeState: "stored_pending_runtime", runtimeError: null, updatedAt: new Date() } });
    logger.info("Plugin runtime lifecycle: package unloaded", { pluginId });
  },
  list: () => dynamicPluginRuntime?.list() ?? []
};

const pluginServices = new BeePluginServices();

const ctx: BeeContext = {
  appName: "Bee-Core",
  version: "0.3.1",
  events,
  logger,
  server: app,
  mongoClient,
  services: pluginServices,
  pluginRuntime: pluginRuntimeControl,
  config: Object.freeze({
    environment: environment.environment,
    jwtSecret: environment.jwtSecret,
    mongoDbName: environment.mongoDbName,
    authAdminEmail: process.env.AUTH_ADMIN_EMAIL ?? "",
    authAdminPassword: process.env.AUTH_ADMIN_PASSWORD ?? "",
    authMfaEncryptionKey: environment.authMfaEncryptionKey,
    fileStoragePath: process.env.BEE_FILES_DIR ?? "/data/bee-files",
    pluginPackagePath: process.env.BEE_PLUGIN_PACKAGES_DIR ?? "/data/bee-plugins",
    pluginPublisherPublicKey: process.env.BEE_PLUGIN_PUBLISHER_PUBLIC_KEY ?? "",
    billingWebhookSecret: process.env.BEE_BILLING_WEBHOOK_SECRET ?? "",
    publicBaseDomain: process.env.PUBLIC_BASE_DOMAIN ?? "beecore.beeprojects.net"
  })
};
dynamicPluginRuntime = new BeeDynamicPluginRuntime(() => ctx, environment.jwtSecret, () => plugins.list());

// Host services stay in Core. Tenant-facing packages load from verified signed ZIPs.
// Documents is intentionally absent from clean installs and becomes loadable only after its signed ZIP is installed.
plugins.register(helloPlugin);
plugins.register(authPlugin);
plugins.register(organizationsPlugin);
plugins.register(teamsPlugin);
plugins.register(filesPlugin);
plugins.register(marketplacePlugin);
plugins.register(platformAdminPlugin);
plugins.register(notificationsPlugin);
plugins.register(mailPlugin);
plugins.register(localizationPlugin);
// System identity modules ship in every Core image; signed ZIPs remain available for independent package distribution.
plugins.register(beeIdentityPlugin);
plugins.register(beeRelationshipsPlugin);
plugins.register(beeOrganizationsPlugin);
plugins.register(beeAccountsPlugin);
plugins.register(beeAccessPlugin);
plugins.register(beePersonalAreaPlugin);

app.get("/health", async () => ({
  status: "ok",
  name: ctx.appName,
  version: ctx.version,
  uptime: process.uptime(),
  database: "connected"
}));
app.get("/plugins", async () => ({ plugins: plugins.list() }));
app.get<{Params:{pluginId:string;version:string;"*":string}}>("/plugin-packages/:pluginId/:version/assets/*",async(request,reply)=>{
  const {pluginId,version}=request.params;
  const assetPath=String(request.params["*"]??"");
  if(!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)||!assetPath.startsWith("frontend/")||assetPath.includes("..")||assetPath.includes("\\")||assetPath.includes("\0")){
    return reply.code(404).send({error:"Plugin asset not found"});
  }
  const db=mongoClient.db(environment.mongoDbName);
  const packageRecord=await db.collection("platform_plugin_packages").findOne({pluginId,version,status:"installed",source:"zip",runtimeState:"loaded"});
  if(!packageRecord||typeof packageRecord.packageDirectory!=="string")return reply.code(404).send({error:"Plugin asset not found"});
  const versionRecord=await db.collection("platform_plugin_package_versions").findOne({pluginId,version});
  const manifest=versionRecord?.manifest as {frontend?:{entrypoint?:string;remoteEntry?:string;assets?:string[]}}|undefined;
  const allowed=new Set([...(manifest?.frontend?.assets??[]),...(manifest?.frontend?.entrypoint?[manifest.frontend.entrypoint]:[]),...(manifest?.frontend?.remoteEntry?[manifest.frontend.remoteEntry]:[])]);
  if(!allowed.has(assetPath))return reply.code(404).send({error:"Plugin asset not found"});
  const packageDirectory=resolve(packageRecord.packageDirectory);
  const assetFile=resolve(packageDirectory,assetPath);
  const relativeAsset=relative(packageDirectory,assetFile);
  if(!relativeAsset||relativeAsset.startsWith(".."+sep)||isAbsolute(relativeAsset))return reply.code(404).send({error:"Plugin asset not found"});
  let data:Buffer;
  try{data=await readFile(assetFile);}catch{return reply.code(404).send({error:"Plugin asset not found"});}
  const contentTypes:Record<string,string>={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".avif":"image/avif",".gif":"image/gif",".ico":"image/x-icon",".wasm":"application/wasm",".woff":"font/woff",".woff2":"font/woff2",".ttf":"font/ttf"};
  reply.header("Content-Type",contentTypes[extname(assetPath).toLowerCase()]??"application/octet-stream");
  reply.header("X-Content-Type-Options","nosniff");
  // Package signatures are verified at installation. Browser assets are public static files;
  // tenant authorization remains on the plugin runtime and API routes.
  reply.header("Cache-Control","public, max-age=300");
  reply.header("Content-Security-Policy","default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'none'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'");
  return reply.send(data);
});
app.get("/", async () => ({
  name: "Bee-Core",
  slogan: "All Is a Plugin",
  version: ctx.version,
  status: "running",
  endpoints: ["/health", "/plugins", "/auth/login", "/auth/refresh", "/auth/me", "/auth/logout"]
}));

app.route({
  method: ["GET", "HEAD", "TRACE", "DELETE", "PATCH", "PUT", "POST", "QUERY"],
  url: "/*",
  handler: async (request, reply) => {
    if (!dynamicPluginRuntime) return reply.code(503).send({ error: "Plugin runtime is starting" });
    return dynamicPluginRuntime.dispatch(request, reply);
  }
});

const preparedZipPlugins = new Map<string, BeePlugin>();

async function loadSignedZipPlugin(item: any): Promise<BeePlugin> {
  const db = mongoClient.db(environment.mongoDbName);
  const registry = db.collection("platform_plugin_packages");
  if (typeof item.pluginId !== "string" || typeof item.version !== "string" || typeof item.packageDirectory !== "string") {
    throw new Error("Platform package registry record is incomplete");
  }
  const storageRoot = resolve(String(ctx.config.pluginPackagePath ?? "/data/bee-plugins"));
  const expectedDirectory = resolve(storageRoot, item.pluginId, item.version);
  if (resolve(item.packageDirectory) !== expectedDirectory) throw new Error("Stored package path does not match its registered identity");
  const manifest = await verifyStoredPluginDirectory({ packageDirectory: expectedDirectory, publisherPublicKey: String(ctx.config.pluginPublisherPublicKey ?? ""), runtimeVersion: ctx.version });
  if (manifest.id !== item.pluginId || manifest.version !== item.version) throw new Error("Stored package manifest does not match its registry record");
  for (const dependency of manifest.dependencies.filter(entry => !entry.optional)) {
    if (CORE_RUNTIME_PLUGIN_IDS.has(dependency.pluginId)) {
      const hostDependency = plugins.list().find(plugin => plugin.name.toLowerCase() === dependency.pluginId.toLowerCase());
      if (!hostDependency || hostDependency.status === "failed" || !satisfiesPluginVersion(hostDependency.version, dependency.versionRange)) {
        throw new Error("Required Core runtime dependency is missing or incompatible: " + dependency.pluginId + " " + dependency.versionRange);
      }
    } else {
      const installedDependency = await registry.findOne({ pluginId: dependency.pluginId, status: "installed" });
      if (!installedDependency || !satisfiesPluginVersion(String(installedDependency.version ?? "0.0.0"), dependency.versionRange)) {
        throw new Error("Required runtime dependency is missing or incompatible: " + dependency.pluginId + " " + dependency.versionRange);
      }
    }
  }
  const entrypoint = resolve(expectedDirectory, manifest.backend.entrypoint);
  const relativeEntrypoint = relative(expectedDirectory, entrypoint);
  if (!relativeEntrypoint || relativeEntrypoint.startsWith(".." + sep) || isAbsolute(relativeEntrypoint)) throw new Error("Backend entrypoint escaped the package directory");
  const moduleUrl = pathToFileURL(entrypoint).href + "?bee-package-version=" + encodeURIComponent(manifest.version) + "&runtime-load=" + Date.now();
  const loadedModule = await import(moduleUrl) as { default?: BeePlugin; plugin?: BeePlugin };
  const exported = loadedModule.default ?? loadedModule.plugin;
  if (!exported || !exported.manifest || exported.manifest.name !== manifest.id || exported.manifest.version !== manifest.version) {
    throw new Error("Backend module must export a default BeePlugin whose manifest ID and version match bee-plugin.json");
  }
  const requiredDependencies = manifest.dependencies.filter(dependency => !dependency.optional).map(dependency => dependency.pluginId).sort();
  const runtimeDependencies = [...(exported.manifest.dependencies ?? [])].sort();
  if (JSON.stringify(requiredDependencies) !== JSON.stringify(runtimeDependencies)) throw new Error("Backend runtime dependencies do not match the signed package manifest");
  const expectedMigrations = manifest.migrations.filter(migration => migration.phase !== "uninstall").map(migration => ({ id: migration.id, checksum: migration.checksum, phase: migration.phase })).sort((a,b) => a.id.localeCompare(b.id));
  const runtimeMigrations = [...(exported.tenantMigrations ?? [])].map(migration => ({ id: migration.id, checksum: migration.checksum, phase: migration.phase ?? "install" })).sort((a,b) => a.id.localeCompare(b.id));
  if (JSON.stringify(expectedMigrations) !== JSON.stringify(runtimeMigrations)) throw new Error("Backend tenant migrations do not match the signed package manifest");
  return { ...exported, manifest: { ...exported.manifest, apiPrefixes: [...(manifest.frontend.apiPrefixes ?? [])] } };
}

async function loadSignedZipPlugins(): Promise<Map<string,string>> {
  const failures = new Map<string,string>();
  const db = mongoClient.db(environment.mongoDbName);
  const registry = db.collection("platform_plugin_packages");
  const packages = await registry.find({ source: "zip", status: "installed", pluginId: { $nin: [...CORE_RUNTIME_PLUGIN_IDS] } }).sort({ pluginId: 1 }).toArray();
  for (const item of packages) {
    try {
      const plugin = await loadSignedZipPlugin(item);
      preparedZipPlugins.set(plugin.manifest.name, plugin);
      logger.info("Plugin runtime lifecycle: package verified and queued for mount", { pluginId: plugin.manifest.name, version: plugin.manifest.version, apiPrefixes: plugin.manifest.apiPrefixes ?? [] });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failures.set(String(item.pluginId), message);
      await registry.updateOne({ pluginId: item.pluginId }, { $set: { runtimeState: "failed", runtimeError: message.slice(0, 500), updatedAt: new Date() } });
      logger.error("Plugin runtime lifecycle: package validation/import failed", { pluginId: item.pluginId, version: item.version, error: message });
    }
  }
  return failures;
}

async function persistZipPluginRuntimeState(failures: Map<string,string>): Promise<void> {
  const db = mongoClient.db(environment.mongoDbName);
  const registry = db.collection("platform_plugin_packages");
  const versions = db.collection("platform_plugin_package_versions");
  const packageRows = await registry.find({ source: "zip", status: "installed" }).toArray();
  const mountedIds = new Set((dynamicPluginRuntime?.list() ?? []).map(item => item.pluginId));
  const hostPlugins = new Map(plugins.list().map(plugin => [plugin.name, plugin]));
  for (const item of packageRows) {
    const pluginId = String(item.pluginId);
    const runtimePlugin = hostPlugins.get(pluginId);
    const mounted = mountedIds.has(pluginId);
    const failure = failures.get(pluginId) ?? (mounted ? "" : runtimePlugin?.error ?? "Plugin did not reach started state");
    const runtimeState = mounted && !failure ? "loaded" : "failed";
    await registry.updateOne({ pluginId }, { $set: { runtimeState, runtimeError: failure || null, updatedAt: new Date() } });
    await versions.updateOne({ pluginId, version: item.version }, { $set: { runtimeState, runtimeError: failure || null, runtimeCheckedAt: new Date() } });
    await db.collection("plugin_catalog").updateOne({ id: pluginId }, { $set: { codeAvailable: runtimeState === "loaded", updatedAt: new Date() } });
    if (runtimeState === "loaded") {
      await syncAutomaticPluginProvisioning(db, pluginId);
      await syncPluginPackageVersionUpdates(db, pluginId);
      await dynamicPluginRuntime?.afterRuntimeLoaded(pluginId);
    }
  }
}

async function bootstrap(): Promise<void> {
  await mongoClient.connect();
  const db = mongoClient.db(environment.mongoDbName);
  pluginServices.register("core.plugin-access", {
    isPluginAvailable: async (tenantId: string, pluginId: string) => {
      const [entitled, installed, enabled, globallyEnabled] = await Promise.all([
        hasPluginEntitlement(db, tenantId, pluginId), isPluginInstalled(db, tenantId, pluginId),
        isPluginEnabled(db, tenantId, pluginId), isPlatformPluginEnabled(db, pluginId)
      ]);
      return entitled && installed && enabled && globallyEnabled;
    },
    getTenantPluginPermissions: async (tenantId: string) => {
      const catalog = await getTenantPluginCatalog(db, tenantId);
      return catalog.filter(plugin => (plugin.category !== "platform" || plugin.system) && plugin.entitled && plugin.installed && plugin.enabled)
        .flatMap(plugin => (plugin.permissions ?? []).map(permission => ({
          pluginId: plugin.id, key: permission.key, module: permission.module,
          resource: permission.resource, action: permission.action, label: permission.label
        })))
        .sort((a, b) => a.pluginId.localeCompare(b.pluginId) || a.key.localeCompare(b.key));
    },
    getTenantConnectorPermissions: async (tenantId: string) => {
      const catalog = await getTenantPluginCatalog(db, tenantId);
      return getTenantConnectorPermissionsFromCatalog(catalog);
    },
    isTenantUserActive: async (tenantId: string, userId: string) => {
      const [tenant, membership, user] = await Promise.all([
        db.collection("tenants").findOne({ id: tenantId, $or: [{ status: "active" }, { status: null }] }, { projection: { _id: 1 } }),
        db.collection("memberships").findOne({ tenantId, userId, status: "active" }, { projection: { _id: 1 } }),
        db.collection("users").findOne({ id: userId, enabled: true }, { projection: { _id: 1 } })
      ]);
      return Boolean(tenant && membership && user);
    },
    resolveTenantContext: async (user: unknown, sessionSecret: string) => {
      const tenant = await resolveTenantContext(db, user as TenantClaims, {}, sessionSecret);
      if (!tenant) return null;
      return { tenantId: tenant.tenantId, userId: tenant.userId, client: tenant.client, role: tenant.role, ...(tenant.customRoleId ? { customRoleId: tenant.customRoleId } : {}), permissions: tenant.permissions, accessScopePolicies: tenant.accessScopePolicies };
    },
    hasTenantPermissionForScope: (context: any, permissionKey: string, scope: any) => evaluateTenantPermissionForScope(context, permissionKey, scope),
    resolveTenantUserContext: async (tenantId: string, userId: string) => {
      const context = await resolveTenantUserAccessContext(db, tenantId, userId);
      return context ? { ...context, client: "backend" } : null;
    },
    listActiveTenantUsers: async (tenantId: string) => {
      const memberships = await db.collection("memberships").find({ tenantId, status: "active" }, { projection: { userId: 1, role: 1 } }).toArray();
      const ids = memberships.map((membership: any) => String(membership.userId));
      if (!ids.length) return [];
      const users = await db.collection("users").find({ id: { $in: ids }, enabled: true }, { projection: { id: 1, name: 1, firstName: 1, lastName: 1, email: 1 } }).toArray();
      const byId = new Map(users.map((user: any) => [String(user.id), user]));
      return memberships.flatMap((membership: any) => {
        const user = byId.get(String(membership.userId));
        return user ? [{ id: String(user.id), name: String(user.name ?? [user.firstName, user.lastName].filter(Boolean).join(" ")).trim(), email: String(user.email ?? ""), role: String(membership.role ?? "member") }] : [];
      }).sort((a: any, b: any) => a.name.localeCompare(b.name));
    },
    getTenantUserSummaries: async (tenantId: string, userIds: string[]) => {
      if (!userIds.length) return [];
      const memberships = await db.collection("memberships").find({ tenantId, userId: { $in: userIds }, status: "active" }, { projection: { userId: 1 } }).toArray();
      const activeUserIds = memberships.map((membership: any) => membership.userId);
      const users = await db.collection("users").find({ id: { $in: activeUserIds }, enabled: true }, { projection: { id: 1, name: 1, firstName: 1, lastName: 1, email: 1 } }).toArray();
      return users.map((user: any) => ({
        id: String(user.id),
        name: String(user.name ?? [user.firstName, user.lastName].filter(Boolean).join(" ")).trim(),
        email: String(user.email ?? "")
      }));
    }
  });
  const platformPackages = mongoClient.db(environment.mongoDbName).collection("platform_plugin_packages");
  const zipPluginFailures = await loadSignedZipPlugins();
  await plugins.mountAll(ctx);
  for (const [pluginId, plugin] of preparedZipPlugins) {
    try {
      if (!dynamicPluginRuntime) throw new Error("Dynamic plugin runtime has not been initialized");
      await dynamicPluginRuntime.mount(plugin);
      replaceRuntimePlugin(plugin);
      logger.info("Plugin runtime lifecycle: startup mount completed", { pluginId, version: plugin.manifest.version });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      zipPluginFailures.set(pluginId, message);
      await platformPackages.updateOne({ pluginId, status: "installed" }, { $set: { runtimeState: "failed", runtimeError: message.slice(0, 500), updatedAt: new Date() } });
      logger.error("Plugin runtime lifecycle: startup mount failed", { pluginId, version: plugin.manifest.version, error: message });
    }
  }
  await persistZipPluginRuntimeState(zipPluginFailures);
  const automaticPackages = await db.collection("plugin_catalog").find({ activationPolicy: "automatic", codeAvailable: true, status: "published" }).project<{id:string}>({ id: 1, _id: 0 }).toArray();
  for (const item of automaticPackages) await syncAutomaticPluginProvisioning(db, item.id);
  await events.emit("bee.started", { at: new Date().toISOString() });
  const port = Number(process.env.PORT ?? 3000);
  const host = process.env.HOST ?? "0.0.0.0";
  await app.listen({ port, host });
  logger.info(`Bee-Core listening at http://${host}:${port}`);
}

let shuttingDown = false;
const shutdown = async (signal: string): Promise<void> => {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`Received ${signal}, shutting down`);
  try {
    await dynamicPluginRuntime?.stopAll();
    await plugins.stopAll(ctx);
  } finally {
    await app.close();
  }
};
process.on("SIGTERM", () => { void shutdown("SIGTERM").catch(error => { logger.error("Shutdown failed", error); process.exitCode = 1; }); });
process.on("SIGINT", () => { void shutdown("SIGINT").catch(error => { logger.error("Shutdown failed", error); process.exitCode = 1; }); });

bootstrap().catch(async error => {
  logger.error("Bootstrap failed", error);
  try { await app.close(); } catch (closeError) { logger.error("Cleanup after bootstrap failure failed", closeError); }
  process.exitCode = 1;
});
