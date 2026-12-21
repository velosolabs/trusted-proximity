# Data-layer standard — Trusted Proximity

Trusted Proximity follows the [VelosoLabs data-layer standard](https://github.com/velosolabs/velosolabs/blob/main/docs/data-layer-standard.md).

## Architecture

Trusted Proximity is a client-side SDK with optional self-hosted backend
support. It does **not** store data in the VelosoLabs hub database.

| Concern | Store | Notes |
|---------|-------|-------|
| Contact graph, invitations, approvals | Product's own backend DB | Implementer chooses (SQLite, Postgres, etc.) |
| Location samples | On-device only | Never persisted server-side by the SDK |
| Consent/permission state | On-device + product backend | Revocable, opt-in |
| Entitlements (if distributed via VelosoLabs Store) | Hub OIDC | Read-only via `/api/v1/entitlements` |

## Hub integration

- **OIDC/entitlements only** — the SDK authenticates via the hub's OIDC
  provider when the host app uses VelosoLabs accounts. It reads entitlements
  to gate premium features. No writes to the hub DB.
- **No hub tables** — Trusted Proximity does not create, read, or write any
  tables in the `velosolabs` or `mcp_gateway` databases.
- **Platform schema** — if the host app uses VelosoLabs shared memory or
  citation capabilities, those are accessed via the hub's platform schema
  API, not directly by this SDK.

## Compliance

- Location data is privacy-sensitive. The SDK collects only what the user
  consents to share, with the contacts they approve.
- No location data is sent to VelosoLabs infrastructure.
- The host app is responsible for its own data retention and deletion
  policies.
