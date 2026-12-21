import type { BackendAdapter, BackendConfig } from "../backend.js";
import { validateBackendConfig } from "../backend.js";
import type {
  Contact,
  ContactInvitation,
  LocationSample,
  SharedLocation,
  SharingPreferences,
} from "../types.js";

export class HttpBackendAdapter implements BackendAdapter {
  private readonly baseUrl: string;
  private readonly getToken: () => Promise<string>;
  private readonly timeout: number;

  constructor(config: BackendConfig) {
    validateBackendConfig(config);
    this.baseUrl = config.baseUrl.replace(/\/+$/, "");
    this.getToken = config.getToken;
    this.timeout = config.timeout ?? 10_000;
  }

  async getContacts(): Promise<Contact[]> {
    return this.request<Contact[]>("GET", "/contacts");
  }

  async getContact(contactId: string): Promise<Contact | null> {
    try {
      return await this.request<Contact>("GET", `/contacts/${encodeURIComponent(contactId)}`);
    } catch (err) {
      if (err instanceof HttpError && err.status === 404) return null;
      throw err;
    }
  }

  async sendInvitation(toUserId: string): Promise<ContactInvitation> {
    return this.request<ContactInvitation>("POST", "/contacts/invitations", {
      toUserId,
    });
  }

  async respondToInvitation(
    contactId: string,
    accept: boolean,
  ): Promise<ContactInvitation> {
    return this.request<ContactInvitation>(
      "PATCH",
      `/contacts/invitations/${encodeURIComponent(contactId)}`,
      { accept },
    );
  }

  async revokeContact(contactId: string): Promise<void> {
    await this.request<void>("DELETE", `/contacts/${encodeURIComponent(contactId)}`);
  }

  async publishLocation(sample: LocationSample): Promise<void> {
    await this.request<void>("POST", "/location", sample);
  }

  async getSharedLocation(contactId: string): Promise<SharedLocation | null> {
    try {
      return await this.request<SharedLocation>(
        "GET",
        `/location/${encodeURIComponent(contactId)}`,
      );
    } catch (err) {
      if (err instanceof HttpError && err.status === 404) return null;
      throw err;
    }
  }

  async getSharedLocations(): Promise<SharedLocation[]> {
    return this.request<SharedLocation[]>("GET", "/location/shared");
  }

  async getSharingPreferences(): Promise<SharingPreferences> {
    return this.request<SharingPreferences>("GET", "/preferences/sharing");
  }

  async updateSharingPreferences(
    prefs: Partial<SharingPreferences>,
  ): Promise<SharingPreferences> {
    return this.request<SharingPreferences>("PATCH", "/preferences/sharing", prefs);
  }

  async deleteAllData(): Promise<void> {
    await this.request<void>("DELETE", "/data");
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<T> {
    const token = await this.getToken();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeout);

    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      };

      const init: RequestInit = {
        method,
        headers,
        signal: controller.signal,
      };

      if (body !== undefined) {
        headers["Content-Type"] = "application/json";
        init.body = JSON.stringify(body);
      }

      const response = await fetch(`${this.baseUrl}${path}`, init);

      if (!response.ok) {
        const text = await response.text().catch(() => "");
        throw new HttpError(response.status, text);
      }

      if (response.status === 204) return undefined as T;

      const contentType = response.headers.get("content-type") ?? "";
      if (contentType.includes("application/json")) {
        return (await response.json()) as T;
      }
      return undefined as T;
    } finally {
      clearTimeout(timer);
    }
  }
}

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: string,
  ) {
    super(`HTTP ${status}: ${body}`);
    this.name = "HttpError";
  }
}
