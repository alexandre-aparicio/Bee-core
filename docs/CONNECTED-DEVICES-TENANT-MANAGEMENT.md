# Connected Devices: tenant templates, delegated pairing and administrator lifecycle

## Goal

Move Connected Devices from self-service pairing to tenant-administered device management while keeping the Android app as a thin client. The tenant administrator chooses the owner, the permissions and the tenant's default Android template. Bee Core remains authoritative for identity, authorization, credentials and lifecycle.

## Agreed functional rules

### 1. Tenant default Android template

- Add a tenant-level setting for the default Bee Devices template.
- Supported values for the current Android app are `bee-horizon` and `bee-compact`; legacy aliases may be normalized at the API boundary (`menu-top` -> `bee-horizon`, `menu-bottom` -> `bee-compact`).
- The tenant administrator can change this setting.
- The connected-device profile endpoint (`GET /connected-devices/device/me`) must return the selected template as `appearance.templateId` (and preserve any documented compatibility fields during migration).
- The app's existing “Update device” action must fetch the latest profile and apply the new template without requiring re-pairing or reinstalling the APK.
- Define and test the fallback for tenants without an explicit value: `bee-horizon`.

### 2. Administrator-created pairing for a selected member

- Pairing QR generation is an administrator-only operation.
- The selected owner defaults to the authenticated administrator (`tenant.userId`) to preserve today's behavior.
- The administrator can change the target using a dropdown populated only with active users belonging to the same tenant, including `member` roles.
- The target user ID is stored as the challenge owner and becomes the device `ownerUserId`; the administrator who generated the QR is stored separately as the actor/requester (for example `createdBy` / `requestedBy`).
- Validate the selected user is still active in the same tenant both when issuing the challenge and when consuming the QR. Never trust a client-supplied tenant ID or role.
- QR tokens remain one-time, hashed at rest, expire after five minutes, and are bound to tenant + selected owner + requested connector permissions.
- Keep the existing final administrator approval after Android claims the QR. Granted permissions must be a subset of the permissions requested and currently declared by active connectors.
- Cancellation and active challenge limits must be scoped to the tenant and the selected owner, while administrators may manage challenges they created / are authorized to manage.

### 3. Device lifecycle is administrator-only

- Remove `POST /connected-devices/device/unlink` completely. A device credential must never unlink, revoke, delete or otherwise terminate its own association.
- Keep lifecycle operations in the authenticated Bee Core dashboard API only. Require tenant owner/admin authorization for unlink, revoke and delete; ordinary device owners (including members) receive HTTP 403.
- The Connected Devices administration UI exposes lifecycle controls only to tenant administrators.
- Revocation/unlink must invalidate the credential, clear granted capabilities and preserve an audit event. Deletion is also administrator-only and must not make an old credential or QR reusable.
- A device that has been unlinked, revoked or deleted cannot be reactivated with its old credential. Re-pairing always requires a newly generated QR and a new credential.
- The current dashboard `POST /connected-devices/:deviceId/unlink` route must be administrator-only; it must not fall back to `ownerUserId` authorization.
- Membership suspension/removal continues to revoke the member's devices and invalidate credentials.

### 4. Tenant isolation and audit

- Every operation derives tenant identity from the authenticated dashboard context or the stored challenge/device record.
- Cross-tenant user IDs, devices, challenges and settings must not be enumerable.
- Audit the administrator actor, selected owner, device, permissions and lifecycle transition. Never write QR tokens or device credentials to logs/audit metadata.
- Preserve the distinction between `ownerUserId` (who the device belongs to) and the administrator who issued/approved/managed it.

## Proposed UI

### Tenant settings
A tenant administrator selects one default Android template from a dropdown:
- Bee Horizon (`bee-horizon`)
- Bee Compact (`bee-compact`)

### Connected Devices > New device
- Target user dropdown, defaulting to the current administrator.
- Active users from the current tenant only; display name/email and role.
- Connector permission checklist.
- Generate QR.
- After the QR is claimed, show the pending device and retain final administrator approval.

### Device actions
Only administrators see and can execute Unlink, Revoke access and Delete. Members may see only devices they own (according to existing visibility rules) and cannot change lifecycle state.

## API and data contract work

1. Persist the tenant-scoped device template in `connected_device_tenant_settings`; only `bee-horizon` and `bee-compact` are accepted, and the API defaults to `bee-horizon`.
2. Add `listActiveTenantUsers` to the host access service; return only enabled users with active memberships in the authenticated tenant.
3. Extend pairing challenge input with `userId` (optional; defaults to authenticated admin) and store both selected owner and issuing admin.
4. Return the tenant template from `GET /connected-devices/device/me`.
5. Remove the device-credential unlink endpoint and restrict dashboard unlink to administrators.
6. Update the connected-devices remote UI and tests.

## Regression test matrix

| Area | Case | Expected result |
|---|---|---|
| Pairing default | Admin omits target user | Challenge owner is authenticated admin |
| Pairing delegation | Admin selects active member | Challenge/device owner is selected member; creator remains admin |
| Pairing authorization | Member tries to create QR | HTTP 403 |
| Tenant isolation | Admin selects user from another tenant | HTTP 404/400; no challenge created |
| Membership race | Selected member becomes inactive before QR claim | Claim rejected; no device credential issued |
| QR security | Expired, replayed or cancelled QR | Rejected; no second device |
| Permissions | Requested permission no longer declared | Claim/approval rejected; new QR required |
| Approval | Admin grants subset of requested permissions | Device activated with exactly that subset |
| Template | Tenant selects Bee Compact | Device profile returns `appearance.templateId = bee-compact` |
| Template fallback | Tenant has no setting | Device profile returns Bee Horizon |
| Template refresh | Tenant changes template | Existing device receives new template on profile refresh |
| Device unlink | Device credential calls `/device/unlink` | Route absent / HTTP 404; credential remains unchanged |
| Dashboard unlink | Member/owner calls dashboard unlink | HTTP 403 |
| Dashboard unlink | Tenant admin unlinks | Success, credential invalidated, grants cleared, audit recorded |
| Revoke/delete | Member attempts lifecycle operation | HTTP 403 |
| Revoke/delete | Admin revokes/deletes | Success; old credential and QR cannot be reused |
| Re-pair | Previously revoked/unlinked device reconnects | New QR and new credential required |
| Membership | Owner membership suspended | All owned device credentials revoked |
| Tenant isolation | Cross-tenant device mutation | Same response as missing device |

## Implementation and verification log

- [x] Reviewed current Bee Devices template identifiers and profile-refresh behavior.
- [x] Reviewed Bee Core Connected Devices routes, service, repository, remote UI and existing tests.
- [x] Confirmed current code still registers `POST /connected-devices/device/unlink`.
- [x] Confirmed dashboard unlink currently permits a non-admin device owner; this must be removed.
- [x] Confirmed QR generation currently hardcodes `tenant.userId` and does not allow choosing a member.
- [x] Implement tenant template setting and device profile response, including the Bee Horizon fallback.
- [x] Implement active tenant-user dropdown and delegated QR ownership; the admin remains recorded separately as QR creator/requester.
- [x] Remove device-credential unlink endpoint and make dashboard unlink admin-only.
- [x] Move the active-tenant-user owner selector into the New device / QR creation dialog; default to the authenticated administrator and keep final approval separate.
- [ ] Run unit, integration, build and frontend checks; record which tests require MongoDB.
- [ ] Validate CI and perform end-to-end pairing tests with admin + member accounts.
