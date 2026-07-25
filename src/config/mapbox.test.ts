import { describe, expect, it, vi } from "vitest";
import { applyRevAutoBasemap, lightPresetForTime } from "./mapbox";

describe("Mapbox production configuration", () => {
  it("selects the correct automatic light preset", () => {
    expect(lightPresetForTime(new Date("2026-07-22T05:30:00"))).toBe("dawn");
    expect(lightPresetForTime(new Date("2026-07-22T12:00:00"))).toBe("day");
    expect(lightPresetForTime(new Date("2026-07-22T17:30:00"))).toBe("dusk");
    expect(lightPresetForTime(new Date("2026-07-22T22:00:00"))).toBe("night");
  });

  it("enables driver-facing Standard basemap features", () => {
    const setConfigProperty = vi.fn();
    applyRevAutoBasemap({ setConfigProperty } as never, "night");
    expect(setConfigProperty).toHaveBeenCalledWith("basemap", "lightPreset", "night");
    expect(setConfigProperty).toHaveBeenCalledWith("basemap", "theme", "default");
    expect(setConfigProperty).toHaveBeenCalledWith("basemap", "show3dObjects", true);
    expect(setConfigProperty).toHaveBeenCalledWith("basemap", "showPointOfInterestLabels", true);
    expect(setConfigProperty).toHaveBeenCalledWith("basemap", "fuelingStationModePointOfInterestLabels", "default");
    expect(setConfigProperty).toHaveBeenCalledWith("basemap", "showIndoor", false);
  });
});
