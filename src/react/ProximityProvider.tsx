import { createContext, useContext, useMemo } from "react";
import type { ProximityClient } from "../proximity.js";

interface ProximityContextValue {
  client: ProximityClient;
  staleThresholdMs: number;
  offlineThresholdMs: number;
}

const ProximityContext = createContext<ProximityContextValue | null>(null);

export interface ProximityProviderProps {
  client: ProximityClient;
  staleThresholdMs?: number;
  offlineThresholdMs?: number;
  children: React.ReactNode;
}

export function ProximityProvider({
  client,
  staleThresholdMs = 5 * 60 * 1000,
  offlineThresholdMs = 30 * 60 * 1000,
  children,
}: ProximityProviderProps) {
  const value = useMemo(
    () => ({ client, staleThresholdMs, offlineThresholdMs }),
    [client, staleThresholdMs, offlineThresholdMs],
  );
  return (
    <ProximityContext.Provider value={value}>
      {children}
    </ProximityContext.Provider>
  );
}

export function useProximityContext(): ProximityContextValue {
  const ctx = useContext(ProximityContext);
  if (!ctx) {
    throw new Error("useProximityContext must be used within a ProximityProvider");
  }
  return ctx;
}
