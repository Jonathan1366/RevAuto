import { describe, expect, it } from "vitest";
import { getSketchfabVehicleModel, sketchfabVehicleModels } from "./sketchfab-vehicles";

describe("Sketchfab vehicle catalog", () => {
  it("contains 11 unique official embeds", () => {
    expect(sketchfabVehicleModels).toHaveLength(11);
    expect(new Set(sketchfabVehicleModels.map((model) => model.id)).size).toBe(11);
    expect(new Set(sketchfabVehicleModels.map((model) => model.fleetName)).size).toBe(11);
  });

  it("resolves an exact model and uses only the supplied catalog for fallbacks", () => {
    expect(getSketchfabVehicleModel("BYD Sealion 7")?.id).toBe("4eb4a93ae47b47f4b213dd89a0ad89f0");
    expect(getSketchfabVehicleModel("BYD M6")?.id).toBe("4eb4a93ae47b47f4b213dd89a0ad89f0");
    const firstFallback = getSketchfabVehicleModel("Toyota Avanza");
    const secondFallback = getSketchfabVehicleModel("Toyota Avanza");
    expect(firstFallback?.id).toBe(secondFallback?.id);
    expect(sketchfabVehicleModels).toContainEqual(firstFallback);
  });
});
