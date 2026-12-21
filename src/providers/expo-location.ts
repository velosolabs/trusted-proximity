import type {
  LocationProvider,
  LocationWatchHandle,
  LocationPermissionStatus,
  LocationError,
} from "../location.js";
import type { LocationSample } from "../types.js";

export interface ExpoLocationModule {
  requestForegroundPermissionsAsync(): Promise<{ status: string }>;
  getForegroundPermissionsAsync(): Promise<{ status: string }>;
  getCurrentPositionAsync(options?: {
    accuracy?: number;
    maximumAge?: number;
  }): Promise<ExpoLocationResult>;
  watchPositionAsync(
    options: { accuracy?: number; distanceInterval?: number },
    callback: (location: ExpoLocationResult) => void,
  ): Promise<{ remove(): void }>;
}

interface ExpoLocationResult {
  coords: {
    latitude: number;
    longitude: number;
    accuracy: number | null;
    altitude: number | null;
    heading: number | null;
    speed: number | null;
  };
  timestamp: number;
}

export interface ExpoLocationProviderConfig {
  expoLocation: ExpoLocationModule;
  accuracy?: number;
  distanceInterval?: number;
}

export class ExpoLocationProvider implements LocationProvider {
  private readonly expo: ExpoLocationModule;
  private readonly accuracy: number;
  private readonly distanceInterval: number;

  constructor(config: ExpoLocationProviderConfig) {
    this.expo = config.expoLocation;
    this.accuracy = config.accuracy ?? 4;
    this.distanceInterval = config.distanceInterval ?? 10;
  }

  async requestPermission(): Promise<LocationPermissionStatus> {
    const result = await this.expo.requestForegroundPermissionsAsync();
    return mapPermissionStatus(result.status);
  }

  async getCurrentLocation(): Promise<LocationSample> {
    const perm = await this.expo.getForegroundPermissionsAsync();
    if (perm.status !== "granted") {
      throw makeError("permission_denied", "Location permission not granted");
    }

    const result = await this.expo.getCurrentPositionAsync({
      accuracy: this.accuracy,
    });
    return toSample(result);
  }

  watchLocation(
    callback: (sample: LocationSample) => void,
    errorCallback?: (error: LocationError) => void,
  ): LocationWatchHandle {
    let subscription: { remove(): void } | null = null;
    let stopped = false;

    this.expo
      .watchPositionAsync(
        {
          accuracy: this.accuracy,
          distanceInterval: this.distanceInterval,
        },
        (location) => {
          if (!stopped) {
            callback(toSample(location));
          }
        },
      )
      .then((sub) => {
        if (stopped) {
          sub.remove();
        } else {
          subscription = sub;
        }
      })
      .catch((err: unknown) => {
        if (!stopped && errorCallback) {
          errorCallback(
            makeError(
              "position_unavailable",
              err instanceof Error ? err.message : "Watch failed",
            ),
          );
        }
      });

    return {
      stop() {
        stopped = true;
        subscription?.remove();
      },
    };
  }
}

function toSample(result: ExpoLocationResult): LocationSample {
  return {
    latitude: result.coords.latitude,
    longitude: result.coords.longitude,
    accuracy: result.coords.accuracy ?? 0,
    altitude: result.coords.altitude ?? undefined,
    heading: result.coords.heading ?? undefined,
    speed: result.coords.speed ?? undefined,
    timestamp: new Date(result.timestamp).toISOString(),
  };
}

function mapPermissionStatus(status: string): LocationPermissionStatus {
  if (status === "granted") return "granted";
  if (status === "denied") return "denied";
  return "undetermined";
}

function makeError(
  code: LocationError["code"],
  message: string,
): LocationError {
  return { code, message };
}
