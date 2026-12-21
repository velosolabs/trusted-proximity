import type {
  LocationProvider,
  LocationWatchHandle,
  LocationPermissionStatus,
  LocationError,
} from "../location.js";
import type { LocationSample } from "../types.js";

export interface WebGeolocationConfig {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
}

export class WebGeolocationProvider implements LocationProvider {
  private readonly options: PositionOptions;

  constructor(config?: WebGeolocationConfig) {
    this.options = {
      enableHighAccuracy: config?.enableHighAccuracy ?? true,
      timeout: config?.timeout ?? 10_000,
      maximumAge: config?.maximumAge ?? 0,
    };
  }

  async requestPermission(): Promise<LocationPermissionStatus> {
    if (!("geolocation" in navigator)) return "denied";

    try {
      const result = await navigator.permissions.query({
        name: "geolocation",
      });
      return mapPermissionState(result.state);
    } catch {
      return "undetermined";
    }
  }

  async getCurrentLocation(): Promise<LocationSample> {
    return new Promise((resolve, reject) => {
      if (!("geolocation" in navigator)) {
        reject(makeError("position_unavailable", "Geolocation not available"));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => resolve(toSample(pos)),
        (err) => reject(mapGeolocationError(err)),
        this.options,
      );
    });
  }

  watchLocation(
    callback: (sample: LocationSample) => void,
    errorCallback?: (error: LocationError) => void,
  ): LocationWatchHandle {
    const watchId = navigator.geolocation.watchPosition(
      (pos) => callback(toSample(pos)),
      errorCallback
        ? (err) => errorCallback(mapGeolocationError(err))
        : undefined,
      this.options,
    );

    return {
      stop() {
        navigator.geolocation.clearWatch(watchId);
      },
    };
  }
}

function toSample(pos: GeolocationPosition): LocationSample {
  return {
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
    accuracy: pos.coords.accuracy,
    altitude: pos.coords.altitude ?? undefined,
    heading: pos.coords.heading ?? undefined,
    speed: pos.coords.speed ?? undefined,
    timestamp: new Date(pos.timestamp).toISOString(),
  };
}

function mapPermissionState(state: PermissionState): LocationPermissionStatus {
  if (state === "granted") return "granted";
  if (state === "denied") return "denied";
  return "undetermined";
}

function mapGeolocationError(err: GeolocationPositionError): LocationError {
  switch (err.code) {
    case err.PERMISSION_DENIED:
      return makeError("permission_denied", err.message);
    case err.POSITION_UNAVAILABLE:
      return makeError("position_unavailable", err.message);
    case err.TIMEOUT:
      return makeError("timeout", err.message);
    default:
      return makeError("position_unavailable", err.message);
  }
}

function makeError(
  code: LocationError["code"],
  message: string,
): LocationError {
  return { code, message };
}
