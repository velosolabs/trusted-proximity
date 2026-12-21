export interface Contact {
  id: string;
  displayName: string;
  status: ContactStatus;
  createdAt: string;
  updatedAt: string;
}

export type ContactStatus = "pending" | "accepted" | "declined" | "revoked";

export interface ContactInvitation {
  contactId: string;
  fromUserId: string;
  toUserId: string;
  status: ContactStatus;
  createdAt: string;
  expiresAt: string;
}

export interface LocationSample {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude?: number;
  heading?: number;
  speed?: number;
  timestamp: string;
}

export interface SharedLocation {
  contactId: string;
  sample: LocationSample;
  stale: boolean;
}

export interface SharingPreferences {
  enabled: boolean;
  precision: LocationPrecision;
  expiresAt?: string;
}

export type LocationPrecision = "exact" | "approximate" | "city";

export interface ProximityResult {
  contactId: string;
  distanceMeters: number | null;
  bearing: number | null;
  fresh: boolean;
  lastUpdated: string;
}
