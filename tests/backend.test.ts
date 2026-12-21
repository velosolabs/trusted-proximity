import { describe, it, expect } from "vitest";
import { validateBackendConfig } from "../src/backend.js";

describe("validateBackendConfig", () => {
  it("accepts a valid config", () => {
    expect(() =>
      validateBackendConfig({
        baseUrl: "https://api.example.com",
        getToken: async () => "token",
      }),
    ).not.toThrow();
  });

  it("rejects empty baseUrl", () => {
    expect(() =>
      validateBackendConfig({
        baseUrl: "",
        getToken: async () => "token",
      }),
    ).toThrow("baseUrl is required");
  });

  it("rejects invalid URL", () => {
    expect(() =>
      validateBackendConfig({
        baseUrl: "not-a-url",
        getToken: async () => "token",
      }),
    ).toThrow("Invalid baseUrl");
  });

  it("rejects non-function getToken", () => {
    expect(() =>
      validateBackendConfig({
        baseUrl: "https://api.example.com",
        getToken: "not-a-function" as unknown as () => Promise<string>,
      }),
    ).toThrow("getToken must be a function");
  });
});
