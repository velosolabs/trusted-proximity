import type { LocationSample } from "./types.js";

export interface LocationProvider {
  requestPermission(): Promise<LocationPermissionStatus>;
  getCurrentLocation(): Promise<LocationSample>;
  watchLocation(
    callback: (sample: LocationSample) => void,
    errorCallback?: (error: LocationError) => void,
  ): LocationWatchHandle;
}

export interface LocationWatchHandle {
  stop(): void;
}

export type LocationPermissionStatus = "granted" | "denied" | "undetermined";

export interface LocationError {
  code: LocationErrorCode;
  message: string;
}

export type LocationErrorCode =
  | "permission_denied"
  | "position_unavailable"
  | "timeout";

export function isLocationStale(
  sample: LocationSample,
  maxAgeMs: number,
): boolean {
  const ts = new Date(sample.timestamp).getTime();
  if (!Number.isFinite(ts)) return true;
  const age = Date.now() - ts;
  if (age < 0) return true;
  return age > maxAgeMs;
}

export function distanceBetween(
  a: LocationSample,
  b: LocationSample,
): number {
  const R = 6_371_000;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const sinHalfDLat = Math.sin(dLat / 2);
  const sinHalfDLon = Math.sin(dLon / 2);
  const h =
    sinHalfDLat * sinHalfDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinHalfDLon * sinHalfDLon;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function bearingBetween(
  from: LocationSample,
  to: LocationSample,
): number {
  const lat1 = toRad(from.latitude);
  const lat2 = toRad(to.latitude);
  const dLon = toRad(to.longitude - from.longitude);

  const y = Math.sin(dLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return ((toDeg(Math.atan2(y, x)) % 360) + 360) % 360;
}

import type { LocationPrecision } from "./types.js";

export function coarsenLocation(
  sample: LocationSample,
  precision: LocationPrecision,
): LocationSample {
  if (precision === "exact") return sample;

  const decimals = precision === "approximate" ? 2 : 0;
  const factor = 10 ** decimals;

  return {
    latitude: Math.round(sample.latitude * factor) / factor,
    longitude: Math.round(sample.longitude * factor) / factor,
    accuracy: precision === "approximate" ? Math.max(sample.accuracy, 1100) : Math.max(sample.accuracy, 111_000),
    timestamp: sample.timestamp,
  };
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}
