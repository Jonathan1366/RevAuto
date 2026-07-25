import { describe, expect, it } from "vitest";
import {
  boundsForLine,
  haversineDistance,
  maneuverGuidanceAtProgress,
  nearestPointOnLine,
  pointAlongLine,
  stepAtProgress,
} from "./geo";

describe("navigation geometry", () => {
  const line: GeoJSON.LineString = {
    type: "LineString",
    coordinates: [[106.8, -6.2], [106.81, -6.2], [106.82, -6.19]],
  };

  it("interpolates a stable position and bearing along a route", () => {
    const midpoint = pointAlongLine(line, 0.5);
    expect(midpoint.coordinates.longitude).toBeGreaterThan(106.8);
    expect(midpoint.coordinates.longitude).toBeLessThan(106.82);
    expect(midpoint.bearing).toBeGreaterThanOrEqual(0);
    expect(midpoint.bearing).toBeLessThan(360);
  });

  it("calculates route bounds and distance", () => {
    expect(boundsForLine(line)).toEqual([[106.8, -6.2], [106.82, -6.19]]);
    expect(haversineDistance(
      { longitude: 106.8, latitude: -6.2 },
      { longitude: 106.81, latitude: -6.2 },
    )).toBeGreaterThan(1_000);
  });

  it("selects the current maneuver from progress", () => {
    const first = { instruction: "Lurus", name: "A", distance: 600, duration: 60, maneuverType: "continue", coordinates: { longitude: 0, latitude: 0 }, lanes: [] };
    const second = { ...first, instruction: "Belok kanan", distance: 400 };
    expect(stepAtProgress([first, second], 1_000, 0.2).step?.instruction).toBe("Lurus");
    expect(stepAtProgress([first, second], 1_000, 0.8).step?.instruction).toBe("Belok kanan");
  });

  it("announces a turn before the intersection and promotes the following maneuver at the boundary", () => {
    const depart = { instruction: "Mulai ke utara", name: "Jalan awal", distance: 600, duration: 60, maneuverType: "depart", coordinates: { longitude: 0, latitude: 0 }, lanes: [] };
    const turnLeft = { ...depart, instruction: "Belok kiri", name: "Jalan Kelinci", distance: 250, maneuverType: "turn", modifier: "left" };
    const turnRight = { ...depart, instruction: "Belok kanan", name: "Jalan Pintu Air", distance: 150, maneuverType: "turn", modifier: "right" };

    const beforeTurn = maneuverGuidanceAtProgress([depart, turnLeft, turnRight], 1_000, 0.2);
    expect(beforeTurn.currentStep?.instruction).toBe("Belok kiri");
    expect(beforeTurn.distanceToCurrent).toBe(400);
    expect(beforeTurn.nextStep?.instruction).toBe("Belok kanan");
    expect(beforeTurn.distanceToNext).toBe(250);

    const atTurn = maneuverGuidanceAtProgress([depart, turnLeft, turnRight], 1_000, 0.6);
    expect(atTurn.currentStep?.instruction).toBe("Belok kanan");
    expect(atTurn.distanceToCurrent).toBe(250);
  });

  it("snaps a GPS point to the nearest route segment", () => {
    const snapped = nearestPointOnLine(line, { longitude: 106.809, latitude: -6.199 });
    expect(snapped).not.toBeNull();
    expect(snapped!.distance).toBeLessThan(200);
    expect(snapped!.progress).toBeGreaterThan(0);
    expect(snapped!.progress).toBeLessThan(1);
    expect(snapped!.coordinates.latitude).toBeCloseTo(-6.2, 3);
  });
});
