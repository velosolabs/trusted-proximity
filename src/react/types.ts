import type { Contact, LocationSample, ProximityResult, SharedLocation } from "../types.js";

export interface ContactWithProximity {
  contact: Contact;
  proximity: ProximityResult | null;
  location: SharedLocation | null;
}

export interface MapMarker {
  contactId: string;
  displayName: string;
  latitude: number;
  longitude: number;
  fresh: boolean;
  distanceMeters: number | null;
}

export interface MapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

export interface MapAdapter {
  renderMap(props: {
    region: MapRegion;
    markers: MapMarker[];
    myLocation: LocationSample | null;
    onMarkerPress?: (contactId: string) => void;
    children?: React.ReactNode;
  }): React.ReactNode;
}

export interface NavigationTarget {
  latitude: number;
  longitude: number;
  label?: string;
}

export type NavigationApp = "default" | "google" | "apple" | "waze";

export type FreshnessLevel = "live" | "recent" | "stale" | "offline";
