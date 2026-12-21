import type { NavigationApp, NavigationTarget } from "./types.js";

export interface NavigationButtonProps {
  target: NavigationTarget;
  app?: NavigationApp;
  onNavigate?: (url: string) => void;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}

export function NavigationButton({
  target,
  app = "default",
  onNavigate,
  disabled = false,
  className,
  style,
  children,
}: NavigationButtonProps) {
  const url = buildNavigationUrl(target, app);

  const handleClick = () => {
    if (disabled) return;
    if (onNavigate) {
      onNavigate(url);
    } else if (typeof window !== "undefined") {
      window.open(url, "_blank", "noopener");
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      aria-label={`Navigate to ${target.label ?? "location"}`}
      className={className}
      style={style}
    >
      {children ?? "Navigate"}
    </button>
  );
}

export function buildNavigationUrl(
  target: NavigationTarget,
  app: NavigationApp = "default",
): string {
  const { latitude, longitude, label } = target;
  const q = label ? encodeURIComponent(label) : `${latitude},${longitude}`;

  switch (app) {
    case "google":
      return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
    case "apple":
      return `https://maps.apple.com/?daddr=${latitude},${longitude}&dirflg=d`;
    case "waze":
      return `https://waze.com/ul?ll=${latitude},${longitude}&navigate=yes`;
    case "default":
    default:
      return `geo:${latitude},${longitude}?q=${q}`;
  }
}
