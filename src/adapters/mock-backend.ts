import type { BackendAdapter } from "../backend.js";
import type {
  Contact,
  ContactInvitation,
  LocationSample,
  SharedLocation,
  SharingPreferences,
} from "../types.js";

export class MockBackendAdapter implements BackendAdapter {
  private contacts = new Map<string, Contact>();
  private locations = new Map<string, SharedLocation>();
  private preferences: SharingPreferences = {
    enabled: true,
    precision: "exact",
  };
  private nextId = 1;

  async getContacts(): Promise<Contact[]> {
    return [...this.contacts.values()];
  }

  async getContact(contactId: string): Promise<Contact | null> {
    return this.contacts.get(contactId) ?? null;
  }

  async sendInvitation(toUserId: string): Promise<ContactInvitation> {
    const id = `mock-${this.nextId++}`;
    const now = new Date().toISOString();
    const contact: Contact = {
      id,
      displayName: toUserId,
      status: "pending",
      createdAt: now,
      updatedAt: now,
    };
    this.contacts.set(id, contact);

    return {
      contactId: id,
      fromUserId: "mock-self",
      toUserId,
      status: "pending",
      createdAt: now,
      expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    };
  }

  async respondToInvitation(
    contactId: string,
    accept: boolean,
  ): Promise<ContactInvitation> {
    const contact = this.contacts.get(contactId);
    if (!contact) throw new Error(`Contact ${contactId} not found`);

    const newStatus = accept ? "accepted" : "declined";
    contact.status = newStatus;
    contact.updatedAt = new Date().toISOString();

    return {
      contactId,
      fromUserId: contact.displayName,
      toUserId: "mock-self",
      status: newStatus,
      createdAt: contact.createdAt,
      expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    };
  }

  async revokeContact(contactId: string): Promise<void> {
    const contact = this.contacts.get(contactId);
    if (contact) {
      contact.status = "revoked";
      contact.updatedAt = new Date().toISOString();
    }
    this.locations.delete(contactId);
  }

  async publishLocation(_sample: LocationSample): Promise<void> {
    // Mock: no-op, location stays local
  }

  async getSharedLocation(contactId: string): Promise<SharedLocation | null> {
    return this.locations.get(contactId) ?? null;
  }

  async getSharedLocations(): Promise<SharedLocation[]> {
    return [...this.locations.values()];
  }

  async getSharingPreferences(): Promise<SharingPreferences> {
    return { ...this.preferences };
  }

  async updateSharingPreferences(
    prefs: Partial<SharingPreferences>,
  ): Promise<SharingPreferences> {
    Object.assign(this.preferences, prefs);
    return { ...this.preferences };
  }

  async deleteAllData(): Promise<void> {
    this.contacts.clear();
    this.locations.clear();
    this.preferences = { enabled: true, precision: "exact" };
  }

  seedContact(contact: Contact): void {
    this.contacts.set(contact.id, contact);
  }

  seedLocation(location: SharedLocation): void {
    this.locations.set(location.contactId, location);
  }
}
