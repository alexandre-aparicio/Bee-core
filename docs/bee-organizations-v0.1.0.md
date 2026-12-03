# Bee Organizations v0.1.0

Bee Organizations models the formal structure of a real-world business identity. It is not the Bee-Core Tenant/workspace model and never writes to the `tenants` or `memberships` host collections.

## Responsibilities

- Attach one formal organization structure to an existing active business party in Bee Identity.
- Model divisions, departments, branches and teams as hierarchical units.
- Assign people to the business through an active Bee Relationships employment, representative or owner relationship.
- Preserve ended membership history instead of deleting records.
- Enforce Tenant-scoped access, active identities, parent-unit ownership and server-side authorization.

## API

All endpoints are under `/business-organizations` and require a dashboard session plus `bee-organizations.read` or `bee-organizations.write`.

- `GET /business-organizations`
- `POST /business-organizations` with `businessPartyId`
- `GET /business-organizations/:organizationId/units`
- `POST /business-organizations/:organizationId/units` with `name`, `kind`, optional `parentUnitId` and `code`
- `GET /business-organizations/:organizationId/memberships`
- `POST /business-organizations/:organizationId/memberships` with `personPartyId`, `relationshipId`, `role`, optional `unitId`, `title`, and `validFrom`
- `POST /business-organizations/:organizationId/memberships/:membershipId/end`

## Data boundaries

Collections are `business_organizations`, `business_organization_units`, and `business_organization_memberships`. Every record includes a Tenant ID, but the business identity ID is always a separate reference. Tenant membership and business employment are not interchangeable.

Bee Organizations depends on Bee Identity and Bee Relationships. It is bundled in the Bee-core runtime, marked installed in the platform registry at startup, and automatically installed and enabled for every Tenant. Existing Tenants are backfilled at startup; newly created Tenants receive it before activation. Its signed ZIP remains a release artifact, not a manual installation prerequisite.
