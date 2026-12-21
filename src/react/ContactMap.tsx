import { useMemo } from "react";
import type { LocationSample } from "../types.js";
import type { ContactWithProximity, MapAdapter, MapMarker, MapRegion } from "./types.js";

export interface ContactMapProps {
  items: ContactWithProximity[];
  myLocation: LocationSample | null;
  adapter: MapAdapter;
  onMarkerPress?: (contactId: string) => void;
  paddingDegrees?: number;
  children?: React.ReactNode;
}

export function ContactMap({
  items,
  myLocation,
  adapter,
  onMarkerPress,
  paddingDegrees = 0.01,
  children,
}: ContactMapProps) {
  const markers: MapMarker[] = useMemo(
    () =>
      items
        .filter(
          (item): item is ContactWithProximity & { location: NonNullable<ContactWithProximity["location"]> } =>
            item.contact.status === "accepted" && item.location !== null,
        )
        .map((item) => ({
          contactId: item.contact.id,
          displayName: item.contact.displayName,
          latitude: item.location.sample.latitude,
          longitude: item.location.sample.longitude,
          fresh: !item.location.stale,
          distanceMeters: item.proximity?.distanceMeters ?? null,
        })),
    [items],
  );

  const region: MapRegion = useMemo(() => {
    const points: { lat: number; lng: number }[] = markers.map((m) => ({
      lat: m.latitude,
      lng: m.longitude,
    }));
    if (myLocation) {
      points.push({ lat: myLocation.latitude, lng: myLocation.longitude });
    }

    if (points.length === 0) {
      return { latitude: 0, longitude: 0, latitudeDelta: 90, longitudeDelta: 180 };
    }

    const lats = points.map((p) => p.lat);
    const lngs = points.map((p) => p.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const latDelta = Math.max(maxLat - minLat + paddingDegrees * 2, 0.005);
    const lngDelta = Math.max(maxLng - minLng + paddingDegrees * 2, 0.005);

    return {
      latitude: (minLat + maxLat) / 2,
      longitude: (minLng + maxLng) / 2,
      latitudeDelta: latDelta,
      longitudeDelta: lngDelta,
    };
  }, [markers, myLocation, paddingDegrees]);

  return <>{adapter.renderMap({ region, markers, myLocation, onMarkerPress, children })}</>;
}
