/** Signed package metadata owned by Bee Access. */
export const PLUGIN_MANIFEST = {
  id: "bee-access",
  name: "Bee Access",
  version: "0.1.0",
  description: "Central tenant access policies, role and permission catalog, and resource scopes.",
  category: "platform",
  dependencies: ["auth", "organizations", "bee-identity", "bee-relationships", "bee-organizations"],
  requiredServices: ["mongoDbName", "sessionIdSecret"],
  tenantDependencies: ["bee-identity", "bee-relationships", "bee-organizations"],
  activationPolicy: "automatic" as const,
  permissions: [
    { key: "bee-access.read", module: "bee-access", resource: "access", action: "read", label: "View roles, permissions and access policies", defaultGrants: { owner: true, admin: true, manager: true, member: false } },
    { key: "bee-access.write", module: "bee-access", resource: "access", action: "write", label: "Manage resource access policies and scopes", defaultGrants: { owner: true, admin: false, manager: false, member: false } }
  ]
};
