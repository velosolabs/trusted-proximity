import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import { ContactListItem } from "../../src/react/ContactListItem.js";
import { NavigationButton } from "../../src/react/NavigationButton.js";
import { ContactMap } from "../../src/react/ContactMap.js";
import type { Contact, ProximityResult, SharedLocation } from "../../src/types.js";
import type { MapAdapter, ContactWithProximity } from "../../src/react/types.js";

afterEach(() => cleanup());

const acceptedContact: Contact = {
  id: "c1",
  displayName: "Alice",
  status: "accepted",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const pendingContact: Contact = {
  id: "c2",
  displayName: "Bob",
  status: "pending",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const proximity: ProximityResult = {
  contactId: "c1",
  distanceMeters: 1500,
  bearing: 45,
  fresh: true,
  lastUpdated: new Date().toISOString(),
};

const location: SharedLocation = {
  contactId: "c1",
  sample: {
    latitude: -33.8688,
    longitude: 151.2093,
    accuracy: 10,
    timestamp: new Date().toISOString(),
  },
  stale: false,
};

describe("ContactListItem", () => {
  it("renders contact name", () => {
    const { container } = render(
      <ContactListItem contact={acceptedContact} proximity={proximity} location={location} />,
    );
    expect(within(container).getByText("Alice")).toBeTruthy();
  });

  it("renders distance for accepted contacts", () => {
    const { container } = render(
      <ContactListItem contact={acceptedContact} proximity={proximity} location={location} />,
    );
    const distanceEl = container.querySelector('[data-slot="distance"]');
    expect(distanceEl?.textContent).toContain("1.5 km");
  });

  it("renders bearing cardinal direction", () => {
    const { container } = render(
      <ContactListItem contact={acceptedContact} proximity={proximity} location={location} />,
    );
    const distanceEl = container.querySelector('[data-slot="distance"]');
    expect(distanceEl?.textContent).toContain("NE");
  });

  it("renders status for non-accepted contacts", () => {
    const { container } = render(
      <ContactListItem contact={pendingContact} proximity={null} location={null} />,
    );
    expect(within(container).getByText("pending")).toBeTruthy();
  });

  it("sets data-freshness attribute", () => {
    const { container } = render(
      <ContactListItem contact={acceptedContact} proximity={proximity} location={location} />,
    );
    expect(container.firstElementChild?.getAttribute("data-freshness")).toBe("live");
  });

  it("sets aria-label with distance info", () => {
    const { container } = render(
      <ContactListItem contact={acceptedContact} proximity={proximity} location={location} />,
    );
    const label = container.firstElementChild?.getAttribute("aria-label");
    expect(label).toContain("Alice");
    expect(label).toContain("1.5 km");
  });

  it("calls onPress when clicked", () => {
    const onPress = vi.fn();
    const { container } = render(
      <ContactListItem
        contact={acceptedContact}
        proximity={proximity}
        location={location}
        onPress={onPress}
      />,
    );
    fireEvent.click(container.querySelector("[data-contact-id]")!);
    expect(onPress).toHaveBeenCalledWith("c1");
  });

  it("supports keyboard activation via Enter", () => {
    const onPress = vi.fn();
    const { container } = render(
      <ContactListItem
        contact={acceptedContact}
        proximity={proximity}
        location={location}
        onPress={onPress}
      />,
    );
    fireEvent.keyDown(container.querySelector("[data-contact-id]")!, { key: "Enter" });
    expect(onPress).toHaveBeenCalledWith("c1");
  });

  it("renders offline freshness when no data", () => {
    const { container } = render(
      <ContactListItem contact={acceptedContact} proximity={null} location={null} />,
    );
    expect(container.firstElementChild?.getAttribute("data-freshness")).toBe("offline");
  });

  it("renders custom avatar via renderAvatar", () => {
    const { container } = render(
      <ContactListItem
        contact={acceptedContact}
        proximity={proximity}
        location={location}
        renderAvatar={(c) => <span data-testid="avatar">{c.displayName[0]}</span>}
      />,
    );
    expect(within(container).getByTestId("avatar").textContent).toBe("A");
  });
});

describe("NavigationButton", () => {
  it("renders with default label", () => {
    const { container } = render(<NavigationButton target={{ latitude: 0, longitude: 0 }} />);
    const btn = within(container).getByRole("button");
    expect(btn.getAttribute("aria-label")).toContain("Navigate to location");
  });

  it("renders custom children", () => {
    const { container } = render(
      <NavigationButton target={{ latitude: 0, longitude: 0 }}>
        Go there
      </NavigationButton>,
    );
    expect(within(container).getByText("Go there")).toBeTruthy();
  });

  it("calls onNavigate with correct URL", () => {
    const onNavigate = vi.fn();
    const { container } = render(
      <NavigationButton
        target={{ latitude: -33.8688, longitude: 151.2093 }}
        app="google"
        onNavigate={onNavigate}
      />,
    );
    fireEvent.click(within(container).getByRole("button"));
    expect(onNavigate).toHaveBeenCalledWith(
      expect.stringContaining("google.com/maps"),
    );
  });

  it("is disabled when disabled prop is true", () => {
    const onNavigate = vi.fn();
    const { container } = render(
      <NavigationButton
        target={{ latitude: 0, longitude: 0 }}
        onNavigate={onNavigate}
        disabled
      />,
    );
    fireEvent.click(within(container).getByRole("button"));
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it("sets aria-label with target label", () => {
    const { container } = render(
      <NavigationButton target={{ latitude: 0, longitude: 0, label: "Home" }} />,
    );
    expect(within(container).getByRole("button").getAttribute("aria-label")).toBe("Navigate to Home");
  });
});

describe("ContactMap", () => {
  let mockAdapter: MapAdapter;

  beforeEach(() => {
    mockAdapter = {
      renderMap: vi.fn(({ markers, region }) => (
        <div data-testid="map" data-markers={markers.length} data-lat={region.latitude} />
      )),
    };
  });

  it("passes markers for accepted contacts with locations", () => {
    const items: ContactWithProximity[] = [
      { contact: acceptedContact, proximity, location },
      { contact: pendingContact, proximity: null, location: null },
    ];

    render(
      <ContactMap items={items} myLocation={null} adapter={mockAdapter} />,
    );

    expect(mockAdapter.renderMap).toHaveBeenCalledTimes(1);
    const call = vi.mocked(mockAdapter.renderMap).mock.calls[0]![0];
    expect(call.markers).toHaveLength(1);
    expect(call.markers[0]!.contactId).toBe("c1");
    expect(call.markers[0]!.displayName).toBe("Alice");
  });

  it("computes region from markers and my location", () => {
    const items: ContactWithProximity[] = [
      { contact: acceptedContact, proximity, location },
    ];
    const myLoc = {
      latitude: -33.9,
      longitude: 151.1,
      accuracy: 10,
      timestamp: new Date().toISOString(),
    };

    render(
      <ContactMap items={items} myLocation={myLoc} adapter={mockAdapter} />,
    );

    const call = vi.mocked(mockAdapter.renderMap).mock.calls[0]![0];
    expect(call.region.latitude).toBeCloseTo((-33.8688 + -33.9) / 2, 2);
    expect(call.myLocation).toBe(myLoc);
  });

  it("renders with no items", () => {
    render(
      <ContactMap items={[]} myLocation={null} adapter={mockAdapter} />,
    );
    expect(mockAdapter.renderMap).toHaveBeenCalledTimes(1);
    const call = vi.mocked(mockAdapter.renderMap).mock.calls[0]![0];
    expect(call.markers).toHaveLength(0);
  });
});
