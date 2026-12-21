import { describe, it, expect, vi } from "vitest";
import { ProximityClient } from "../src/proximity.js";
import type { BackendAdapter } from "../src/backend.js";
import type { LocationProvider } from "../src/location.js";
import type { LocationSample, SharedLocation, Contact } from "../src/types.js";

function makeSample(lat: number, lon: number): LocationSample {
  return {
    latitude: lat,
    longitude: lon,
    accuracy: 10,
    timestamp: new Date().toISOString(),
  };
}

function mockBackend(overrides: Partial<BackendAdapter> = {}): BackendAdapter {
  return {
    getContacts: vi.fn().mockResolvedValue([]),
    getContact: vi.fn().mockResolvedValue(null),
    sendInvitation: vi.fn().mockResolvedValue({
      contactId: "c1",
      fromUserId: "me",
      toUserId: "them",
      status: "pending",
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
    }),
    respondToInvitation: vi.fn().mockResolvedValue({
      contactId: "c1",
      fromUserId: "them",
      toUserId: "me",
      status: "accepted",
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
    }),
    revokeContact: vi.fn().mockResolvedValue(undefined),
    publishLocation: vi.fn().mockResolvedValue(undefined),
    getSharedLocation: vi.fn().mockResolvedValue(null),
    getSharedLocations: vi.fn().mockResolvedValue([]),
    getSharingPreferences: vi.fn().mockResolvedValue({
      enabled: true,
      precision: "exact",
    }),
    updateSharingPreferences: vi.fn().mockResolvedValue({
      enabled: true,
      precision: "approximate",
    }),
    deleteAllData: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function mockLocationProvider(
  sample?: LocationSample,
): LocationProvider {
  return {
    requestPermission: vi.fn().mockResolvedValue("granted"),
    getCurrentLocation: vi.fn().mockResolvedValue(
      sample ?? makeSample(-33.8688, 151.2093),
    ),
    watchLocation: vi.fn().mockReturnValue({ stop: vi.fn() }),
  };
}

describe("ProximityClient", () => {
  it("fetches contacts from backend", async () => {
    const contacts: Contact[] = [
      {
        id: "c1",
        displayName: "Alice",
        status: "accepted",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    const backend = mockBackend({ getContacts: vi.fn().mockResolvedValue(contacts) });
    const client = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(),
    });

    const result = await client.getContacts();
    expect(result).toEqual(contacts);
    expect(backend.getContacts).toHaveBeenCalledOnce();
  });

  it("sends an invitation", async () => {
    const backend = mockBackend();
    const client = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(),
    });

    const inv = await client.invite("user-2");
    expect(inv.status).toBe("pending");
    expect(backend.sendInvitation).toHaveBeenCalledWith("user-2");
  });

  it("shares current location", async () => {
    const sample = makeSample(-33.87, 151.21);
    const backend = mockBackend();
    const locationProvider = mockLocationProvider(sample);
    const client = new ProximityClient({ backend, locationProvider });

    await client.shareLocation();
    expect(locationProvider.getCurrentLocation).toHaveBeenCalledOnce();
    expect(backend.publishLocation).toHaveBeenCalledWith(sample);
  });

  it("computes nearby contacts sorted by distance", async () => {
    const myLocation = makeSample(-33.8688, 151.2093);
    const nearby: SharedLocation[] = [
      {
        contactId: "far",
        sample: makeSample(-33.9, 151.3),
        stale: false,
      },
      {
        contactId: "close",
        sample: makeSample(-33.869, 151.21),
        stale: false,
      },
    ];

    const backend = mockBackend({
      getSharedLocations: vi.fn().mockResolvedValue(nearby),
    });
    const client = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(myLocation),
    });

    const results = await client.getNearbyContacts();
    expect(results).toHaveLength(2);
    expect(results[0]!.contactId).toBe("close");
    expect(results[1]!.contactId).toBe("far");
    expect(results[0]!.distanceMeters).toBeLessThan(results[1]!.distanceMeters!);
  });

  it("filters by radius", async () => {
    const myLocation = makeSample(0, 0);
    const shared: SharedLocation[] = [
      {
        contactId: "near",
        sample: makeSample(0.001, 0),
        stale: false,
      },
      {
        contactId: "far",
        sample: makeSample(10, 0),
        stale: false,
      },
    ];

    const backend = mockBackend({
      getSharedLocations: vi.fn().mockResolvedValue(shared),
    });
    const client = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(myLocation),
    });

    const results = await client.getNearbyContacts(1_000);
    expect(results).toHaveLength(1);
    expect(results[0]!.contactId).toBe("near");
  });

  it("marks stale locations", async () => {
    const myLocation = makeSample(0, 0);
    const oldTimestamp = new Date(Date.now() - 600_000).toISOString();
    const shared: SharedLocation[] = [
      {
        contactId: "stale-contact",
        sample: { ...makeSample(0.001, 0), timestamp: oldTimestamp },
        stale: false,
      },
    ];

    const backend = mockBackend({
      getSharedLocations: vi.fn().mockResolvedValue(shared),
    });
    const client = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(myLocation),
      staleThresholdMs: 300_000,
    });

    const results = await client.getNearbyContacts();
    expect(results[0]!.fresh).toBe(false);
  });

  it("deletes all data", async () => {
    const backend = mockBackend();
    const client = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(),
    });

    await client.deleteAllData();
    expect(backend.deleteAllData).toHaveBeenCalledOnce();
  });
});
