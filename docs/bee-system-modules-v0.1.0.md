# Bee Core System Modules v0.1.0

This document describes the six first-party Bee Core system modules delivered together as the v0.1.0 foundation. They are part of the Core runtime, not optional marketplace products.

## Module catalogue

| Module | Responsibility | Main boundary |
|---|---|---|
| Bee Identity | Tenant-scoped natural-person and real-world business identities | Does not create login accounts or Core Tenants |
| Bee Relationships | Directed, time-aware links between existing identity parties | Does not create identities; both parties must belong to the same Tenant |
| Bee Organizations | Formal structure of a real-world business: organizations, units and memberships | Does not replace Core Tenant/workspace or membership records |
| Bee Accounts | Link authenticated Core accounts to their person identity | Core Auth remains the sole owner of credentials and sessions |
| Bee Access | Permission catalogue, protected roles and scoped allow/deny policies | Policies only narrow permissions already granted; they never grant permissions |
| Bee Personal Area | Public-client self-service profile, preferences and personal business relationships | A caller can access only their own linked person identity |

## Runtime and provisioning

- All six modules are first-party Core system modules and are registered by the platform plugin runtime.
- Clean Tenant provisioning installs the system module set automatically.
- Existing Tenants are backfilled during the provisioning/startup path without replacing their existing Core Auth accounts or workspace records.
- System modules are not optional marketplace installs and cannot be replaced by uploading a similarly named plugin package.
- The six system modules are deliberately excluded from signed tenant ZIPs. They are delivered and upgraded with the Bee Core runtime; signed ZIP distribution is reserved for tenant-installable feature packages.

## Identity and tenancy model

The modules deliberately separate four concepts:

1. **Core account** — authentication principal managed by Core Auth (users, passwords, MFA, recovery and sessions).
2. **Identity party** — a person or real-world business stored by Bee Identity.
3. **Relationship** — a typed, directed and time-aware connection between two existing identity parties.
4. **Core Tenant** — the isolated Bee Core workspace, with its own membership and permissions.

A real-world business is represented as an identity party. Its formal divisions, departments, branches and teams are modeled by Bee Organizations. Neither is represented by creating a new Core Tenant.

The existing Organization / Company profile remains the tenant-facing source for the company's name, legal name, tax identifier, contact details, address, industry and description. The Core Organizations API synchronizes that profile idempotently into a tenant-scoped Bee Identity business party and a Bee Organizations business structure. A `company_identity_links` record binds each Tenant to its business party and organization, so profile edits update the same records rather than creating duplicate companies. Tax identifiers are represented in Bee Identity only by a keyed HMAC when the country is supplied as an ISO two-letter code; the plaintext value remains in the existing protected company profile. The Tenant itself remains the workspace and is not duplicated.

## Authorization and client boundaries

- Tenant context is derived from the verified request/session context; records and lookups are Tenant-scoped.
- Dashboard APIs for identity, account, organization and access administration require dashboard authentication and the relevant module permission.
- Bee Personal Area requires a public-client session and resolves the person through the authenticated account's own identity link.
- Public sessions cannot use dashboard administration APIs; dashboard sessions cannot use the public Personal Area API.
- Access scope policies can target Tenant, organization or organization unit. Explicit deny overrides allow; scope policies cannot exceed the principal's base permission grants.
- Sensitive identity attributes are not exposed through public projections. Tax identifiers, when supplied, are stored as keyed HMAC hashes rather than plaintext.

## Module API references

Detailed endpoint contracts, payloads, permissions, validation and lifecycle rules are maintained in the module specifications:

- [Bee Identity](bee-identity-v0.1.0.md)
- [Bee Relationships](bee-relationships-v0.1.0.md)
- [Bee Organizations](bee-organizations-v0.1.0.md)
- [Bee Accounts](bee-accounts-v0.1.0.md)
- [Bee Access](bee-access-v0.1.0.md)
- [Bee Personal Area](bee-personal-area-v0.1.0.md)

## Data lifecycle and compatibility

- Identity parties, relationships, organization units and organization memberships are retained with explicit status/history transitions rather than being silently deleted.
- Account-to-person links are unique per account and Tenant; the same account can have a distinct person identity in another Tenant.
- Personal preferences are stored per account and Tenant.
- Bee Accounts does not modify email, password, MFA, account status or credentials.
- Existing Tenant memberships and role-management routes remain compatible. Bee Access is the shared permission evaluator used by Core guards and feature modules; it narrows existing grants by Tenant, organization or unit scope without replacing membership records.
- Teams remains a Core capability. Its `company_teams`, `company_team_members`, `team_app_assignments` and resource-level grants remain intact; Bee Access governs who may administer them, while Documents continues to evaluate the Teams/user ACLs for individual resources.

## Validation

The v0.1.0 suite covers module registration, clean Tenant provisioning, existing-Tenant backfill, Tenant isolation, sanitization of control characters, identity and relationship lifecycle, organization/unit membership, account self-profile boundaries, access policy precedence and Personal Area self-service restrictions.

The consolidated platform integration test boots the six real Fastify plugins against MongoDB and exercises their HTTP routes with dashboard and public JWT contexts. It checks cross-module identity, relationship, organization, account, access-catalogue and Personal Area flows, including the separation between dashboard and public clients.

The CI workflow validates backend build/tests, Angular build and browser/template smoke tests. The exact commit and run linked from the consolidated pull request are the release validation record; run it again after any rebase or merge-base change.
