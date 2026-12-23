import { describe, it, expect } from "vitest";
import { distanceBetween, bearingBetween, isLocationStale } from "../src/location.js";
import type { LocationSample } from "../src/types.js";

function makeSample(
  lat: number,
  lon: number,
  timestamp?: string,
): LocationSample {
  return {
    latitude: lat,
    longitude: lon,
    accuracy: 10,
    timestamp: timestamp ?? new Date().toISOString(),
  };
}

describe("distanceBetween", () => {
  it("returns 0 for the same point", () => {
    const p = makeSample(-33.8688, 151.2093);
    expect(distanceBetween(p, p)).toBe(0);
  });

  it("computes Sydney to Melbourne (~714 km)", () => {
    const sydney = makeSample(-33.8688, 151.2093);
    const melbourne = makeSample(-37.8136, 144.9631);
    const dist = distanceBetween(sydney, melbourne);
    expect(dist).toBeGreaterThan(700_000);
    expect(dist).toBeLessThan(730_000);
  });

  it("computes across the equator", () => {
    const north = makeSample(1, 0);
    const south = makeSample(-1, 0);
    const dist = distanceBetween(north, south);
    expect(dist).toBeGreaterThan(220_000);
    expect(dist).toBeLessThan(225_000);
  });

  it("computes across the antimeridian", () => {
    const west = makeSample(0, 179);
    const east = makeSample(0, -179);
    const dist = distanceBetween(west, east);
    expect(dist).toBeGreaterThan(220_000);
    expect(dist).toBeLessThan(225_000);
  });
});

describe("bearingBetween", () => {
  it("returns ~0 for due north", () => {
    const from = makeSample(0, 0);
    const to = makeSample(1, 0);
    expect(bearingBetween(from, to)).toBeCloseTo(0, 0);
  });

  it("returns ~90 for due east", () => {
    const from = makeSample(0, 0);
    const to = makeSample(0, 1);
    expect(bearingBetween(from, to)).toBeCloseTo(90, 0);
  });

  it("returns ~180 for due south", () => {
    const from = makeSample(1, 0);
    const to = makeSample(0, 0);
    expect(bearingBetween(from, to)).toBeCloseTo(180, 0);
  });

  it("returns ~270 for due west", () => {
    const from = makeSample(0, 1);
    const to = makeSample(0, 0);
    expect(bearingBetween(from, to)).toBeCloseTo(270, 0);
  });
});

describe("isLocationStale", () => {
  it("returns false for a fresh sample", () => {
    const sample = makeSample(0, 0, new Date().toISOString());
    expect(isLocationStale(sample, 300_000)).toBe(false);
  });

  it("returns true for an old sample", () => {
    const old = new Date(Date.now() - 600_000).toISOString();
    const sample = makeSample(0, 0, old);
    expect(isLocationStale(sample, 300_000)).toBe(true);
  });

  it("returns true for exactly expired sample", () => {
    const exact = new Date(Date.now() - 300_001).toISOString();
    const sample = makeSample(0, 0, exact);
    expect(isLocationStale(sample, 300_000)).toBe(true);
  });

  it("returns true for malformed timestamp (VLABS-1324)", () => {
    const sample = makeSample(0, 0, "not-a-timestamp");
    expect(isLocationStale(sample, 300_000)).toBe(true);
  });

  it("returns true for empty string timestamp", () => {
    const sample = makeSample(0, 0, "");
    expect(isLocationStale(sample, 300_000)).toBe(true);
  });

  it("returns true for future timestamp", () => {
    const future = new Date(Date.now() + 600_000).toISOString();
    const sample = makeSample(0, 0, future);
    expect(isLocationStale(sample, 300_000)).toBe(true);
  });
});
