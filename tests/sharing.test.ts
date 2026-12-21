import { describe, it, expect, vi } from "vitest";
import {
  ProximityClient,
  SharingDisabledError,
  SharingExpiredError,
} from "../src/proximity.js";
import { coarsenLocation } from "../src/location.js";
import type { BackendAdapter } from "../src/backend.js";
import type { LocationProvider } from "../src/location.js";
import type { LocationSample } from "../src/types.js";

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
      status: "accepted",
      fromUserId: "them",
      toUserId: "me",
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

function mockLocationProvider(sample?: LocationSample): LocationProvider {
  return {
    requestPermission: vi.fn().mockResolvedValue("granted"),
    getCurrentLocation: vi
      .fn()
      .mockResolvedValue(sample ?? makeSample(-33.8688, 151.2093)),
    watchLocation: vi.fn().mockReturnValue({ stop: vi.fn() }),
  };
}

describe("coarsenLocation", () => {
  const precise: LocationSample = {
    latitude: -33.868832,
    longitude: 151.209296,
    accuracy: 5,
    altitude: 42,
    heading: 90,
    speed: 1.5,
    timestamp: "2024-01-01T00:00:00Z",
  };

  it("returns exact sample unchanged", () => {
    const result = coarsenLocation(precise, "exact");
    expect(result).toBe(precise);
  });

  it("rounds to 2 decimal places for approximate", () => {
    const result = coarsenLocation(precise, "approximate");
    expect(result.latitude).toBe(-33.87);
    expect(result.longitude).toBe(151.21);
    expect(result.accuracy).toBeGreaterThanOrEqual(1100);
    expect(result.altitude).toBeUndefined();
    expect(result.heading).toBeUndefined();
    expect(result.speed).toBeUndefined();
    expect(result.timestamp).toBe(precise.timestamp);
  });

  it("rounds to whole degrees for city", () => {
    const result = coarsenLocation(precise, "city");
    expect(result.latitude).toBe(-34);
    expect(result.longitude).toBe(151);
    expect(result.accuracy).toBeGreaterThanOrEqual(111_000);
  });

  it("preserves accuracy when already coarser", () => {
    const coarse = { ...precise, accuracy: 5000 };
    const result = coarsenLocation(coarse, "approximate");
    expect(result.accuracy).toBe(5000);
  });
});

describe("consent-controlled sharing", () => {
  it("publishes coarsened location when precision is approximate", async () => {
    const sample = makeSample(-33.868832, 151.209296);
    const backend = mockBackend({
      getSharingPreferences: vi.fn().mockResolvedValue({
        enabled: true,
        precision: "approximate",
      }),
    });
    const client = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(sample),
    });

    await client.shareLocation();
    const published = vi.mocked(backend.publishLocation).mock.calls[0]![0];
    expect(published.latitude).toBe(-33.87);
    expect(published.longitude).toBe(151.21);
    expect(published.accuracy).toBeGreaterThanOrEqual(1100);
  });

  it("publishes exact location when precision is exact", async () => {
    const sample = makeSample(-33.868832, 151.209296);
    const backend = mockBackend({
      getSharingPreferences: vi.fn().mockResolvedValue({
        enabled: true,
        precision: "exact",
      }),
    });
    const client = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(sample),
    });

    await client.shareLocation();
    const published = vi.mocked(backend.publishLocation).mock.calls[0]![0];
    expect(published.latitude).toBe(-33.868832);
    expect(published.longitude).toBe(151.209296);
  });

  it("throws SharingDisabledError when sharing is off", async () => {
    const backend = mockBackend({
      getSharingPreferences: vi.fn().mockResolvedValue({
        enabled: false,
        precision: "exact",
      }),
    });
    const client = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(),
    });

    await expect(client.shareLocation()).rejects.toThrow(SharingDisabledError);
    expect(backend.publishLocation).not.toHaveBeenCalled();
  });

  it("throws SharingExpiredError when session expired", async () => {
    const backend = mockBackend({
      getSharingPreferences: vi.fn().mockResolvedValue({
        enabled: true,
        precision: "exact",
        expiresAt: new Date(Date.now() - 60_000).toISOString(),
      }),
    });
    const client = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(),
    });

    await expect(client.shareLocation()).rejects.toThrow(SharingExpiredError);
    expect(backend.publishLocation).not.toHaveBeenCalled();
  });

  it("allows sharing when expiry is in the future", async () => {
    const backend = mockBackend({
      getSharingPreferences: vi.fn().mockResolvedValue({
        enabled: true,
        precision: "exact",
        expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
      }),
    });
    const client = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(),
    });

    await client.shareLocation();
    expect(backend.publishLocation).toHaveBeenCalledOnce();
  });

  it("does not fetch location when sharing is disabled", async () => {
    const locationProvider = mockLocationProvider();
    const backend = mockBackend({
      getSharingPreferences: vi.fn().mockResolvedValue({
        enabled: false,
        precision: "exact",
      }),
    });
    const client = new ProximityClient({ backend, locationProvider });

    await expect(client.shareLocation()).rejects.toThrow(SharingDisabledError);
    expect(locationProvider.getCurrentLocation).not.toHaveBeenCalled();
  });
});
