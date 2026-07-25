import { afterEach, describe, expect, it, vi } from "vitest";
import { calculateMapboxRoute, searchMapboxLocations } from "./mapbox-service";

afterEach(() => vi.unstubAllGlobals());

describe("Mapbox services", () => {
  it("searches globally with proximity bias", async () => {
    let requestedUrl: URL | null = null;
    const fetchMock = vi.fn(async (input: URL) => {
      requestedUrl = input;
      return ({
      ok: true,
      json: async () => ({
        features: [{
          id: "address.1",
          geometry: { type: "Point", coordinates: [106.82, -6.18] },
          properties: { mapbox_id: "mbx.1", name: "Monas", full_address: "Gambir, Jakarta" },
        }],
      }),
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const results = await searchMapboxLocations("Monas", "pk.test", {
      proximity: { longitude: 106.8, latitude: -6.2 },
    });

    expect(results[0]).toMatchObject({ name: "Monas", address: "Gambir, Jakarta" });
    const url = new URL(String(requestedUrl));
    expect(url.pathname).toBe("/search/searchbox/v1/forward");
    expect(url.searchParams.get("proximity")).toBe("106.8,-6.2");
    expect(url.searchParams.get("types")).toContain("poi");
    expect(url.searchParams.get("country")).toBe("ID");
  });

  it("keeps critical Jakarta landmarks searchable when remote geocoding is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("offline"); }));
    const results = await searchMapboxLocations("Grand Indonesia", "pk.test");
    expect(results[0]).toMatchObject({
      id: "poi-grand-indonesia",
      name: "Grand Indonesia",
      featureType: "poi",
    });
  });

  it("maps a traffic-aware route, maneuvers, alternatives, and incidents", async () => {
    const primary = {
      distance: 7_450,
      duration: 1_080,
      duration_typical: 900,
      geometry: { type: "LineString", coordinates: [[106.8, -6.2], [106.82, -6.18]] },
      legs: [{
        steps: [{
          distance: 7_450,
          duration: 1_080,
          name: "Jalan Merdeka",
          maneuver: { instruction: "Lanjutkan ke Jalan Merdeka", type: "continue", modifier: "straight", location: [106.8, -6.2] },
          intersections: [{ lanes: [{ valid: true, active: true, indications: ["straight"] }] }],
        }],
        annotation: { congestion: ["heavy"], closure: [] },
        incidents: [{ id: "incident-1" }],
      }],
    };
    const alternative = { ...primary, distance: 8_100, duration: 1_200, legs: [{ ...primary.legs[0], incidents: [] }] };
    let requestedUrl: URL | null = null;
    const fetchMock = vi.fn(async (input: URL) => {
      requestedUrl = input;
      return { ok: true, json: async () => ({ code: "Ok", routes: [primary, alternative] }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    const route = await calculateMapboxRoute(
      { longitude: 106.8, latitude: -6.2 },
      { id: "destination", name: "Monas", address: "Jakarta", coordinates: { longitude: 106.82, latitude: -6.18 } },
      "pk.test",
    );

    expect(route.distance).toBe(7_450);
    expect(route.congestion).toBe("heavy");
    expect(route.incidentCount).toBe(1);
    expect(route.alternatives).toHaveLength(1);
    expect(route.alternatives[0].steps[0].instruction).toContain("Jalan Merdeka");
    expect(route.steps[0].lanes[0].valid).toBe(true);
    const url = new URL(String(requestedUrl));
    expect(url.pathname).toContain("/directions/v5/mapbox/driving-traffic/");
    expect(url.searchParams.get("language")).toBe("id");
    expect(url.searchParams.get("alternatives")).toBe("true");
    expect(url.searchParams.get("continue_straight")).toBe("true");
  });

  it("biases a GPS reroute toward the vehicle heading and avoids an immediate U-turn", async () => {
    const uTurn = {
      distance: 2_000,
      duration: 300,
      geometry: { type: "LineString", coordinates: [[106.8, -6.2], [106.79, -6.2]] },
      legs: [{
        steps: [{
          distance: 2_000,
          duration: 300,
          name: "Jalan Lama",
          maneuver: { instruction: "Putar balik", type: "turn", modifier: "uturn", location: [106.8, -6.2] },
          intersections: [],
        }],
        annotation: { congestion: ["moderate"], closure: [] },
        incidents: [],
      }],
    };
    const forward = {
      ...uTurn,
      distance: 2_300,
      duration: 330,
      geometry: { type: "LineString", coordinates: [[106.8, -6.2], [106.82, -6.2]] },
      legs: [{
        ...uTurn.legs[0],
        steps: [{
          ...uTurn.legs[0].steps[0],
          name: "Jalan Lurus",
          maneuver: { instruction: "Lanjutkan lurus", type: "continue", modifier: "straight", location: [106.8, -6.2] },
        }],
      }],
    };
    let requestedUrl: URL | null = null;
    vi.stubGlobal("fetch", vi.fn(async (input: URL) => {
      requestedUrl = input;
      return { ok: true, json: async () => ({ code: "Ok", routes: [uTurn, forward] }) };
    }));

    const route = await calculateMapboxRoute(
      { longitude: 106.8, latitude: -6.2 },
      { id: "destination", name: "Tujuan", address: "Jakarta", coordinates: { longitude: 106.82, latitude: -6.2 } },
      "pk.test",
      undefined,
      { heading: 92, avoidManeuverRadius: 120, preferForward: true },
    );

    expect(route.steps[0].instruction).toBe("Lanjutkan lurus");
    const url = new URL(String(requestedUrl));
    expect(url.searchParams.get("bearings")).toBe("92,60;");
    expect(url.searchParams.get("avoid_maneuver_radius")).toBe("120");
  });
});
