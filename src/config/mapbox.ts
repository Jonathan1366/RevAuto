import type { Map as MapboxMap } from "mapbox-gl";
import type { MapLightPreset } from "@/types/domain";

export const DEFAULT_MAPBOX_STYLE = "mapbox://styles/jonathanfe/cmrw6mixo00if01sc1lk851h1";

export function lightPresetForTime(date = new Date()): MapLightPreset {
  const hour = date.getHours() + date.getMinutes() / 60;
  if (hour >= 5 && hour < 7) return "dawn";
  if (hour >= 7 && hour < 17) return "day";
  if (hour >= 17 && hour < 19) return "dusk";
  return "night";
}

export function applyRevAutoBasemap(map: MapboxMap, lightPreset = lightPresetForTime()) {
  const settings: Array<[string, string | number | boolean]> = [
    ["lightPreset", lightPreset],
    ["theme", "default"],
    ["showPlaceLabels", true],
    ["showPointOfInterestLabels", true],
    ["showRoadLabels", true],
    ["showTransitLabels", true],
    ["showPedestrianRoads", true],
    ["show3dObjects", true],
    ["show3dBuildings", true],
    ["show3dTrees", true],
    ["show3dLandmarks", true],
    ["show3dFacades", true],
    ["showLandmarkIcons", true],
    ["showLandmarkIconLabels", true],
    ["showAdminBoundaries", true],
    ["showIndoor", false],
    ["showIndoorLabels", false],
    ["densityPointOfInterestLabels", 3],
    ["backgroundPointOfInterestLabels", "circle"],
    ["colorModePointOfInterestLabels", "default"],
    ["fuelingStationModePointOfInterestLabels", "default"],
  ];

  for (const [property, value] of settings) {
    try {
      map.setConfigProperty("basemap", property, value);
    } catch {
      // A custom style can omit a recently introduced Standard config property.
    }
  }
}
