import type { BackendAdapter } from "./backend.js";
import type { LocationProvider } from "./location.js";
import { distanceBetween, bearingBetween, isLocationStale, coarsenLocation } from "./location.js";
import type {
  Contact,
  ContactInvitation,
  ProximityResult,
  SharedLocation,
  SharingPreferences,
} from "./types.js";

export interface ProximityMonitorConfig {
  radiusMeters: number;
  intervalMs?: number;
  onEnter?: (result: ProximityResult) => void;
  onLeave?: (contactId: string) => void;
  onError?: (error: Error) => void;
}

export interface ProximityMonitorHandle {
  stop(): void;
}

export interface ProximityClientConfig {
  backend: BackendAdapter;
  locationProvider: LocationProvider;
  staleThresholdMs?: number;
  locationTtlMs?: number;
}

const DEFAULT_STALE_MS = 5 * 60 * 1000;
const DEFAULT_TTL_MS = 30 * 60 * 1000;

export class ProximityClient {
  private readonly backend: BackendAdapter;
  private readonly location: LocationProvider;
  private readonly staleThresholdMs: number;
  private readonly locationTtlMs: number;

  constructor(config: ProximityClientConfig) {
    this.backend = config.backend;
    this.location = config.locationProvider;
    this.staleThresholdMs = config.staleThresholdMs ?? DEFAULT_STALE_MS;
    this.locationTtlMs = config.locationTtlMs ?? DEFAULT_TTL_MS;
  }

  async getContacts(): Promise<Contact[]> {
    return this.backend.getContacts();
  }

  async getContact(contactId: string): Promise<Contact | null> {
    return this.backend.getContact(contactId);
  }

  async invite(toUserId: string): Promise<ContactInvitation> {
    return this.backend.sendInvitation(toUserId);
  }

  async respondToInvitation(
    contactId: string,
    accept: boolean,
  ): Promise<ContactInvitation> {
    return this.backend.respondToInvitation(contactId, accept);
  }

  async revokeContact(contactId: string): Promise<void> {
    return this.backend.revokeContact(contactId);
  }

  async shareLocation(): Promise<void> {
    const prefs = await this.backend.getSharingPreferences();
    if (!prefs.enabled) {
      throw new SharingDisabledError();
    }
    if (prefs.expiresAt && new Date(prefs.expiresAt).getTime() < Date.now()) {
      throw new SharingExpiredError();
    }

    const sample = await this.location.getCurrentLocation();
    const coarsened = coarsenLocation(sample, prefs.precision);
    return this.backend.publishLocation(coarsened);
  }

  async getContactLocation(contactId: string): Promise<SharedLocation | null> {
    const loc = await this.backend.getSharedLocation(contactId);
    if (!loc) return null;
    if (isLocationStale(loc.sample, this.locationTtlMs)) return null;
    return loc;
  }

  async getNearbyContacts(
    radiusMeters?: number,
  ): Promise<ProximityResult[]> {
    const [myLocation, shared] = await Promise.all([
      this.location.getCurrentLocation(),
      this.backend.getSharedLocations(),
    ]);

    const results: ProximityResult[] = [];
    for (const loc of shared) {
      if (isLocationStale(loc.sample, this.locationTtlMs)) continue;
      const dist = distanceBetween(myLocation, loc.sample);
      if (radiusMeters !== undefined && dist > radiusMeters) continue;

      results.push({
        contactId: loc.contactId,
        distanceMeters: Math.round(dist),
        bearing: Math.round(bearingBetween(myLocation, loc.sample)),
        fresh: !isLocationStale(loc.sample, this.staleThresholdMs),
        lastUpdated: loc.sample.timestamp,
      });
    }

    results.sort((a, b) => (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity));
    return results;
  }

  async getSharingPreferences(): Promise<SharingPreferences> {
    return this.backend.getSharingPreferences();
  }

  async updateSharingPreferences(
    prefs: Partial<SharingPreferences>,
  ): Promise<SharingPreferences> {
    return this.backend.updateSharingPreferences(prefs);
  }

  async deleteAllData(): Promise<void> {
    return this.backend.deleteAllData();
  }

  monitorNearby(config: ProximityMonitorConfig): ProximityMonitorHandle {
    const nearbySet = new Set<string>();
    let stopped = false;
    let timer: ReturnType<typeof setInterval> | null = null;

    const check = async () => {
      if (stopped) return;
      try {
        const results = await this.getNearbyContacts(config.radiusMeters);
        const currentIds = new Set(results.map((r) => r.contactId));

        for (const r of results) {
          if (!nearbySet.has(r.contactId)) {
            nearbySet.add(r.contactId);
            config.onEnter?.(r);
          }
        }

        for (const id of nearbySet) {
          if (!currentIds.has(id)) {
            nearbySet.delete(id);
            config.onLeave?.(id);
          }
        }
      } catch (err) {
        config.onError?.(
          err instanceof Error ? err : new Error(String(err)),
        );
      }
    };

    check();
    timer = setInterval(check, config.intervalMs ?? 30_000);

    return {
      stop() {
        stopped = true;
        if (timer !== null) clearInterval(timer);
      },
    };
  }
}

export class SharingDisabledError extends Error {
  constructor() {
    super("Location sharing is disabled");
    this.name = "SharingDisabledError";
  }
}

export class SharingExpiredError extends Error {
  constructor() {
    super("Location sharing session has expired");
    this.name = "SharingExpiredError";
  }
}
