import type { PluginPlan, PluginPackageDefinition } from "../core/plugin-entitlements.js";
export const BUILT_IN_PLANS: PluginPlan[] = [
  { id: "starter", name: "Starter", includedPluginIds: ["files", "bee-identity", "bee-relationships", "bee-organizations", "bee-accounts", "bee-personal-area", "bee-access"], visiblePluginIds: ["files", "bee-identity", "bee-relationships", "bee-organizations", "bee-accounts", "bee-personal-area", "bee-access"], maxUsers: 5, storageMb: 100 },
  { id: "pro", name: "Pro", includedPluginIds: ["files", "bee-identity", "bee-relationships", "bee-organizations", "bee-accounts", "bee-personal-area", "bee-access"], visiblePluginIds: ["files", "bee-identity", "bee-relationships", "bee-organizations", "bee-accounts", "bee-personal-area", "bee-access"], maxUsers: 25, storageMb: 1024 },
  { id: "enterprise", name: "Enterprise", includedPluginIds: ["files", "bee-identity", "bee-relationships", "bee-organizations", "bee-accounts", "bee-personal-area", "bee-access"], visiblePluginIds: ["files", "bee-identity", "bee-relationships", "bee-organizations", "bee-accounts", "bee-personal-area", "bee-access"], maxUsers: null, storageMb: 10240 }
];

