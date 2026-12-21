import type { Contact, ProximityResult, SharedLocation } from "../types.js";
import { formatDistance, formatLastUpdated, getFreshnessLevel, bearingToCardinal } from "./format.js";
import type { FreshnessLevel } from "./types.js";

export interface ContactListItemProps {
  contact: Contact;
  proximity: ProximityResult | null;
  location: SharedLocation | null;
  staleThresholdMs?: number;
  offlineThresholdMs?: number;
  onPress?: (contactId: string) => void;
  renderAvatar?: (contact: Contact) => React.ReactNode;
  renderBadge?: (freshness: FreshnessLevel) => React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function ContactListItem({
  contact,
  proximity,
  location,
  staleThresholdMs = 5 * 60 * 1000,
  offlineThresholdMs = 30 * 60 * 1000,
  onPress,
  renderAvatar,
  renderBadge,
  className,
  style,
}: ContactListItemProps) {
  const freshness = getFreshnessLevel(
    proximity?.lastUpdated ?? location?.sample.timestamp ?? null,
    staleThresholdMs,
    offlineThresholdMs,
  );

  const distance = proximity?.distanceMeters ?? null;
  const bearing = proximity?.bearing ?? null;
  const lastUpdated = proximity?.lastUpdated ?? location?.sample.timestamp ?? null;

  const handleClick = () => {
    onPress?.(contact.id);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onPress?.(contact.id);
    }
  };

  return (
    <div
      role={onPress ? "button" : undefined}
      tabIndex={onPress ? 0 : undefined}
      onClick={onPress ? handleClick : undefined}
      onKeyDown={onPress ? handleKeyDown : undefined}
      aria-label={buildAriaLabel(contact, distance, freshness)}
      className={className}
      style={style}
      data-freshness={freshness}
      data-contact-id={contact.id}
    >
      {renderAvatar?.(contact)}
      <div data-slot="info">
        <span data-slot="name">{contact.displayName}</span>
        {contact.status !== "accepted" && (
          <span data-slot="status">{contact.status}</span>
        )}
        {contact.status === "accepted" && (
          <>
            <span data-slot="distance">
              {formatDistance(distance)}
              {bearing !== null && distance !== null && (
                <> {bearingToCardinal(bearing)}</>
              )}
            </span>
            {lastUpdated && (
              <span data-slot="updated">{formatLastUpdated(lastUpdated)}</span>
            )}
          </>
        )}
      </div>
      {renderBadge?.(freshness)}
    </div>
  );
}

function buildAriaLabel(
  contact: Contact,
  distance: number | null,
  freshness: FreshnessLevel,
): string {
  const parts = [contact.displayName];
  if (contact.status !== "accepted") {
    parts.push(contact.status);
  } else {
    parts.push(formatDistance(distance));
    if (freshness === "stale") parts.push("location stale");
    if (freshness === "offline") parts.push("offline");
  }
  return parts.join(", ");
}
