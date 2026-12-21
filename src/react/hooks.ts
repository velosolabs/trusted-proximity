import { useCallback, useEffect, useRef, useState } from "react";
import type { Contact, ProximityResult, SharedLocation } from "../types.js";
import { useProximityContext } from "./ProximityProvider.js";
import type { ContactWithProximity, FreshnessLevel } from "./types.js";
import { getFreshnessLevel } from "./format.js";

export function useContacts(): {
  contacts: Contact[];
  loading: boolean;
  error: Error | null;
  refresh: () => void;
} {
  const { client } = useProximityContext();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await client.getContacts();
      setContacts(result);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => { void fetch(); }, [fetch]);

  return { contacts, loading, error, refresh: fetch };
}

export function useNearby(
  radiusMeters?: number,
  pollIntervalMs = 30_000,
): {
  nearby: ProximityResult[];
  loading: boolean;
  error: Error | null;
} {
  const { client } = useProximityContext();
  const [nearby, setNearby] = useState<ProximityResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let cancelled = false;

    const poll = async () => {
      if (cancelled) return;
      try {
        const result = await client.getNearbyContacts(radiusMeters);
        if (!cancelled) {
          setNearby(result);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error(String(err)));
          setLoading(false);
        }
      }
    };

    void poll();
    intervalRef.current = setInterval(() => void poll(), pollIntervalMs);

    return () => {
      cancelled = true;
      if (intervalRef.current !== null) clearInterval(intervalRef.current);
    };
  }, [client, radiusMeters, pollIntervalMs]);

  return { nearby, loading, error };
}

export function useContactLocation(contactId: string): {
  location: SharedLocation | null;
  freshness: FreshnessLevel;
  loading: boolean;
  error: Error | null;
} {
  const { client, staleThresholdMs, offlineThresholdMs } = useProximityContext();
  const [location, setLocation] = useState<SharedLocation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetch = async () => {
      try {
        const loc = await client.getContactLocation(contactId);
        if (!cancelled) {
          setLocation(loc);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error(String(err)));
          setLoading(false);
        }
      }
    };

    void fetch();
    return () => { cancelled = true; };
  }, [client, contactId]);

  const freshness = getFreshnessLevel(
    location?.sample.timestamp ?? null,
    staleThresholdMs,
    offlineThresholdMs,
  );

  return { location, freshness, loading, error };
}

export function useContactsWithProximity(
  radiusMeters?: number,
  pollIntervalMs?: number,
): {
  items: ContactWithProximity[];
  loading: boolean;
  error: Error | null;
  refresh: () => void;
} {
  const { contacts, loading: contactsLoading, error: contactsError, refresh } = useContacts();
  const { nearby, loading: nearbyLoading, error: nearbyError } = useNearby(radiusMeters, pollIntervalMs);
  const { client } = useProximityContext();
  const [locations, setLocations] = useState<Map<string, SharedLocation | null>>(new Map());

  useEffect(() => {
    if (contacts.length === 0) return;
    let cancelled = false;

    const fetchLocations = async () => {
      const entries: [string, SharedLocation | null][] = [];
      for (const c of contacts) {
        if (c.status !== "accepted") continue;
        try {
          const loc = await client.getContactLocation(c.id);
          entries.push([c.id, loc]);
        } catch {
          entries.push([c.id, null]);
        }
      }
      if (!cancelled) setLocations(new Map(entries));
    };

    void fetchLocations();
    return () => { cancelled = true; };
  }, [client, contacts]);

  const nearbyMap = new Map(nearby.map(r => [r.contactId, r]));

  const items: ContactWithProximity[] = contacts.map(contact => ({
    contact,
    proximity: nearbyMap.get(contact.id) ?? null,
    location: locations.get(contact.id) ?? null,
  }));

  return {
    items,
    loading: contactsLoading || nearbyLoading,
    error: contactsError || nearbyError,
    refresh,
  };
}
