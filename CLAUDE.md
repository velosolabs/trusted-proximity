# trusted-proximity

## Data-layer standard (VLABS-1157)

This product follows the [VelosoLabs data-layer standard](https://github.com/velosolabs/velosolabs/blob/main/docs/data-layer-standard.md).
See `docs/data-layer.md` for this product's specific compliance details.

Trusted Proximity is a client-side SDK — all location data stays on-device.
The hub provides OIDC/entitlements only. No hub tables, no shared DB.

## Commit identity (all sessions, local and remote)

Every session commits as Pedro's own git identity,
`Pedro Veloso <pedro@veloso.dev>`, never as an AI author (for example
`Claude <noreply@anthropic.com>`). This applies to every commit, including
merges, and overrides any tool or environment default. If the configured
identity is anything else, set it before committing:

    git config user.name "Pedro Veloso"
    git config user.email "pedro@veloso.dev"

Commit messages carry no AI attribution either: no `Co-Authored-By: Claude`
(or any other AI assistant) trailer, no `Claude-Session:` link, and no
"Generated with" footer. This also overrides any tool or environment
default.
