/** Signed package metadata owned by Bee Personal Area. */
export const PLUGIN_MANIFEST = {
  id: "bee-personal-area",
  name: "Bee Personal Area",
  version: "0.1.0",
  description: "Secure self-service personal portal for authenticated people and their own business relationships.",
  category: "platform",
  dependencies: ["auth", "organizations", "bee-identity", "bee-relationships", "bee-accounts"],
  requiredServices: ["mongoDbName", "sessionIdSecret"],
  tenantDependencies: ["bee-identity", "bee-relationships", "bee-accounts"],
  activationPolicy: "automatic" as const,
  permissions: [
    { key: "bee-personal-area.read", module: "bee-personal-area", resource: "personal-area", action: "read", label: "Access own personal area", defaultGrants: { owner: true, admin: true, manager: true, member: true } },
    { key: "bee-personal-area.write", module: "bee-personal-area", resource: "personal-area", action: "write", label: "Update own personal preferences", defaultGrants: { owner: true, admin: true, manager: true, member: true } }
  ]
};
