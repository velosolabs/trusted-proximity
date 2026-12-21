import { describe, it, expect, vi, afterEach } from "vitest";
import { ProximityClient } from "../src/proximity.js";
import type { BackendAdapter } from "../src/backend.js";
import type { LocationProvider } from "../src/location.js";
import type { LocationSample, SharedLocation } from "../src/types.js";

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

afterEach(() => {
  vi.useRealTimers();
});

describe("monitorNearby", () => {
  it("calls onEnter when a contact comes within radius", async () => {
    vi.useFakeTimers();
    const nearby: SharedLocation[] = [
      { contactId: "c1", sample: makeSample(0.0001, 0), stale: false },
    ];
    const backend = mockBackend({
      getSharedLocations: vi.fn().mockResolvedValue(nearby),
    });
    const onEnter = vi.fn();
    const client = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(),
    });

    const handle = client.monitorNearby({
      radiusMeters: 1000,
      intervalMs: 5000,
      onEnter,
    });

    await vi.advanceTimersByTimeAsync(0);
    expect(onEnter).toHaveBeenCalledOnce();
    expect(onEnter).toHaveBeenCalledWith(
      expect.objectContaining({ contactId: "c1" }),
    );
    handle.stop();
  });

  it("does not re-fire onEnter for contacts already nearby", async () => {
    vi.useFakeTimers();
    const nearby: SharedLocation[] = [
      { contactId: "c1", sample: makeSample(0.0001, 0), stale: false },
    ];
    const backend = mockBackend({
      getSharedLocations: vi.fn().mockResolvedValue(nearby),
    });
    const onEnter = vi.fn();
    const client = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(),
    });

    const handle = client.monitorNearby({
      radiusMeters: 1000,
      intervalMs: 1000,
      onEnter,
    });

    await vi.advanceTimersByTimeAsync(0);
    expect(onEnter).toHaveBeenCalledOnce();

    await vi.advanceTimersByTimeAsync(1000);
    expect(onEnter).toHaveBeenCalledOnce();

    handle.stop();
  });

  it("calls onLeave when a contact moves out of radius", async () => {
    vi.useFakeTimers();
    const getSharedLocations = vi
      .fn()
      .mockResolvedValueOnce([
        { contactId: "c1", sample: makeSample(0.0001, 0), stale: false },
      ])
      .mockResolvedValueOnce([]);

    const backend = mockBackend({ getSharedLocations });
    const onEnter = vi.fn();
    const onLeave = vi.fn();
    const client = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(),
    });

    const handle = client.monitorNearby({
      radiusMeters: 1000,
      intervalMs: 1000,
      onEnter,
      onLeave,
    });

    await vi.advanceTimersByTimeAsync(0);
    expect(onEnter).toHaveBeenCalledOnce();

    await vi.advanceTimersByTimeAsync(1000);
    expect(onLeave).toHaveBeenCalledWith("c1");

    handle.stop();
  });

  it("calls onError when check fails", async () => {
    vi.useFakeTimers();
    const backend = mockBackend({
      getSharedLocations: vi.fn().mockRejectedValue(new Error("network down")),
    });
    const onError = vi.fn();
    const client = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(),
    });

    const handle = client.monitorNearby({
      radiusMeters: 1000,
      intervalMs: 1000,
      onError,
    });

    await vi.advanceTimersByTimeAsync(0);
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: "network down" }),
    );
    handle.stop();
  });

  it("stops checking after handle.stop()", async () => {
    vi.useFakeTimers();
    const getSharedLocations = vi.fn().mockResolvedValue([]);
    const backend = mockBackend({ getSharedLocations });
    const client = new ProximityClient({
      backend,
      locationProvider: mockLocationProvider(),
    });

    const handle = client.monitorNearby({
      radiusMeters: 1000,
      intervalMs: 1000,
    });

    await vi.advanceTimersByTimeAsync(0);
    expect(getSharedLocations).toHaveBeenCalledTimes(1);

    handle.stop();
    await vi.advanceTimersByTimeAsync(5000);
    expect(getSharedLocations).toHaveBeenCalledTimes(1);
  });
});
