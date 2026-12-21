export { ProximityProvider, useProximityContext } from "./ProximityProvider.js";
export type { ProximityProviderProps } from "./ProximityProvider.js";

export { useContacts, useNearby, useContactLocation, useContactsWithProximity } from "./hooks.js";

export { ContactListItem } from "./ContactListItem.js";
export type { ContactListItemProps } from "./ContactListItem.js";

export { ContactMap } from "./ContactMap.js";
export type { ContactMapProps } from "./ContactMap.js";

export { NavigationButton, buildNavigationUrl } from "./NavigationButton.js";
export type { NavigationButtonProps } from "./NavigationButton.js";

export { formatDistance, formatLastUpdated, getFreshnessLevel, bearingToCardinal } from "./format.js";

export type {
  ContactWithProximity,
  MapAdapter,
  MapMarker,
  MapRegion,
  NavigationTarget,
  NavigationApp,
  FreshnessLevel,
} from "./types.js";
