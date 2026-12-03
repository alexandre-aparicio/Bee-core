# Bee Access v0.1.0

Bee Access centralizes Tenant role and permission discovery and adds resource-scoped allow/deny policies. It is a system module bundled with Bee-core and preinstalled for every Tenant.

## Responsibilities

- Expose the effective core and plugin permission catalog and Tenant-assignable permission set.
- Expose protected system roles and Tenant custom roles. Existing role CRUD endpoints under `/companies/:companyId/roles` remain compatible in v0.1.0.
- Manage tenant-scoped access policies targeting a membership role, custom grant role, or individual active member.
- Scope an already-granted permission to the whole Tenant, a Bee Organization, or an organization unit.
- Make explicit deny policies override allow policies while keeping owner and super-admin protected from accidental lockout.
- Never grant permissions: a scope policy only narrows a permission the principal already has.
- Keep every policy Tenant-scoped and retain disabled policies for audit history.

## API

All endpoints are under `/access` and require a dashboard session plus `bee-access.read` or `bee-access.write`.

- `GET /access/permissions` — permission catalog, Tenant-assignable permissions and current effective permissions.
- `GET /access/roles` — protected system roles and custom roles.
- `GET /access/policies` — active access policies for the current Tenant.
- `POST /access/policies` — create a scoped allow/deny policy.
- `PUT /access/policies/:policyId` — update an active policy.
- `DELETE /access/policies/:policyId` — disable a policy without deleting its history.

Policy principals are `membership_role`, `custom_role`, or `user`. Scopes are `tenant`, `organization`, or `unit`. Organization and unit references must be active records inside the current Tenant.

## Enforcement

The Core authorization context loads policies for the current principal. `hasTenantPermissionForScope` first checks the existing effective permission grant, then applies matching policies. Missing permission context fails closed. The same evaluator is exposed to feature plugins through the Core plugin-access contract. If no applicable policy exists, existing Tenant-wide behavior is preserved. A matching deny always wins; if allow policies exist, at least one must match.

Bee Organizations uses this evaluator when listing organizations and units and when assigning or ending organization memberships. Teams uses it for `members.read` and `members.manage`; Connected Devices uses `connected-devices.manage`; Time Tracking and device-backed Time Tracking use the effective owner permissions. Unit-scoped policies cannot grant access to sibling units or parent organizations.

## System installation

Bee Access is bundled in the Bee Core runtime, registered as an installed platform system package at startup, and automatically installed and enabled for new and existing Tenants regardless of plan. It is not published as a tenant-installable ZIP; it is upgraded with Bee Core and cannot be shadowed by a signed package.

## Native UI

The scoped policy editor is integrated into **Organization → Roles & Permissions → Scoped Access**. Tenant owners can create and disable policies for membership roles, custom roles or individual users, and scope them to the Tenant, an organization or a unit. The UI never exposes policy creation to members without the corresponding owner-level API authorization.
