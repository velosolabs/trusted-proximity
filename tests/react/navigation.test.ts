import { describe, it, expect } from "vitest";
import { buildNavigationUrl } from "../../src/react/NavigationButton.js";

describe("buildNavigationUrl", () => {
  const target = { latitude: -33.8688, longitude: 151.2093, label: "Sydney" };

  it("builds a geo: URI for default app", () => {
    const url = buildNavigationUrl(target, "default");
    expect(url).toBe("geo:-33.8688,151.2093?q=Sydney");
  });

  it("builds a Google Maps URL", () => {
    const url = buildNavigationUrl(target, "google");
    expect(url).toContain("google.com/maps/dir");
    expect(url).toContain("-33.8688,151.2093");
  });

  it("builds an Apple Maps URL", () => {
    const url = buildNavigationUrl(target, "apple");
    expect(url).toContain("maps.apple.com");
    expect(url).toContain("-33.8688,151.2093");
  });

  it("builds a Waze URL", () => {
    const url = buildNavigationUrl(target, "waze");
    expect(url).toContain("waze.com/ul");
    expect(url).toContain("-33.8688,151.2093");
  });

  it("falls back to coordinates when no label", () => {
    const noLabel = { latitude: -33.8688, longitude: 151.2093 };
    const url = buildNavigationUrl(noLabel, "default");
    expect(url).toBe("geo:-33.8688,151.2093?q=-33.8688,151.2093");
  });
});
