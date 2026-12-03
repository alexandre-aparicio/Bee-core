export type BeePluginDependency = {
  pluginId: string;
  versionRange: string;
  optional?: boolean;
};

export type BeePluginPermission = {
  key: string;
  module: string;
  resource: string;
  action: string;
  label: string;
  defaultGrants: { owner: boolean; admin: boolean; manager: boolean; member: boolean };
};

export type BeePluginMigration = {
  id: string;
  checksum: string;
  phase: "install" | "upgrade" | "uninstall";
};

export interface BeeBusinessPluginManifest {
  id: string;
  name: string;
  version: string;
  publisher: string;
  description: string;
  category: string;
  /** Explicitly declares that this package contributes capabilities to Connected Devices. */
  deviceConnector?: boolean;
  /** Default tenant activation behavior when a subscription grants this package. */
  activationPolicy?: "automatic" | "manual";
  compatibility: {
    minRuntimeVersion: string;
    maxRuntimeVersion?: string;
  };
  dependencies: BeePluginDependency[];
  /** Explicit host configuration services requested by this package. */
  requiredServices?: string[];
  /** Optional host configuration values; passed only when configured. */
  optionalServices?: string[];
  /** Dependencies that must be installed for each tenant; separate from host runtime dependencies. */
  tenantDependencies?: string[];
  permissions: BeePluginPermission[];
  backend: { entrypoint: string };
  frontend: {
    routes: Array<{ path: string; component: string }>;
    /** Legacy HTML entrypoint. Retained only for existing iframe-based packages during migration. */
    entrypoint?: string;
    /** Native Angular Federation manifest served from the signed package. */
    remoteEntry?: string;
    /** Native Federation remote registry name. */
    remoteName?: string;
    /** Exposed federation module (for example ./Component). */
    exposedModule?: string;
    /** Explicit allowlist of files that the package asset endpoint may serve. */
    assets?: string[];
    /** API path prefixes that the host may proxy for this isolated frontend. */
    apiPrefixes?: string[];
  };
  collections: string[];
  migrations: BeePluginMigration[];
  settingsSchema: Record<string, unknown>;
  package: {
    sha256: string;
    signature: string;
    storageKey: string;
  };
}

/** Core-host services are runtime dependencies, not tenant-installable packages. */
export const CORE_RUNTIME_PLUGIN_IDS = new Set([
  "auth", "organizations", "teams", "files", "marketplace",
  "platform-admin", "notifications", "mail", "localization", "hello",
  "bee-identity", "bee-relationships", "bee-organizations", "bee-access", "bee-accounts", "bee-personal-area"
]);

export const PLUGIN_HOST_SERVICE_KEYS: ReadonlySet<string> = new Set(["mongoDbName","defaultTenantId","authAdminEmail","authAdminPassword","authMfaEncryptionKey","publicBaseDomain","fileStoragePath","billingWebhookSecret","pluginPackagePath","pluginPublisherPublicKey","sessionIdSecret"]);
const semver = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const pluginId = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/;
const permissionKey = /^[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9_-]*)+$/;
const collectionName = /^[a-z][a-z0-9_]*$/;
const sha256 = /^[a-f0-9]{64}$/i;
function versionTuple(value: string): [number, number, number] {
  const match = /^(\d+)\.(\d+)\.(\d+)/.exec(value);
  if (!match) throw new Error("Invalid semantic version");
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}
function compareVersionTuple(a: [number,number,number], b: [number,number,number]): number {
  for (let i=0;i<3;i++) if (a[i] !== b[i]) return a[i]! - b[i]!;
  return 0;
}
/** Supports exact, *, ^, ~, comparison operators and || alternatives. */
export function satisfiesPluginVersion(version: string, range: string): boolean {
  const current = versionTuple(version);
  return range.split("||").some(alternative => {
    const token = alternative.trim();
    if (token === "*") return true;
    const match = /^(\^|~|>=|<=|>|<)?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/.exec(token);
    if (!match) return false;
    const operator = match[1] ?? "=";
    const requested = versionTuple(match[2]!);
    const comparison = compareVersionTuple(current, requested);
    if (operator === "=") return comparison === 0;
    if (operator === ">") return comparison > 0;
    if (operator === ">=") return comparison >= 0;
    if (operator === "<") return comparison < 0;
    if (operator === "<=") return comparison <= 0;
    if (operator === "~") return comparison >= 0 && current[0] === requested[0] && current[1] === requested[1];
    if (operator === "^") {
      if (comparison < 0) return false;
      if (requested[0] > 0) return current[0] === requested[0];
      if (requested[1] > 0) return current[0] === 0 && current[1] === requested[1];
      return current[0] === 0 && current[1] === 0 && current[2] === requested[2];
    }
    return false;
  });
}


