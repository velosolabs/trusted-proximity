# Veloso Labs Trusted Proximity

A free, open-source SDK for consent-based location sharing and proximity awareness between trusted contacts in mobile applications.

**Status:** Pre-development. No SDK release or npm package is available yet.

## Goals

- Develop the capability once and let anyone integrate it into their own applications.
- Use native device location services, initially targeting TypeScript, React Native and Expo.
- Keep location sharing opt-in, revocable and limited to authorised contacts.
- Make the SDK independent of any mandatory hosted service or vendor account.

## Planned MVP

- Trusted contact invitations and approvals.
- Location sharing controls and native permissions.
- Approximate distance, location freshness and contact map.
- Nearby notifications using fresh, authorised location samples.
- External navigation integration.

No movement history, continuous background tracking, Bluetooth/UWB proximity, AI or custom routing is planned for the MVP. Nearby alerts are opportunistic and cannot be guaranteed when apps are closed or data is stale.

## Integration model

The SDK will expose documented interfaces for authentication, a configurable backend/transport, location acquisition and optional UI integration. Developers will be able to use their own backend and accounts. An example application will demonstrate the integration contract using test data; production deployments must implement server-side authorisation, revocation, expiry, rate limits and data protection.

The intended package name is `@velosolabs/proximity`, subject to availability. This repository is the source of truth; do not install an unverified similarly named package.

See [ROADMAP.md](ROADMAP.md), [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## Licence

[MIT](LICENSE). Free for personal and commercial use, subject to the licence terms. The licence applies to this SDK; it is not an entitlement to third-party hosting, infrastructure or a managed service.

Maintained by [Veloso Labs](https://velosolabs.com).
