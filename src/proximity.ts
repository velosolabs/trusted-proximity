import type { BackendAdapter } from "./backend.js";
import type { LocationProvider } from "./location.js";
import { distanceBetween, bearingBetween, isLocationStale } from "./location.js";
import type {
  Contact,
  ContactInvitation,
  ProximityResult,
  SharedLocation,
  SharingPreferences,
} from "./types.js";

export interface ProximityClientConfig {
  backend: BackendAdapter;
  locationProvider: LocationProvider;
  staleThresholdMs?: number;
}

const DEFAULT_STALE_MS = 5 * 60 * 1000;

export class ProximityClient {
  private readonly backend: BackendAdapter;
  private readonly location: LocationProvider;
  private readonly staleThresholdMs: number;

  constructor(config: ProximityClientConfig) {
    this.backend = config.backend;
    this.location = config.locationProvider;
    this.staleThresholdMs = config.staleThresholdMs ?? DEFAULT_STALE_MS;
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
    const sample = await this.location.getCurrentLocation();
    return this.backend.publishLocation(sample);
  }

  async getContactLocation(contactId: string): Promise<SharedLocation | null> {
    return this.backend.getSharedLocation(contactId);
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
}
