# @velosolabs/proximity

A free, open-source TypeScript SDK for consent-based location sharing and proximity awareness between trusted contacts.

## Install

```bash
npm install @velosolabs/proximity
```

## Quick start

```typescript
import {
  ProximityClient,
  HttpBackendAdapter,
  ExpoLocationProvider,
} from "@velosolabs/proximity";

const client = new ProximityClient({
  backend: new HttpBackendAdapter({
    baseUrl: "https://your-api.example.com/v1",
    getToken: () => getAuthToken(),
  }),
  locationProvider: new ExpoLocationProvider({
    expoLocation: require("expo-location"),
  }),
});

// Invite a contact
await client.invite("user-id");

// Share your location (checks consent + applies precision coarsening)
await client.shareLocation();

// Find who's nearby
const nearby = await client.getNearbyContacts(5000); // within 5km
```

## Features

- **Consent-first sharing** — location is never published without checking preferences; disabled or expired sessions throw typed errors
- **Precision coarsening** — exact, approximate (~1.1km) or city-level (~111km) precision strips fine-grained data before transmission
- **Location TTL** — expired locations are automatically filtered from results (default 30 min, configurable)
- **Proximity monitoring** — `monitorNearby()` polls with enter/leave/error callbacks for geofence-style notifications
- **Pluggable backends** — `HttpBackendAdapter` for production, `MockBackendAdapter` for testing, or implement `BackendAdapter` yourself
- **Pluggable location** — `ExpoLocationProvider` for React Native, `WebGeolocationProvider` for browsers, or implement `LocationProvider`
- **No vendor lock-in** — bring your own server, your own auth, your own database

## API

### ProximityClient

```typescript
new ProximityClient({
  backend: BackendAdapter,
  locationProvider: LocationProvider,
  staleThresholdMs?: number,   // freshness threshold (default 5 min)
  locationTtlMs?: number,      // hard expiry (default 30 min)
})
```

| Method | Description |
|--------|-------------|
| `getContacts()` | List all contacts |
| `getContact(id)` | Get a single contact |
| `invite(userId)` | Send a contact invitation |
| `respondToInvitation(id, accept)` | Accept or decline |
| `revokeContact(id)` | Remove a contact |
| `shareLocation()` | Publish current location (consent-checked) |
| `getContactLocation(id)` | Get a contact's last location (TTL-enforced) |
| `getNearbyContacts(radiusMeters?)` | Sorted list of nearby contacts |
| `monitorNearby(config)` | Start proximity monitoring |
| `getSharingPreferences()` | Read sharing settings |
| `updateSharingPreferences(prefs)` | Update sharing settings |
| `deleteAllData()` | Delete all user data |

### Utilities

```typescript
import {
  distanceBetween,    // Haversine distance in meters
  bearingBetween,     // Initial bearing in degrees
  isLocationStale,    // Check if a sample exceeds max age
  coarsenLocation,    // Reduce precision by level
} from "@velosolabs/proximity";
```

### Location providers

| Provider | Platform | Import |
|----------|----------|--------|
| `ExpoLocationProvider` | React Native / Expo | `expo-location` peer dependency |
| `WebGeolocationProvider` | Browsers | Uses `navigator.geolocation` |

### Backend adapters

| Adapter | Use case |
|---------|----------|
| `HttpBackendAdapter` | Production — fetch-based with Bearer auth |
| `MockBackendAdapter` | Testing — in-memory with seed helpers |

## Implementing a backend

Implement the `BackendAdapter` interface on your server. The SDK is transport-agnostic — it calls your adapter, which calls your API.

Your server is responsible for authentication, authorization, rate limiting, data retention and encryption at rest.

## Architecture

- **No hub dependency** — the SDK talks only to your backend
- **No background tracking** — foreground location only
- **No movement history** — latest sample only
- **No BLE/UWB** — GPS/Wi-Fi/cellular only

## Development

```bash
npm install
npm run typecheck    # tsc --noEmit
npm test             # vitest run
npm run build        # tsc
```

## Licence

[MIT](LICENSE). Maintained by [Veloso Labs](https://velosolabs.com).
