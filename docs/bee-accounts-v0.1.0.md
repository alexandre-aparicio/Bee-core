# Bee Accounts v0.1.0

Bee Accounts integrates authenticated Core accounts with Bee Identity without replacing the existing Core Auth service.

## Ownership boundaries

- Core Auth remains the only owner of `users`, passwords, MFA, recovery, login, refresh sessions and credential revocation.
- Bee Accounts creates a tenant-scoped person identity for an authenticated account on first self-profile access.
- The `account_identity_links` collection maps one account to one person identity per Tenant. The same account can therefore have a distinct tenant-scoped identity in another Tenant.
- No account is created when a person or business identity is created.
- No dashboard access or Tenant membership is granted by identity linkage.
- Account email and credentials are read from Core Auth; this module does not change them.

## API

- `GET /accounts/me`: dashboard account and linked person identity. Requires an enabled account and active Tenant membership.
- `PATCH /accounts/me/profile`: update the caller's own legal/preferred name fields only. Email, account status, roles, password and MFA are not writable here.
- `GET /accounts/health`: module health.

All records and identity links are scoped to the verified Tenant context. User IDs from request bodies are never accepted.
