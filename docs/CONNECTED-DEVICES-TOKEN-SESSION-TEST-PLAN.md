# Connected Devices token-session validation plan

Scope: Bee Core API for short-lived access tokens and rotating refresh tokens.
Target branch: `feat/connected-device-token-sessions`.

## Backend scenarios

| ID | Scenario | Expected result | Coverage/status |
|---|---|---|---|
| CORE-01 | Exchange an approved legacy device credential | Issue one access token (15 min) and one refresh token (30 days); persist hashes/IDs only | Existing lifecycle test |
| CORE-02 | Exchange the same legacy credential a second time | Reject; do not issue a second session | Implement/automate |
| CORE-03 | Use the legacy credential after successful exchange | Reject; legacy credential is invalidated | Existing lifecycle test |
| CORE-04 | Authenticate with a valid access token | Allow only while active and before expiry | Existing lifecycle test covers heartbeat |
| CORE-05 | Authenticate with an expired access token | Reject; client must refresh | Automated regression test added |
| CORE-06 | Refresh with current refresh token | Issue new access + refresh tokens; invalidate previous access and refresh tokens | Existing lifecycle test |
| CORE-07 | Replay a previously rotated refresh token | Revoke device session, clear granted capabilities and require administrator approval | Existing lifecycle test |
| CORE-08 | Refresh with malformed, unknown or expired token | Reject without disclosing whether a device exists | Still needs dedicated automated cases |
| CORE-09 | Refresh after device/admin revocation or owner membership suspension | Reject; no new tokens are issued | Membership revocation automated; admin revocation regression remains |
| CORE-10 | Refresh after Connected Devices plugin becomes unavailable | Reject; no new tokens are issued | Automated: unavailable plugin does not consume refresh token |
| CORE-11 | Two refresh requests race with the same token and request ID | Both receive the same encrypted rotation result; only one rotation is committed | Automated concurrent regression added; distinct request IDs remain replay and revoke |
| CORE-12 | Server rotates refresh token but response is lost | Retry with the same request ID returns the same encrypted response until the new refresh token expires | Implemented; automated lost-response regression added |
| CORE-13 | Server exchanges legacy credential but response is lost | Retry with the same request ID recovers the encrypted token pair after legacy credential invalidation | Implemented; automated lost-response regression added |
| CORE-14 | Refresh token expires after inactivity | Reject and require administrator-controlled re-pair/recovery policy | Implement/automate |
| CORE-15 | Device belongs to another tenant / wrong owner | No cross-tenant access or refresh | Implement/automate |
| CORE-16 | Database inspection after exchange/refresh | Token hashes and identifiers only; retry response is authenticated-encrypted with the server secret | Encryption implemented; add explicit database-at-rest assertion |

## Integration and regression

- Pairing QR remains single-use and administrator approval remains mandatory.
- Pending devices cannot exchange credentials for an active session.
- Revocation, suspension, tenant isolation and capability checks remain enforced on every request.
- A session refresh never restores capabilities removed by an administrator.\n- Exchange/refresh retry responses are AES-256-GCM encrypted at rest and recoverable only with the same original credential/token and request ID.
- Exercise the complete lifecycle against the MongoDB version used in CI.

## Release gate

Do not merge while CORE-11, CORE-12 or CORE-13 are unresolved. Passing compilation is not sufficient: run the lifecycle tests against MongoDB and retain the CI run and tested commit SHA.
