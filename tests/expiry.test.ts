import { describe, it, expect, vi } from "vitest";
import { ProximityClient } from "../src/proximity.js";
import type { BackendAdapter } from "../src/backend.js";
import type { LocationProvider } from "../src/location.js";
import type { LocationSample, SharedLocation } from "../src/types.js";

function makeSample(
  lat: number,
  lon: number,
  ageMs = 0,
): LocationSample {
  return {
    latitude: lat,
    longitude: lon,
    accuracy: 10,
    timestamp: new Date(Date.now() - ageMs).toISOString(),
  };
}

function mockBackend(overrides: Partial<BackendAdapter> = {}): BackendAdapter {
  return {
    getContacts: vi.fn().mockResolvedValue([]),
    getContact: vi.fn().mockResolvedValue(null),
    sendInvitation: vi.fn(),
    respondToInvitation: vi.fn(),
    revokeContact: vi.fn(),
    publishLocation: vi.fn().mockResolvedValue(undefined),
    getSharedLocation: vi.fn().mockResolvedValue(null),
    getSharedLocations: vi.fn().mockResolvedValue([]),
    getSharingPreferences: vi.fn().mockResolvedValue({
      enabled: true,
      precision: "exact",
    }),
    updateSharingPreferences: vi.fn(),
    deleteAllData: vi.fn(),
    ...overrides,
  };
}

function mockLocationProvider(sample?: LocationSample): LocationProvider {
  return {
    requestPermission: vi.fn().mockResolvedValue("granted"),
    getCurrentLocation: vi
      .fn()
      .mockResolvedValue(sample ?? makeSample(0, 0)),
    watchLocation: vi.fn().mockReturnValue({ stop: vi.fn() }),
  };
}

describe("location expiry (TTL)", () => {
  it("getContactLocation returns null for expired locations", async () => {
    const expiredLocation: SharedLocation = {
      contactId: "c1",
      sample: makeSample(1, 2, 60 * 60 * 1000),
      stale: true,
    };
    const backend = mockBackend({
      getSharedLocation: vi.fn().mockResolvedValue(expiredLocation),
    });
    const client = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(),
      locationTtlMs: 30 * 60 * 1000,
    });

    const result = await client.getContactLocation("c1");
    expect(result).toBeNull();
  });

  it("getContactLocation returns fresh locations", async () => {
    const freshLocation: SharedLocation = {
      contactId: "c1",
      sample: makeSample(1, 2, 1000),
      stale: false,
    };
    const backend = mockBackend({
      getSharedLocation: vi.fn().mockResolvedValue(freshLocation),
    });
    const client = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(),
      locationTtlMs: 30 * 60 * 1000,
    });

    const result = await client.getContactLocation("c1");
    expect(result).toEqual(freshLocation);
  });

  it("getContactLocation returns null when backend returns null", async () => {
    const client = new ProximityClient({
      backend: mockBackend(),
      locationProvider: mockLocationProvider(),
    });
    const result = await client.getContactLocation("nonexistent");
    expect(result).toBeNull();
  });

  it("getNearbyContacts excludes expired locations", async () => {
    const myLocation = makeSample(0, 0);
    const shared: SharedLocation[] = [
      {
        contactId: "fresh",
        sample: makeSample(0.001, 0, 1000),
        stale: false,
      },
      {
        contactId: "expired",
        sample: makeSample(0.002, 0, 60 * 60 * 1000),
        stale: true,
      },
    ];

    const backend = mockBackend({
      getSharedLocations: vi.fn().mockResolvedValue(shared),
    });
    const client = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(myLocation),
      locationTtlMs: 30 * 60 * 1000,
    });

    const results = await client.getNearbyContacts();
    expect(results).toHaveLength(1);
    expect(results[0]!.contactId).toBe("fresh");
  });

  it("custom TTL is respected", async () => {
    const locationJustOver5Min: SharedLocation = {
      contactId: "c1",
      sample: makeSample(1, 2, 6 * 60 * 1000),
      stale: false,
    };
    const backend = mockBackend({
      getSharedLocation: vi.fn().mockResolvedValue(locationJustOver5Min),
    });

    const shortTtl = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(),
      locationTtlMs: 5 * 60 * 1000,
    });
    expect(await shortTtl.getContactLocation("c1")).toBeNull();

    const longTtl = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(),
      locationTtlMs: 10 * 60 * 1000,
    });
    expect(await longTtl.getContactLocation("c1")).not.toBeNull();
  });

  it("default TTL is 30 minutes", async () => {
    const location29Min: SharedLocation = {
      contactId: "c1",
      sample: makeSample(1, 2, 29 * 60 * 1000),
      stale: false,
    };
    const location31Min: SharedLocation = {
      contactId: "c2",
      sample: makeSample(1, 2, 31 * 60 * 1000),
      stale: true,
    };

    const backend29 = mockBackend({
      getSharedLocation: vi.fn().mockResolvedValue(location29Min),
    });
    const client29 = new ProximityClient({
      backend: backend29,
      locationProvider: mockLocationProvider(),
    });
    expect(await client29.getContactLocation("c1")).not.toBeNull();

    const backend31 = mockBackend({
      getSharedLocation: vi.fn().mockResolvedValue(location31Min),
    });
    const client31 = new ProximityClient({
      backend: backend31,
      locationProvider: mockLocationProvider(),
    });
    expect(await client31.getContactLocation("c2")).toBeNull();
  });
});