export const TRUSTED_PLUGIN_PACKAGES: PluginPackageDefinition[] = [
  {
    id: "files",
    name: "Private Files",
    version: "0.1.0",
    description: "Private company file and image storage",
    category: "platform",
    visibleInPlans: ["starter", "pro", "enterprise"],
    includedInPlans: ["starter", "pro", "enterprise"],
    purchasable: false,
    system: true,
    dependencies: [],
    codeAvailable: true,
    status: "published"
  },
  {
    id: "bee-identity",
    name: "Bee Identity",
    version: "0.1.0",
    description: "Core person and business identities, separate from accounts and Tenant workspaces",
    category: "platform",
    visibleInPlans: ["starter", "pro", "enterprise"],
    includedInPlans: ["starter", "pro", "enterprise"],
    purchasable: false,
    system: true,
    marketplaceVisible: false,
    dependencies: [],
    activationPolicy: "automatic",
    permissions: [
      { key: "bee-identity.read", module: "bee-identity", resource: "parties", action: "read", label: "View people and businesses", defaultGrants: { owner: true, admin: true, manager: true, member: false } },
      { key: "bee-identity.write", module: "bee-identity", resource: "parties", action: "write", label: "Manage people and businesses", defaultGrants: { owner: true, admin: true, manager: false, member: false } }
    ],
    codeAvailable: true,
    status: "published"
  },
  {
    id: "bee-relationships",
    name: "Bee Relationships",
    version: "0.1.0",
    description: "Core relationships between people and real-world businesses",
    category: "platform",
    visibleInPlans: ["starter", "pro", "enterprise"],
    includedInPlans: ["starter", "pro", "enterprise"],
    purchasable: false,
    system: true,
    marketplaceVisible: false,
    dependencies: ["bee-identity"],
    activationPolicy: "automatic",
    permissions: [
      { key: "bee-relationships.read", module: "bee-relationships", resource: "relationships", action: "read", label: "View business and personal relationships", defaultGrants: { owner: true, admin: true, manager: true, member: false } },
      { key: "bee-relationships.write", module: "bee-relationships", resource: "relationships", action: "write", label: "Manage business and personal relationships", defaultGrants: { owner: true, admin: true, manager: false, member: false } }
    ],
    codeAvailable: true,
    status: "published"
  },
  {
    id: "bee-organizations",
    name: "Bee Organizations",
    version: "0.1.0",
    description: "Core real-business departments, locations, teams and people assignments",
    category: "platform",
    visibleInPlans: ["starter", "pro", "enterprise"],
    includedInPlans: ["starter", "pro", "enterprise"],
    purchasable: false,
    system: true,
    marketplaceVisible: false,
    dependencies: ["bee-identity", "bee-relationships"],
    activationPolicy: "automatic",
    permissions: [
      { key: "bee-organizations.read", module: "bee-organizations", resource: "structure", action: "read", label: "View business organization structures", defaultGrants: { owner: true, admin: true, manager: true, member: false } },
      { key: "bee-organizations.write", module: "bee-organizations", resource: "structure", action: "write", label: "Manage business organization structures", defaultGrants: { owner: true, admin: true, manager: false, member: false } }
    ],
    codeAvailable: true,
    status: "published"
  },
  {
    id: "bee-accounts",
    name: "Bee Accounts",
    version: "0.1.0",
    description: "Account-to-person identity linkage and self-service profile integration; Core Auth remains the credential owner",
    category: "platform",
    visibleInPlans: ["starter", "pro", "enterprise"],
    includedInPlans: ["starter", "pro", "enterprise"],
    purchasable: false,
    system: true,
    marketplaceVisible: false,
    dependencies: ["bee-identity"],
    activationPolicy: "automatic",
    permissions: [
      { key: "bee-accounts.read", module: "bee-accounts", resource: "account", action: "read", label: "View own account profile", defaultGrants: { owner: true, admin: true, manager: true, member: true } },
      { key: "bee-accounts.write", module: "bee-accounts", resource: "account", action: "write", label: "Update own personal profile", defaultGrants: { owner: true, admin: true, manager: true, member: true } }
    ],
    codeAvailable: true,
    status: "published"
  },
  {
    id: "bee-personal-area",
    name: "Bee Personal Area",
    version: "0.1.0",
    description: "Secure self-service personal portal for authenticated people and their own business relationships",
    category: "platform",
    visibleInPlans: ["starter", "pro", "enterprise"],
    includedInPlans: ["starter", "pro", "enterprise"],
    purchasable: false,
    system: true,
    marketplaceVisible: false,
    dependencies: ["bee-identity", "bee-relationships", "bee-accounts"],
    activationPolicy: "automatic",
    permissions: [
      { key: "bee-personal-area.read", module: "bee-personal-area", resource: "personal-area", action: "read", label: "Access own personal area", defaultGrants: { owner: true, admin: true, manager: true, member: true } },
      { key: "bee-personal-area.write", module: "bee-personal-area", resource: "personal-area", action: "write", label: "Update own personal preferences", defaultGrants: { owner: true, admin: true, manager: true, member: true } }
    ],
    codeAvailable: true,
    status: "published"
  },
  {
    id: "bee-access",
    name: "Bee Access",
    version: "0.1.0",
    description: "Central Tenant access policies, role and permission catalog, and resource scopes",
    category: "platform",
    visibleInPlans: ["starter", "pro", "enterprise"],
    includedInPlans: ["starter", "pro", "enterprise"],
    purchasable: false,
    system: true,
    marketplaceVisible: false,
    dependencies: ["bee-identity", "bee-relationships", "bee-organizations"],
    activationPolicy: "automatic",
    permissions: [
      { key: "bee-access.read", module: "bee-access", resource: "access", action: "read", label: "View roles, permissions and access policies", defaultGrants: { owner: true, admin: true, manager: true, member: false } },
      { key: "bee-access.write", module: "bee-access", resource: "access", action: "write", label: "Manage resource access policies and scopes", defaultGrants: { owner: true, admin: false, manager: false, member: false } }
    ],
    codeAvailable: true,
    status: "published"
  },
];

/** Explicit retirement exceptions for signed package IDs. */
export const RETIRED_PACKAGE_POLICIES = [
  { id: "hello-world", retireSignedZip: false },
  { id: "time-tracking", retireSignedZip: false },
  { id: "notes", retireSignedZip: true },
] as const;
