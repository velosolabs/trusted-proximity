import { describe, it, expect } from "vitest";
import { formatDistance, formatLastUpdated, getFreshnessLevel, bearingToCardinal } from "../../src/react/format.js";

describe("formatDistance", () => {
  it("returns 'Unknown' for null", () => {
    expect(formatDistance(null)).toBe("Unknown");
  });

  it("formats meters under 100 as exact", () => {
    expect(formatDistance(42)).toBe("42 m");
  });

  it("rounds meters to nearest 10 between 100 and 1000", () => {
    expect(formatDistance(456)).toBe("460 m");
  });

  it("formats km with one decimal under 10 km", () => {
    expect(formatDistance(3456)).toBe("3.5 km");
  });

  it("formats km rounded above 10 km", () => {
    expect(formatDistance(15400)).toBe("15 km");
  });
});

describe("formatLastUpdated", () => {
  it("shows 'just now' for recent timestamps", () => {
    const now = new Date().toISOString();
    expect(formatLastUpdated(now)).toBe("just now");
  });

  it("shows minutes for timestamps under an hour old", () => {
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    expect(formatLastUpdated(fiveMinAgo)).toBe("5m ago");
  });

  it("shows hours for timestamps under a day old", () => {
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    expect(formatLastUpdated(twoHoursAgo)).toBe("2h ago");
  });

  it("shows days for older timestamps", () => {
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    expect(formatLastUpdated(threeDaysAgo)).toBe("3d ago");
  });

  it("returns 'Unknown' for malformed timestamp (VLABS-1324)", () => {
    expect(formatLastUpdated("not-a-timestamp")).toBe("Unknown");
  });

  it("returns 'Unknown' for empty string timestamp", () => {
    expect(formatLastUpdated("")).toBe("Unknown");
  });
});

describe("getFreshnessLevel", () => {
  const stale = 5 * 60 * 1000;
  const offline = 30 * 60 * 1000;

  it("returns 'offline' for null timestamp", () => {
    expect(getFreshnessLevel(null, stale, offline)).toBe("offline");
  });

  it("returns 'live' for very fresh", () => {
    const now = new Date().toISOString();
    expect(getFreshnessLevel(now, stale, offline)).toBe("live");
  });

  it("returns 'recent' for half-stale", () => {
    const halfStale = new Date(Date.now() - stale * 0.6).toISOString();
    expect(getFreshnessLevel(halfStale, stale, offline)).toBe("recent");
  });

  it("returns 'stale' for past threshold but under offline", () => {
    const justStale = new Date(Date.now() - stale - 1000).toISOString();
    expect(getFreshnessLevel(justStale, stale, offline)).toBe("stale");
  });

  it("returns 'offline' for very old", () => {
    const veryOld = new Date(Date.now() - offline - 1000).toISOString();
    expect(getFreshnessLevel(veryOld, stale, offline)).toBe("offline");
  });

  it("returns 'offline' for malformed timestamp (VLABS-1324)", () => {
    expect(getFreshnessLevel("not-a-timestamp", stale, offline)).toBe("offline");
  });

  it("returns 'offline' for future timestamp", () => {
    const future = new Date(Date.now() + 600_000).toISOString();
    expect(getFreshnessLevel(future, stale, offline)).toBe("offline");
  });
});

describe("bearingToCardinal", () => {
  it("returns empty string for null", () => {
    expect(bearingToCardinal(null)).toBe("");
  });

  it("maps 0 degrees to N", () => {
    expect(bearingToCardinal(0)).toBe("N");
  });

  it("maps 90 degrees to E", () => {
    expect(bearingToCardinal(90)).toBe("E");
  });

  it("maps 180 degrees to S", () => {
    expect(bearingToCardinal(180)).toBe("S");
  });

  it("maps 270 degrees to W", () => {
    expect(bearingToCardinal(270)).toBe("W");
  });

  it("maps 45 degrees to NE", () => {
    expect(bearingToCardinal(45)).toBe("NE");
  });
});
