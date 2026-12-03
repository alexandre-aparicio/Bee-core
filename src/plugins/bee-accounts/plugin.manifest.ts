/** Signed package metadata owned by Bee Accounts. */
export const PLUGIN_MANIFEST = {
  id: "bee-accounts",
  name: "Bee Accounts",
  version: "0.1.0",
  description: "Account-to-person identity linkage and self-service profile integration; Core Auth remains the credential owner.",
  category: "platform",
  dependencies: ["auth", "organizations", "bee-identity"],
  requiredServices: ["mongoDbName", "sessionIdSecret"],
  tenantDependencies: ["bee-identity"],
  activationPolicy: "automatic" as const,
  permissions: [
    { key: "bee-accounts.read", module: "bee-accounts", resource: "account", action: "read", label: "View own account profile", defaultGrants: { owner: true, admin: true, manager: true, member: true } },
    { key: "bee-accounts.write", module: "bee-accounts", resource: "account", action: "write", label: "Update own personal profile", defaultGrants: { owner: true, admin: true, manager: true, member: true } }
  ]
};
