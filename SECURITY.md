# Security policy

## Project status

Trusted Proximity is in pre-development and has no supported production release. No release should be used for safety-critical or emergency location tracking.

## Privacy requirements

- Consent-based sharing is off by default, explicit, visible and revocable.
- The consuming backend must enforce authentication and authorisation for every sensitive operation, including revocation and expiry.
- Store only the latest authorised location and minimise precision as appropriate.
- No historical movement trails, hidden location collection, unauthorised lookups or location data in logs.
- Do not commit secrets or real personal data. Test with synthetic records.
- External applications remain responsible for their deployment, permissions, storage, notifications and applicable requirements.

## Reporting a vulnerability

Use GitHub's private vulnerability reporting option when available. If it is unavailable, contact the maintainers privately via the contact channel listed on the Veloso Labs website. Do not publish personal data, secrets or reproducible exploit details in a public issue. We will assess reports and coordinate remediation and responsible disclosure.
