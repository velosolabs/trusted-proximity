# Roadmap

All milestones below are planned, not completed.

1. Public SDK foundation: TypeScript package, documented backend and transport contract, tests and reproducible CI.
2. Native mobile location: foreground acquisition, permission handling, privacy-first defaults and error states.
3. Trusted contacts and consent: invitation, approval, removal, revocation, authorised reads and the latest location only.
4. Proximity experience: approximate distance, freshness, eligible nearby notifications, map and external navigation.
5. Pilot and example: validate React Native/Expo integration, capability opt-in, disabled-build permissions and independently configurable backend.
6. Public release: publish versioned package after validation, documentation, examples and changelog.

## Release gates

- Automated tests cover permission denial, revoked and expired consent, stale/offline samples, unauthorised requests and invalid inputs.
- A standalone example works without a Veloso Labs account.
- No real location records, secrets, identifiers or production credentials are included in tests or examples.
- Dependencies and licence compatibility are checked.
- Native application install/upgrade and owner device acceptance are verified separately from implementation.
- No package is published until the code is validated.

## Non-goals

No BLE/UWB, continuous background tracking, history, custom navigation, AI, new microservices or paid infrastructure dependency in the MVP.
