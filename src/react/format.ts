import type { FreshnessLevel } from "./types.js";

export function formatDistance(meters: number | null): string {
  if (meters === null) return "Unknown";
  if (meters < 100) return `${meters} m`;
  if (meters < 1000) return `${Math.round(meters / 10) * 10} m`;
  if (meters < 10_000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.round(meters / 1000)} km`;
}

export function formatLastUpdated(timestamp: string): string {
  const ts = new Date(timestamp).getTime();
  if (!Number.isFinite(ts)) return "Unknown";
  const age = Date.now() - ts;
  if (age < 0) return "just now";
  const seconds = Math.floor(age / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function getFreshnessLevel(
  lastUpdated: string | null,
  staleThresholdMs: number,
  offlineThresholdMs: number,
): FreshnessLevel {
  if (!lastUpdated) return "offline";
  const ts = new Date(lastUpdated).getTime();
  if (!Number.isFinite(ts)) return "offline";
  const age = Date.now() - ts;
  if (age < 0) return "offline";
  if (age < staleThresholdMs / 2) return "live";
  if (age < staleThresholdMs) return "recent";
  if (age < offlineThresholdMs) return "stale";
  return "offline";
}

export function bearingToCardinal(degrees: number | null): string {
  if (degrees === null) return "";
  const cardinals = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const index = Math.round(((degrees % 360) + 360) % 360 / 45) % 8;
  return cardinals[index] ?? "N";
}
