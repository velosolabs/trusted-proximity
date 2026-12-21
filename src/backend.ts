import type {
  Contact,
  ContactInvitation,
  LocationSample,
  SharedLocation,
  SharingPreferences,
} from "./types.js";

export interface BackendAdapter {
  getContacts(): Promise<Contact[]>;
  getContact(contactId: string): Promise<Contact | null>;
  sendInvitation(toUserId: string): Promise<ContactInvitation>;
  respondToInvitation(
    contactId: string,
    accept: boolean,
  ): Promise<ContactInvitation>;
  revokeContact(contactId: string): Promise<void>;

  publishLocation(sample: LocationSample): Promise<void>;
  getSharedLocation(contactId: string): Promise<SharedLocation | null>;
  getSharedLocations(): Promise<SharedLocation[]>;

  getSharingPreferences(): Promise<SharingPreferences>;
  updateSharingPreferences(prefs: Partial<SharingPreferences>): Promise<SharingPreferences>;

  deleteAllData(): Promise<void>;
}

export interface BackendConfig {
  baseUrl: string;
  getToken: () => Promise<string>;
  timeout?: number;
}

export function validateBackendConfig(config: BackendConfig): void {
  if (!config.baseUrl) {
    throw new Error("baseUrl is required");
  }
  if (typeof config.getToken !== "function") {
    throw new Error("getToken must be a function returning a Promise<string>");
  }
  try {
    new URL(config.baseUrl);
  } catch {
    throw new Error(`Invalid baseUrl: ${config.baseUrl}`);
  }
}
