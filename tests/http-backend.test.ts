import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { HttpBackendAdapter, HttpError } from "../src/adapters/http-backend.js";

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function emptyResponse(status = 204): Response {
  return new Response(null, { status });
}

describe("HttpBackendAdapter", () => {
  const config = {
    baseUrl: "https://api.example.com/v1",
    getToken: vi.fn().mockResolvedValue("test-token-123"),
  };

  let adapter: HttpBackendAdapter;

  beforeEach(() => {
    adapter = new HttpBackendAdapter(config);
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends auth header on every request", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse([]));
    await adapter.getContacts();

    expect(fetch).toHaveBeenCalledWith(
      "https://api.example.com/v1/contacts",
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({
          Authorization: "Bearer test-token-123",
        }),
      }),
    );
  });

  it("strips trailing slashes from baseUrl", async () => {
    const a = new HttpBackendAdapter({
      baseUrl: "https://api.example.com/v1///",
      getToken: async () => "tok",
    });
    vi.mocked(fetch).mockResolvedValue(jsonResponse([]));
    await a.getContacts();

    expect(fetch).toHaveBeenCalledWith(
      "https://api.example.com/v1/contacts",
      expect.anything(),
    );
  });

  describe("getContacts", () => {
    it("returns contacts array", async () => {
      const contacts = [{ id: "c1", displayName: "Alice", status: "accepted" }];
      vi.mocked(fetch).mockResolvedValue(jsonResponse(contacts));
      const result = await adapter.getContacts();
      expect(result).toEqual(contacts);
    });
  });

  describe("getContact", () => {
    it("returns a contact by id", async () => {
      const contact = { id: "c1", displayName: "Bob", status: "accepted" };
      vi.mocked(fetch).mockResolvedValue(jsonResponse(contact));
      const result = await adapter.getContact("c1");
      expect(result).toEqual(contact);
    });

    it("returns null on 404", async () => {
      vi.mocked(fetch).mockResolvedValue(
        new Response("Not Found", { status: 404 }),
      );
      const result = await adapter.getContact("missing");
      expect(result).toBeNull();
    });

    it("encodes contactId in URL", async () => {
      vi.mocked(fetch).mockResolvedValue(jsonResponse(null));
      await adapter.getContact("id with spaces");
      expect(fetch).toHaveBeenCalledWith(
        "https://api.example.com/v1/contacts/id%20with%20spaces",
        expect.anything(),
      );
    });
  });

  describe("sendInvitation", () => {
    it("posts invitation with toUserId", async () => {
      const invitation = { contactId: "c2", status: "pending" };
      vi.mocked(fetch).mockResolvedValue(jsonResponse(invitation));
      const result = await adapter.sendInvitation("user-42");
      expect(result).toEqual(invitation);
      expect(fetch).toHaveBeenCalledWith(
        "https://api.example.com/v1/contacts/invitations",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ toUserId: "user-42" }),
        }),
      );
    });
  });

  describe("respondToInvitation", () => {
    it("patches with accept=true", async () => {
      const inv = { contactId: "c3", status: "accepted" };
      vi.mocked(fetch).mockResolvedValue(jsonResponse(inv));
      const result = await adapter.respondToInvitation("c3", true);
      expect(result).toEqual(inv);
    });
  });

  describe("revokeContact", () => {
    it("sends DELETE", async () => {
      vi.mocked(fetch).mockResolvedValue(emptyResponse());
      await adapter.revokeContact("c1");
      expect(fetch).toHaveBeenCalledWith(
        "https://api.example.com/v1/contacts/c1",
        expect.objectContaining({ method: "DELETE" }),
      );
    });
  });

  describe("publishLocation", () => {
    it("posts location sample", async () => {
      vi.mocked(fetch).mockResolvedValue(emptyResponse());
      await adapter.publishLocation({
        latitude: -33.87,
        longitude: 151.21,
        accuracy: 10,
        timestamp: "2024-01-01T00:00:00Z",
      });
      expect(fetch).toHaveBeenCalledWith(
        "https://api.example.com/v1/location",
        expect.objectContaining({ method: "POST" }),
      );
    });
  });

  describe("getSharedLocation", () => {
    it("returns location for a contact", async () => {
      const loc = { contactId: "c1", latitude: 1, longitude: 2 };
      vi.mocked(fetch).mockResolvedValue(jsonResponse(loc));
      const result = await adapter.getSharedLocation("c1");
      expect(result).toEqual(loc);
    });

    it("returns null on 404", async () => {
      vi.mocked(fetch).mockResolvedValue(
        new Response("Not Found", { status: 404 }),
      );
      const result = await adapter.getSharedLocation("missing");
      expect(result).toBeNull();
    });
  });

  describe("deleteAllData", () => {
    it("sends DELETE to /data", async () => {
      vi.mocked(fetch).mockResolvedValue(emptyResponse());
      await adapter.deleteAllData();
      expect(fetch).toHaveBeenCalledWith(
        "https://api.example.com/v1/data",
        expect.objectContaining({ method: "DELETE" }),
      );
    });
  });

  describe("error handling", () => {
    it("throws HttpError on non-404 failure", async () => {
      vi.mocked(fetch).mockResolvedValue(
        new Response("Internal Server Error", { status: 500 }),
      );
      await expect(adapter.getContacts()).rejects.toThrow(HttpError);
      await expect(adapter.getContacts()).rejects.toThrow("HTTP 500");
    });

    it("HttpError exposes status and body", async () => {
      vi.mocked(fetch).mockResolvedValue(
        new Response('{"error":"bad"}', { status: 422 }),
      );
      try {
        await adapter.getContacts();
        expect.unreachable("should have thrown");
      } catch (e) {
        expect(e).toBeInstanceOf(HttpError);
        expect((e as HttpError).status).toBe(422);
        expect((e as HttpError).body).toContain("bad");
      }
    });
  });
});
