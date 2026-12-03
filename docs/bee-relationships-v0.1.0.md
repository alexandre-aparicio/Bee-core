# Bee Relationships v0.1.0

Bee Relationships is a Bee-core system module bundled into every Core runtime and provisioned for every Tenant. Its signed ZIP is also generated as a release artifact, but it is not an optional marketplace install. It records time-aware links between existing Bee Identity parties. It does not create people, businesses, login accounts, or Tenants.

## Relationship direction and supported types

The `fromPartyId` and `toPartyId` fields are intentional and preserve direction:

| Type | From | To | Meaning |
|---|---|---|---|
| `employment` | Person | Business | Person is employed by the business |
| `representative` | Person | Business | Person represents the business |
| `commercial_contact` | Person | Business | Person is the commercial contact for the business |
| `contact_person` | Person | Business | Person is a contact for the business |
| `owner` | Person | Business | Person owns the business |
| `customer` | Business | Business | From business is the customer of the to business |
| `supplier` | Business | Business | From business is the supplier to the to business |
| `partner` | Business | Business | Business-to-business partnership |

## Lifecycle and history

- Relationships are always scoped to the current Tenant.
- Both parties must already exist and be active in Bee Identity in that same Tenant.
- The relationship type must match the two party types.
- An active duplicate of the same directed pair and type is rejected.
- Ending a relationship sets its status to `ended` and records who ended it and when.
- Ended relationships are retained; they are never deleted by this plugin.
- A new relationship can be created after the previous one has ended.
- No account is created or modified by this plugin.

## API

All endpoints are mounted under `/relationships` by the Bee-core runtime. Dashboard JWT, active Tenant membership and the `bee-relationships.read` or `bee-relationships.write` permission are required.

- `GET /relationships/health`
- `GET /relationships?partyId=<id>&type=<type>&status=active|ended|all`
- `POST /relationships`
- `POST /relationships/:relationshipId/end`

Create example — José is the commercial contact at Aguas de Barcelona:

```json
{
  "fromPartyId": "jose-person-id",
  "toPartyId": "aguas-business-id",
  "type": "commercial_contact",
  "title": "Comercial",
  "department": "Ventas",
  "validFrom": "2026-12-03"
}
```

Business relationship example — our business is a customer of Aguas de Barcelona:

```json
{
  "fromPartyId": "our-business-id",
  "toPartyId": "aguas-business-id",
  "type": "customer"
}
```

## Explicit exclusions

This release does not add account linking, employee contracts, payroll, purchase orders, CRM pipelines, cross-Tenant sharing, or a public portal. Those belong to later modules and must consume these identity and relationship records through their contracts.
