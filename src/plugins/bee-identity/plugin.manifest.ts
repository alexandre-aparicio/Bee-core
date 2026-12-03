/** Signed package metadata owned by Bee Identity. */
export const PLUGIN_MANIFEST = {
  id: "bee-identity",
  name: "Bee Identity",
  version: "0.1.0",
  description: "Tenant-scoped person and business identities, independent from accounts and Tenant workspaces.",
  category: "platform",
  dependencies: ["auth", "organizations"],
  requiredServices: ["mongoDbName", "sessionIdSecret"],
  tenantDependencies: [],
  activationPolicy: "automatic" as const,
  permissions: [
    { key: "bee-identity.read", module: "bee-identity", resource: "parties", action: "read", label: "View people and businesses", defaultGrants: { owner: true, admin: true, manager: true, member: false } },
    { key: "bee-identity.write", module: "bee-identity", resource: "parties", action: "write", label: "Manage people and businesses", defaultGrants: { owner: true, admin: true, manager: false, member: false } }
  ]
};
