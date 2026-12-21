export { ProximityClient, SharingDisabledError, SharingExpiredError } from "./proximity.js";
export type {
  ProximityClientConfig,
  ProximityMonitorConfig,
  ProximityMonitorHandle,
} from "./proximity.js";

export type {
  BackendAdapter,
  BackendConfig,
} from "./backend.js";
export { validateBackendConfig } from "./backend.js";

export type {
  LocationProvider,
  LocationWatchHandle,
  LocationPermissionStatus,
  LocationError,
  LocationErrorCode,
} from "./location.js";
export { isLocationStale, distanceBetween, bearingBetween, coarsenLocation } from "./location.js";

export type {
  Contact,
  ContactStatus,
  ContactInvitation,
  LocationSample,
  SharedLocation,
  SharingPreferences,
  LocationPrecision,
  ProximityResult,
} from "./types.js";

export { ExpoLocationProvider } from "./providers/expo-location.js";
export type {
  ExpoLocationModule,
  ExpoLocationProviderConfig,
} from "./providers/expo-location.js";

export { WebGeolocationProvider } from "./providers/web-geolocation.js";
export type { WebGeolocationConfig } from "./providers/web-geolocation.js";

export { HttpBackendAdapter, HttpError } from "./adapters/http-backend.js";
export { MockBackendAdapter } from "./adapters/mock-backend.js";
