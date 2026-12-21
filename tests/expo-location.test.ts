import { describe, it, expect, vi } from "vitest";
import { ExpoLocationProvider } from "../src/providers/expo-location.js";
import type { ExpoLocationModule } from "../src/providers/expo-location.js";

function mockExpo(overrides: Partial<ExpoLocationModule> = {}): ExpoLocationModule {
  return {
    requestForegroundPermissionsAsync: vi
      .fn()
      .mockResolvedValue({ status: "granted" }),
    getForegroundPermissionsAsync: vi
      .fn()
      .mockResolvedValue({ status: "granted" }),
    getCurrentPositionAsync: vi.fn().mockResolvedValue({
      coords: {
        latitude: -33.8688,
        longitude: 151.2093,
        accuracy: 10,
        altitude: 50,
        heading: 90,
        speed: 1.5,
      },
      timestamp: 1700000000000,
    }),
    watchPositionAsync: vi
      .fn()
      .mockResolvedValue({ remove: vi.fn() }),
    ...overrides,
  };
}

describe("ExpoLocationProvider", () => {
  describe("requestPermission", () => {
    it("returns granted when permission is granted", async () => {
      const provider = new ExpoLocationProvider({
        expoLocation: mockExpo(),
      });
      const status = await provider.requestPermission();
      expect(status).toBe("granted");
    });

    it("returns denied when permission is denied", async () => {
      const expo = mockExpo({
        requestForegroundPermissionsAsync: vi
          .fn()
          .mockResolvedValue({ status: "denied" }),
      });
      const provider = new ExpoLocationProvider({ expoLocation: expo });
      const status = await provider.requestPermission();
      expect(status).toBe("denied");
    });

    it("returns undetermined for unknown status", async () => {
      const expo = mockExpo({
        requestForegroundPermissionsAsync: vi
          .fn()
          .mockResolvedValue({ status: "undetermined" }),
      });
      const provider = new ExpoLocationProvider({ expoLocation: expo });
      const status = await provider.requestPermission();
      expect(status).toBe("undetermined");
    });
  });

  describe("getCurrentLocation", () => {
    it("returns a location sample", async () => {
      const provider = new ExpoLocationProvider({
        expoLocation: mockExpo(),
      });
      const sample = await provider.getCurrentLocation();
      expect(sample.latitude).toBe(-33.8688);
      expect(sample.longitude).toBe(151.2093);
      expect(sample.accuracy).toBe(10);
      expect(sample.altitude).toBe(50);
      expect(sample.heading).toBe(90);
      expect(sample.speed).toBe(1.5);
      expect(sample.timestamp).toBe("2023-11-14T22:13:20.000Z");
    });

    it("throws when permission not granted", async () => {
      const expo = mockExpo({
        getForegroundPermissionsAsync: vi
          .fn()
          .mockResolvedValue({ status: "denied" }),
      });
      const provider = new ExpoLocationProvider({ expoLocation: expo });
      await expect(provider.getCurrentLocation()).rejects.toThrow(
        "Location permission not granted",
      );
    });

    it("handles null optional fields", async () => {
      const expo = mockExpo({
        getCurrentPositionAsync: vi.fn().mockResolvedValue({
          coords: {
            latitude: 0,
            longitude: 0,
            accuracy: null,
            altitude: null,
            heading: null,
            speed: null,
          },
          timestamp: 1700000000000,
        }),
      });
      const provider = new ExpoLocationProvider({ expoLocation: expo });
      const sample = await provider.getCurrentLocation();
      expect(sample.accuracy).toBe(0);
      expect(sample.altitude).toBeUndefined();
      expect(sample.heading).toBeUndefined();
      expect(sample.speed).toBeUndefined();
    });
  });

  describe("watchLocation", () => {
    it("calls callback with location samples", async () => {
      const callback = vi.fn();
      const watchFn = vi.fn().mockImplementation((_opts, cb) => {
        cb({
          coords: {
            latitude: 1,
            longitude: 2,
            accuracy: 5,
            altitude: null,
            heading: null,
            speed: null,
          },
          timestamp: 1700000000000,
        });
        return Promise.resolve({ remove: vi.fn() });
      });

      const expo = mockExpo({ watchPositionAsync: watchFn });
      const provider = new ExpoLocationProvider({ expoLocation: expo });
      provider.watchLocation(callback);

      await vi.waitFor(() => {
        expect(callback).toHaveBeenCalledOnce();
      });
      expect(callback).toHaveBeenCalledWith(
        expect.objectContaining({ latitude: 1, longitude: 2 }),
      );
    });

    it("stops watching when handle.stop() is called", async () => {
      const removeFn = vi.fn();
      const expo = mockExpo({
        watchPositionAsync: vi
          .fn()
          .mockResolvedValue({ remove: removeFn }),
      });
      const provider = new ExpoLocationProvider({ expoLocation: expo });
      const handle = provider.watchLocation(vi.fn());

      await vi.waitFor(() => {
        expect(expo.watchPositionAsync).toHaveBeenCalled();
      });
      handle.stop();
      expect(removeFn).toHaveBeenCalledOnce();
    });

    it("calls error callback on watch failure", async () => {
      const errorCb = vi.fn();
      const expo = mockExpo({
        watchPositionAsync: vi
          .fn()
          .mockRejectedValue(new Error("GPS unavailable")),
      });
      const provider = new ExpoLocationProvider({ expoLocation: expo });
      provider.watchLocation(vi.fn(), errorCb);

      await vi.waitFor(() => {
        expect(errorCb).toHaveBeenCalledOnce();
      });
      expect(errorCb).toHaveBeenCalledWith(
        expect.objectContaining({
          code: "position_unavailable",
          message: "GPS unavailable",
        }),
      );
    });
  });
});
