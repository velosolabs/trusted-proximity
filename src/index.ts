export { ProximityClient } from "./proximity.js";
export type { ProximityClientConfig } from "./proximity.js";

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
export { isLocationStale, distanceBetween, bearingBetween } from "./location.js";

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
