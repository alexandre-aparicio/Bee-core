# Bee Identity Architecture

Status: accepted design baseline for implementation
Initial module versions: `0.1.0`
Target repository: `alexandre-aparicio/Bee-core`

## Goals

Bee-core needs a reusable identity model for natural persons and legal/business entities. Identity, authentication accounts, organizational membership, commercial relationships, and authorization are separate concepts.

The system must support:
- A person who exists without login credentials.
- A person with a login account but no dashboard access (for example, a store customer with access only to a personal area).
- A business/company that exists without any login account.
- Multiple people related to one business, including employees, commercial contacts, representatives, and authorized contacts.
- One person related to multiple businesses over time, with dated and auditable relationships.
- A business transaction that references both the business counterparty and the actual person/contact involved.
- Future modules (Employees, Store, Purchasing, Suppliers, etc.) extending central identities without creating duplicate user/person records.

## Non-negotiable boundary: businesses are not Tenants

A Tenant is a Bee-core isolation, billing, configuration, and membership boundary. A real-world company/business is a legal or commercial party.

They must never share an identifier namespace or be represented by the same collection/model.

Existing `organizations` currently manages Tenant/company workspaces and their memberships. Its `Company` records have `kind: "super" | "tenant"`, and its `tenantId` is used for security scoping. Those records must remain Tenant/workspace records. They are not the future commercial-company directory.

A business may be:
- A customer or supplier of a Tenant.
- A company employing or engaging people.
- A counterparty shared across several business workflows, subject to explicit data-sharing rules.
- Unrelated to any Bee-core Tenant until a commercial relationship is created.

A Tenant may itself be linked to a legal/business identity, but that is an explicit relation, never an identity equivalence.

## Domain model

### Party / Identity

Use a stable identity root with a discriminated type:
- `person`: natural person.
- `business`: company, sole trader, association, public body, or other legal/business entity.

Do not force a business to have a human login account. Do not force a person to have credentials.

Identity records contain stable IDs, lifecycle state, display identity, timestamps, and provenance. Sensitive profile data is separated from public/display fields and protected by scoped authorization.

### Person profile

Person-specific data belongs to the person identity/profile, not to an authentication account:
- Legal and preferred names.
- Contact methods and verified contact status.
- Addresses and locale/preferences.
- Optional identification/document references, with strict access controls.
- Profile image reference.

### Business profile

Business-specific data belongs to the business identity/profile:
- Legal and trading names.
- Tax identifiers and jurisdiction.
- Registered and commercial addresses.
- Contact channels and website.
- Business classification and lifecycle status.

Tax/identity documents must be optional, encrypted or stored through the protected Files service, and never exposed in ordinary user summaries.

### Accounts

An account is a credential-bearing principal linked to exactly one person identity. Accounts handle authentication, password lifecycle, MFA, recovery, sessions, and account status.

An identity may have no account. A business does not authenticate directly. People authenticate as themselves and may act for a business only through a currently valid relationship/delegation and explicit permissions.

Existing `auth` is the current authentication host plugin and owns `users` and `refresh_sessions`. It must not be duplicated. Migration from the current user records to person identities must be staged, backward-compatible, idempotent, and preserve sessions/security behavior until cutover is verified.

### Relationships

Relationships connect identities, not Tenants:
- `employed_by`
- `commercial_contact_for`
- `represents`
- `owner_of`
- `partner_of`
- `authorized_contact_for`

Each relationship has its own ID, status, validity period, source, role/title, optional department/contact purpose, created/updated metadata, and audit history. Relationships can be suspended or ended without deleting either identity or historical transactions.

Example: A purchase records supplierBusinessId = Aguas de Barcelona and contactPersonId = Jose. Jose's commercial-contact relationship to that supplier is independently validated at the time of the operation.

### Tenant membership and organizations

Existing `organizations` and `memberships` remain responsible for Bee-core Tenant workspaces and access membership. Membership is not employment and must not be inferred from a commercial relationship.

A person may have an identity/account and no Tenant membership. A supplier contact can be represented without being invited into a Tenant. A customer account can authenticate through the public client and receive only personal-area capabilities.

### Access

Authorization is evaluated for a principal, client, Tenant context (when applicable), resource, action, and business relationship/delegation (when acting for a business).

Dashboard, backend, and public/personal-area clients remain distinct. A public account must not gain dashboard access by virtue of having credentials. Business representation does not grant platform administration or Tenant membership.

## Six installable modules

These are versioned Bee plugin packages following the existing Private Files package conventions. They are not six copies of existing host plugins.

| Package ID | Display name | Responsibility | Initial version |
|---|---|---|---|
| `bee-identity` | Bee Identity | Person and business identity/profile records | `0.1.0` |
| `bee-accounts` | Bee Accounts | Account lifecycle and security capabilities, integrating existing auth | `0.1.0` |
| `bee-relationships` | Bee Relationships | Person-business and business-business relationships/delegations | `0.1.0` |
| `bee-organizations` | Bee Organizations | Business structures/departments/locations, distinct from Tenant workspaces | `0.1.0` |
| `bee-access` | Bee Access | Policy/role/permission integration and business-context authorization | `0.1.0` |
| `bee-personal-area` | Bee Personal Area | Personal portal and delegated business portal surfaces | `0.1.0` |

The existing host plugins `auth`, `organizations`, and `teams` remain foundational runtime services during the transition. Package IDs above are new package identities and must not shadow those host plugin IDs.

## Implementation sequence

1. Inventory existing auth, organizations, teams, permission catalog, public-client routes, package manifests, and migration framework.
2. Add identity domain contracts and the `bee-identity` package first. Link existing auth users to person identities using an additive, idempotent migration.
3. Add business identities and relationship APIs; add tests proving business records are never stored as Tenant records.
4. Add account-management integration without replacing the existing auth/session engine.
5. Connect access policies and personal-area client boundaries.
6. Add the remaining packages incrementally, each with manifests, permissions, migrations, tests, and lifecycle coverage.

## Safety and compatibility rules

- No destructive collection rename/drop or user/session migration without a tested reversible migration plan.
- Never merge business records into `tenants` or use business IDs as `tenantId`.
- Never infer account creation from person/business creation.
- Never infer employee, supplier, or customer relationships from Tenant membership.
- Never grant dashboard access merely because a user can log in.
- Never expose private person/business fields through list/search summaries.
- All relationship and delegation checks are server-side and audited.
- Tenant-owned records remain tenant-scoped; cross-tenant identity matching/sharing requires explicit policy and must not leak existence or profile data.
- Package installation, enablement, and permissions follow the existing signed plugin/package lifecycle and manifest conventions.
- All changes must be covered by unit/integration tests and documented migrations before deployment.
