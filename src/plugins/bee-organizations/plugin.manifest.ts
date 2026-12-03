/** Signed package metadata owned by Bee Organizations. */
export const PLUGIN_MANIFEST = {
  id: "bee-organizations",
  name: "Bee Organizations",
  version: "0.1.0",
  description: "Formal structures for real-world businesses: departments, locations, teams and people assignments, separate from Bee-Core Tenants.",
  category: "platform",
  dependencies: ["auth", "organizations", "bee-identity", "bee-relationships"],
  requiredServices: ["mongoDbName", "sessionIdSecret"],
  tenantDependencies: ["bee-identity", "bee-relationships"],
  activationPolicy: "automatic" as const,
  permissions: [
    { key: "bee-organizations.read", module: "bee-organizations", resource: "structure", action: "read", label: "View business organization structures", defaultGrants: { owner: true, admin: true, manager: true, member: false } },
    { key: "bee-organizations.write", module: "bee-organizations", resource: "structure", action: "write", label: "Manage business organization structures", defaultGrants: { owner: true, admin: true, manager: false, member: false } }
  ]
};
