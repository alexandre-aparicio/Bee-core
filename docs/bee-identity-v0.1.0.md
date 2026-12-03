# Bee Identity v0.1.0

Bee Identity is a Bee-core system module bundled into every Core runtime. Clean installations start with it installed globally and provisioned for every Tenant; existing Tenants are backfilled during startup. The release pipeline also emits a signed ZIP artifact, but this system module is not an optional marketplace install and cannot be shadowed by a ZIP. It introduces tenant-scoped identity records for natural persons and real-world businesses. It does not create authentication accounts and does not use the `tenants` collection for commercial businesses.

## Boundaries

- A person or business party is stored in `identity_parties`.
- A login account remains in the existing `users` collection, owned by the `auth` host plugin.
- A real-world business is not a Bee-Core Tenant. Tenant workspace isolation remains owned by `organizations`.
- Records are tenant-scoped in this first release. No cross-Tenant search, matching, or sharing is performed.
- Creating a person or business never creates an account or a Tenant membership.
- Business tax identifiers are stored as keyed SHA-256 HMAC values, not plaintext. A country/jurisdiction is required when a tax identifier is supplied.
- Sensitive identity data is not returned to public clients. The initial API is dashboard-only and requires the `bee-identity.read` or `bee-identity.write` permission.

## API

All endpoints are mounted under `/identity` by the signed package runtime.

### Health

`GET /identity/health`

### List parties

`GET /identity/parties?type=person|business`

Requires a dashboard session, active Tenant membership, and `bee-identity.read`. Results are limited to 200 active records in the current Tenant.

### Create a person

`POST /identity/parties`

```json
{
  "type": "person",
  "person": {
    "legalFirstName": "Jose",
    "legalLastName": "Garcia",
    "preferredName": "Jose"
  },
  "contact": {
    "email": "jose@example.invalid",
    "phone": "+34 600 000 000"
  }
}
```

### Create a business

`POST /identity/parties`

```json
{
  "type": "business",
  "business": {
    "legalName": "Aguas de Barcelona, S.A.",
    "tradingName": "Aguas de Barcelona",
    "taxCountry": "ES",
    "taxId": "B00000000"
  }
}
```

Requires `bee-identity.write`. Tenant identity is resolved from the verified session and is never accepted from the request body.

## Not yet included

- Person-to-business relationships, employment and commercial representation (Bee Relationships).
- Linking existing auth users to person identities (Bee Accounts integration and a reversible migration).
- Personal-area/public-client access.
- Profile editing, archival endpoints, audit history, data-retention workflows and encrypted document storage.
- Cross-Tenant identity matching or sharing.

These are deliberately staged follow-up capabilities; v0.1.0 does not claim to implement them.
