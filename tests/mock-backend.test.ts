import { describe, it, expect } from "vitest";
import { MockBackendAdapter } from "../src/adapters/mock-backend.js";

describe("MockBackendAdapter", () => {
  it("starts with no contacts", async () => {
    const mock = new MockBackendAdapter();
    expect(await mock.getContacts()).toEqual([]);
  });

  it("sends invitation and creates pending contact", async () => {
    const mock = new MockBackendAdapter();
    const inv = await mock.sendInvitation("alice");
    expect(inv.status).toBe("pending");
    expect(inv.toUserId).toBe("alice");

    const contacts = await mock.getContacts();
    expect(contacts).toHaveLength(1);
    expect(contacts[0].status).toBe("pending");
  });

  it("accepts an invitation", async () => {
    const mock = new MockBackendAdapter();
    const inv = await mock.sendInvitation("bob");
    const response = await mock.respondToInvitation(inv.contactId, true);
    expect(response.status).toBe("accepted");

    const contact = await mock.getContact(inv.contactId);
    expect(contact?.status).toBe("accepted");
  });

  it("declines an invitation", async () => {
    const mock = new MockBackendAdapter();
    const inv = await mock.sendInvitation("carol");
    const response = await mock.respondToInvitation(inv.contactId, false);
    expect(response.status).toBe("declined");
  });

  it("revokes a contact", async () => {
    const mock = new MockBackendAdapter();
    const inv = await mock.sendInvitation("dave");
    await mock.revokeContact(inv.contactId);
    const contact = await mock.getContact(inv.contactId);
    expect(contact?.status).toBe("revoked");
  });

  it("returns null for unknown contact", async () => {
    const mock = new MockBackendAdapter();
    expect(await mock.getContact("nonexistent")).toBeNull();
  });

  it("manages sharing preferences", async () => {
    const mock = new MockBackendAdapter();
    const initial = await mock.getSharingPreferences();
    expect(initial.enabled).toBe(true);

    const updated = await mock.updateSharingPreferences({ enabled: false });
    expect(updated.enabled).toBe(false);

    const refetched = await mock.getSharingPreferences();
    expect(refetched.enabled).toBe(false);
  });

  it("seeds contacts and locations", async () => {
    const mock = new MockBackendAdapter();
    mock.seedContact({
      id: "seed-1",
      displayName: "Seeded User",
      status: "accepted",
      createdAt: "2024-01-01T00:00:00Z",
      updatedAt: "2024-01-01T00:00:00Z",
    });
    mock.seedLocation({
      contactId: "seed-1",
      displayName: "Seeded User",
      location: {
        latitude: -33.87,
        longitude: 151.21,
        accuracy: 10,
        timestamp: "2024-01-01T00:00:00Z",
      },
      updatedAt: "2024-01-01T00:00:00Z",
    });

    const contacts = await mock.getContacts();
    expect(contacts).toHaveLength(1);

    const loc = await mock.getSharedLocation("seed-1");
    expect(loc?.location.latitude).toBe(-33.87);
  });

  it("deletes all data", async () => {
    const mock = new MockBackendAdapter();
    await mock.sendInvitation("user1");
    await mock.updateSharingPreferences({ enabled: false });
    await mock.deleteAllData();

    expect(await mock.getContacts()).toEqual([]);
    const prefs = await mock.getSharingPreferences();
    expect(prefs.enabled).toBe(true);
  });
});
