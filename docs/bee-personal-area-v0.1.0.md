# Bee Personal Area v0.1.0

Bee Personal Area is the self-service portal for an authenticated person. It is intentionally distinct from the Tenant dashboard and does not expose business administration.

## Security boundaries

- Every endpoint requires a valid `public` client JWT, an active account, active Tenant membership and an existing account-to-person link.
- The person identity is resolved from the verified account link. Request bodies cannot select a user or person.
- Bee Accounts creates/backfills tenant-scoped person links for existing active memberships, so public users do not need dashboard access to initialize their own portal.
- The portal exposes only the caller's own person identity, account email, preferences and active person-to-business relationships.
- Business information is limited to display/legal/trading names. No business administration, employee directory, documents or financial records are exposed.
- Dashboard sessions cannot use this API. Public sessions cannot manage Tenant roles, memberships or business access.
- Preferences are stored per Tenant and account; locale, IANA time zone and email-notification preference are validated.

## API

- `GET /personal-area/me`: own person identity, account email and preferences.
- `PATCH /personal-area/profile`: update the caller's own legal and preferred name fields.
- `GET /personal-area/relationships`: active business relationships belonging to the caller's linked person identity.
- `PATCH /personal-area/preferences`: update own locale (`es`/`en`), time zone and email-notification preference.
- `GET /personal-area/health`: health.

Business portal operations and delegated business data remain subject to separate Bee Access policies and are not included in this personal self-service release.

## Native UI

The public self-service portal is available at `/personal-area` in the native Angular application. It uses a public-client login, keeps the rotating refresh token in tab-scoped session storage, and provides profile editing, language/time-zone/notification preferences, and the caller's own business relationships. It does not use an iframe or the dashboard session.
