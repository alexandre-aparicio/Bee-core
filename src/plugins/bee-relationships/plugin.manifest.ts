/** Signed package metadata owned by Bee Relationships. */
export const PLUGIN_MANIFEST = {
  id: "bee-relationships",
  name: "Bee Relationships",
  version: "0.1.0",
  description: "Tenant-scoped, time-aware relationships between people and real-world businesses.",
  category: "platform",
  dependencies: ["auth", "organizations", "bee-identity"],
  requiredServices: ["mongoDbName", "sessionIdSecret"],
  tenantDependencies: ["bee-identity"],
  activationPolicy: "automatic" as const,
  permissions: [
    { key: "bee-relationships.read", module: "bee-relationships", resource: "relationships", action: "read", label: "View business and personal relationships", defaultGrants: { owner: true, admin: true, manager: true, member: false } },
    { key: "bee-relationships.write", module: "bee-relationships", resource: "relationships", action: "write", label: "Manage business and personal relationships", defaultGrants: { owner: true, admin: true, manager: false, member: false } }
  ]
};
