import { describe, it, expect, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { ProximityProvider } from "../../src/react/ProximityProvider.js";
import { useContacts, useNearby, useContactLocation } from "../../src/react/hooks.js";
import type { ProximityClient } from "../../src/proximity.js";
import type { Contact, ProximityResult, SharedLocation } from "../../src/types.js";

function createMockClient(overrides: Partial<ProximityClient> = {}): ProximityClient {
  return {
    getContacts: vi.fn().mockResolvedValue([]),
    getContact: vi.fn().mockResolvedValue(null),
    invite: vi.fn(),
    respondToInvitation: vi.fn(),
    revokeContact: vi.fn(),
    shareLocation: vi.fn(),
    getContactLocation: vi.fn().mockResolvedValue(null),
    getNearbyContacts: vi.fn().mockResolvedValue([]),
    getSharingPreferences: vi.fn(),
    updateSharingPreferences: vi.fn(),
    deleteAllData: vi.fn(),
    monitorNearby: vi.fn(),
    ...overrides,
  } as unknown as ProximityClient;
}

function wrapper(client: ProximityClient) {
  return ({ children }: { children: React.ReactNode }) => (
    <ProximityProvider client={client}>{children}</ProximityProvider>
  );
}

const alice: Contact = {
  id: "c1",
  displayName: "Alice",
  status: "accepted",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

describe("useContacts", () => {
  it("returns contacts from client", async () => {
    const client = createMockClient({
      getContacts: vi.fn().mockResolvedValue([alice]),
    });

    const { result } = renderHook(() => useContacts(), {
      wrapper: wrapper(client),
    });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.contacts).toEqual([alice]);
    expect(result.current.error).toBeNull();
  });

  it("sets error on failure", async () => {
    const client = createMockClient({
      getContacts: vi.fn().mockRejectedValue(new Error("Network error")),
    });

    const { result } = renderHook(() => useContacts(), {
      wrapper: wrapper(client),
    });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.contacts).toEqual([]);
    expect(result.current.error?.message).toBe("Network error");
  });
});

describe("useNearby", () => {
  it("returns nearby contacts", async () => {
    const nearby: ProximityResult[] = [
      {
        contactId: "c1",
        distanceMeters: 500,
        bearing: 90,
        fresh: true,
        lastUpdated: new Date().toISOString(),
      },
    ];
    const client = createMockClient({
      getNearbyContacts: vi.fn().mockResolvedValue(nearby),
    });

    const { result } = renderHook(() => useNearby(1000), {
      wrapper: wrapper(client),
    });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.nearby).toEqual(nearby);
  });
});

describe("useContactLocation", () => {
  it("returns location and freshness", async () => {
    const loc: SharedLocation = {
      contactId: "c1",
      sample: {
        latitude: -33.8688,
        longitude: 151.2093,
        accuracy: 10,
        timestamp: new Date().toISOString(),
      },
      stale: false,
    };
    const client = createMockClient({
      getContactLocation: vi.fn().mockResolvedValue(loc),
    });

    const { result } = renderHook(() => useContactLocation("c1"), {
      wrapper: wrapper(client),
    });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.location).toEqual(loc);
    expect(result.current.freshness).toBe("live");
  });

  it("returns offline freshness when no location", async () => {
    const client = createMockClient({
      getContactLocation: vi.fn().mockResolvedValue(null),
    });

    const { result } = renderHook(() => useContactLocation("c1"), {
      wrapper: wrapper(client),
    });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.location).toBeNull();
    expect(result.current.freshness).toBe("offline");
  });
});