function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Validate a package manifest before it enters the central plugin registry. */
export function validatePluginManifest(value: unknown): asserts value is BeeBusinessPluginManifest {
  if (!record(value)) throw new Error("Plugin manifest must be an object");
  const item = value as Record<string, any>;
  if (typeof item.id !== "string" || !pluginId.test(item.id)) throw new Error("Invalid plugin id");
  if (typeof item.name !== "string" || !item.name.trim()) throw new Error("Plugin name is required");
  if (typeof item.version !== "string" || !semver.test(item.version)) throw new Error("Plugin version must be semantic versioning");
  if (typeof item.publisher !== "string" || !item.publisher.trim()) throw new Error("Plugin publisher is required");
  if (typeof item.description !== "string" || !item.description.trim()) throw new Error("Plugin description is required");
  if (typeof item.category !== "string" || !item.category.trim()) throw new Error("Plugin category is required");
  if (item.activationPolicy !== undefined && !["automatic", "manual"].includes(item.activationPolicy)) throw new Error("Invalid plugin activation policy");
  if (item.deviceConnector !== undefined && typeof item.deviceConnector !== "boolean") throw new Error("Invalid device connector marker");
  if (!record(item.compatibility) || typeof item.compatibility.minRuntimeVersion !== "string" || !semver.test(item.compatibility.minRuntimeVersion)) throw new Error("Invalid runtime compatibility");
  if (item.compatibility.maxRuntimeVersion !== undefined && (typeof item.compatibility.maxRuntimeVersion !== "string" || !semver.test(item.compatibility.maxRuntimeVersion))) throw new Error("Invalid maximum runtime version");
  const versionRange = /^(?:\*|(?:\^|~|>=|<=|>|<)?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)(?:\s+\|\|\s+(?:\^|~|>=|<=|>|<)?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)*$/;
  if (!Array.isArray(item.dependencies) || item.dependencies.some((dependency: any) => !record(dependency) || typeof dependency.pluginId !== "string" || !pluginId.test(dependency.pluginId) || typeof dependency.versionRange !== "string" || !versionRange.test(dependency.versionRange.trim()))) throw new Error("Invalid plugin dependencies");
  if (item.requiredServices !== undefined && (!Array.isArray(item.requiredServices) || item.requiredServices.some((service: unknown) => typeof service !== "string" || !PLUGIN_HOST_SERVICE_KEYS.has(service)) || new Set(item.requiredServices).size !== item.requiredServices.length)) throw new Error("Invalid plugin required services");
  if (item.optionalServices !== undefined && (!Array.isArray(item.optionalServices) || item.optionalServices.some((service: unknown) => typeof service !== "string" || !PLUGIN_HOST_SERVICE_KEYS.has(service)) || new Set(item.optionalServices).size !== item.optionalServices.length || (item.requiredServices??[]).some((service:string)=>item.optionalServices.includes(service)))) throw new Error("Invalid plugin optional services");
  if (item.tenantDependencies !== undefined && (!Array.isArray(item.tenantDependencies) || item.tenantDependencies.some((id: unknown) => typeof id !== "string" || !pluginId.test(id)) || new Set(item.tenantDependencies).size !== item.tenantDependencies.length)) throw new Error("Invalid tenant plugin dependencies");
  if (new Set(item.dependencies.map((dependency: any) => dependency.pluginId)).size !== item.dependencies.length) throw new Error("Plugin dependencies must be unique");
  const roles = ["owner","admin","manager","member"];
  const validPermission = (permission: unknown): boolean => {
    if (!record(permission)) return false;
    const grants = permission.defaultGrants;
    if (!record(grants)) return false;
    return typeof permission.key === "string" && permissionKey.test(permission.key) &&
      permission.module === item.id && permission.key.startsWith(item.id + ".") &&
      typeof permission.resource === "string" && /^[a-z][a-z0-9_-]*$/.test(permission.resource) &&
      typeof permission.action === "string" && /^[a-z][a-z0-9_-]*$/.test(permission.action) &&
      typeof permission.label === "string" && Boolean(permission.label.trim()) &&
      roles.every(role => typeof grants[role] === "boolean") &&
      Object.keys(grants).every(role => roles.includes(role));
  };
  if (!Array.isArray(item.permissions) || item.permissions.some((permission: unknown) => !validPermission(permission))) throw new Error("Invalid plugin permissions");
  if (new Set(item.permissions.map((permission: any) => permission.key)).size !== item.permissions.length) throw new Error("Plugin permissions must be unique");
  if (!record(item.backend) || typeof item.backend.entrypoint !== "string" || !item.backend.entrypoint.startsWith("dist/") || item.backend.entrypoint.includes("..") || item.backend.entrypoint.includes("\\") || item.backend.entrypoint.startsWith("/")) throw new Error("Backend entrypoint must be a safe path under dist/");
  if (!item.backend.entrypoint.endsWith(".mjs")) throw new Error("Backend entrypoint must be an ES module (.mjs)");
  if (!record(item.frontend) || !Array.isArray(item.frontend.routes) || item.frontend.routes.some((route: any) => !record(route) || typeof route.path !== "string" || !route.path.startsWith("/") || route.path.startsWith("//") || route.path.includes("..") || route.path.includes("?") || route.path.includes("#") || typeof route.component !== "string" || !pluginId.test(route.component))) throw new Error("Invalid frontend route registrations");
  const safeFrontendPath = (path: unknown): path is string => typeof path === "string" && path.startsWith("frontend/") && !path.includes("..") && !path.includes("\\") && !path.includes("\0") && !path.startsWith("/");
  if (item.frontend.entrypoint !== undefined && !safeFrontendPath(item.frontend.entrypoint)) throw new Error("Invalid frontend entrypoint");
  if (item.frontend.remoteEntry !== undefined && !safeFrontendPath(item.frontend.remoteEntry)) throw new Error("Invalid frontend remote entry");
  if (item.frontend.remoteName !== undefined && (typeof item.frontend.remoteName !== "string" || !/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(item.frontend.remoteName))) throw new Error("Invalid frontend remote name");
  if (item.frontend.exposedModule !== undefined && (typeof item.frontend.exposedModule !== "string" || !/^\.\/[A-Za-z0-9_./-]+$/.test(item.frontend.exposedModule))) throw new Error("Invalid frontend exposed module");
  if (item.frontend.remoteEntry && (!item.frontend.remoteName || !item.frontend.exposedModule)) throw new Error("Native Federation requires remoteName and exposedModule");
  if (!item.frontend.remoteEntry && (item.frontend.remoteName !== undefined || item.frontend.exposedModule !== undefined)) throw new Error("Remote identity fields require a Native Federation remote entry");
  if (typeof item.frontend.exposedModule === "string" && item.frontend.exposedModule.includes("..")) throw new Error("Invalid frontend exposed module");
  if (item.frontend.assets !== undefined && (!Array.isArray(item.frontend.assets) || item.frontend.assets.some((path: unknown) => !safeFrontendPath(path)) || new Set(item.frontend.assets).size !== item.frontend.assets.length)) throw new Error("Invalid frontend asset allowlist");
  if (item.frontend.entrypoint && !item.frontend.assets?.includes(item.frontend.entrypoint)) throw new Error("Frontend entrypoint must be present in the asset allowlist");
  if (item.frontend.remoteEntry && !item.frontend.assets?.includes(item.frontend.remoteEntry)) throw new Error("Frontend remote entry must be present in the asset allowlist");
  if (item.frontend.remoteEntry && item.frontend.entrypoint) throw new Error("A frontend package cannot declare both an iframe entrypoint and a native remote entry");
  if (item.frontend.apiPrefixes !== undefined && (!Array.isArray(item.frontend.apiPrefixes) || item.frontend.apiPrefixes.some((path: unknown) => typeof path !== "string" || !path.startsWith("/") || path.startsWith("//") || path.includes("..") || path.includes("\\") || path.includes("?") || path.includes("#")) || new Set(item.frontend.apiPrefixes).size !== item.frontend.apiPrefixes.length)) throw new Error("Invalid frontend API prefix allowlist");
  if (new Set(item.frontend.routes.map((route: any) => route.path)).size !== item.frontend.routes.length) throw new Error("Frontend route paths must be unique");
  if (!Array.isArray(item.collections) || item.collections.some((name: unknown) => typeof name !== "string" || !collectionName.test(name))) throw new Error("Invalid tenant collection names");
  if (new Set(item.collections).size !== item.collections.length) throw new Error("Plugin collection names must be unique");
  if (!Array.isArray(item.migrations) || item.migrations.some((migration: any) => !record(migration) || typeof migration.id !== "string" || !migration.id.trim() || typeof migration.checksum !== "string" || !sha256.test(migration.checksum) || typeof migration.phase !== "string" || !["install", "upgrade", "uninstall"].includes(migration.phase))) throw new Error("Invalid plugin migrations");
  if (new Set(item.migrations.map((migration: any) => migration.id)).size !== item.migrations.length) throw new Error("Plugin migration IDs must be unique");
  if (!record(item.settingsSchema)) throw new Error("Plugin settings schema must be an object");
  if (!record(item.package) || typeof item.package.sha256 !== "string" || !sha256.test(item.package.sha256) || typeof item.package.signature !== "string" || !item.package.signature.trim() || typeof item.package.storageKey !== "string" || !item.package.storageKey.trim() || item.package.storageKey.startsWith("/") || item.package.storageKey.includes("..")) throw new Error("Invalid package digest, signature or storage key");
}
