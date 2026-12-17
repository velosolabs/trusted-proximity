# Trusted Proximity engineering instructions

## Scope

This is a public MIT-licensed SDK. Keep it independent from any mandatory Veloso Labs account or proprietary backend. Do not import private platform source, credentials or configurations. Public examples and tests must use synthetic data.

## Delivery principles

- Keep the MVP simple; follow ROADMAP.md.
- Prefer existing native GPS/Wi-Fi/cellular location services. No continuous background tracking, BLE/UWB, movement history, custom routing, AI or microservices in the MVP.
- Keep authentication and backend transport configurable. Do not hard-code a production endpoint or shared credentials.
- Consent is off by default; enforce privacy controls on the backend contract and fail closed for stale or revoked data.
- Do not request location permissions in an application that does not enable the capability.
- Make claims only when backed by actual implementation or test results.
- Write automated tests alongside code; distinguish coding, configuration/release and owner manual device testing.
- Keep the README, API contract, examples and release notes accurate.
- Do not publish an npm package or a production release until the release gates are met and the maintainer approves.
