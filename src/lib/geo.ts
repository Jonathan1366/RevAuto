import type { Coordinates, NavigationStep } from "@/types/domain";

const EARTH_RADIUS_METERS = 6_371_000;

function toRadians(value: number) {
  return value * Math.PI / 180;
}

function toDegrees(value: number) {
  return value * 180 / Math.PI;
}

export function haversineDistance(a: Coordinates, b: Coordinates) {
  const latitudeDelta = toRadians(b.latitude - a.latitude);
  const longitudeDelta = toRadians(b.longitude - a.longitude);
  const latitudeA = toRadians(a.latitude);
  const latitudeB = toRadians(b.latitude);
  const sinLatitude = Math.sin(latitudeDelta / 2);
  const sinLongitude = Math.sin(longitudeDelta / 2);
  const value = sinLatitude ** 2 + Math.cos(latitudeA) * Math.cos(latitudeB) * sinLongitude ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

export function bearingBetween(a: Coordinates, b: Coordinates) {
  const latitudeA = toRadians(a.latitude);
  const latitudeB = toRadians(b.latitude);
  const longitudeDelta = toRadians(b.longitude - a.longitude);
  const y = Math.sin(longitudeDelta) * Math.cos(latitudeB);
  const x = Math.cos(latitudeA) * Math.sin(latitudeB) - Math.sin(latitudeA) * Math.cos(latitudeB) * Math.cos(longitudeDelta);
  return (toDegrees(Math.atan2(y, x)) + 360) % 360;
}

export function pointAlongLine(line: GeoJSON.LineString, progress: number) {
  const coordinates = line.coordinates;
  if (coordinates.length === 0) return { coordinates: { longitude: 0, latitude: 0 }, bearing: 0 };
  if (coordinates.length === 1) return { coordinates: { longitude: coordinates[0][0], latitude: coordinates[0][1] }, bearing: 0 };

  const segments = coordinates.slice(1).map((coordinate, index) => {
    const from = { longitude: coordinates[index][0], latitude: coordinates[index][1] };
    const to = { longitude: coordinate[0], latitude: coordinate[1] };
    return { from, to, distance: haversineDistance(from, to) };
  });
  const totalDistance = segments.reduce((sum, segment) => sum + segment.distance, 0);
  const targetDistance = Math.max(0, Math.min(1, progress)) * totalDistance;
  let traversed = 0;

  for (const segment of segments) {
    if (traversed + segment.distance >= targetDistance) {
      const fraction = segment.distance === 0 ? 0 : (targetDistance - traversed) / segment.distance;
      return {
        coordinates: {
          longitude: segment.from.longitude + (segment.to.longitude - segment.from.longitude) * fraction,
          latitude: segment.from.latitude + (segment.to.latitude - segment.from.latitude) * fraction,
        },
        bearing: bearingBetween(segment.from, segment.to),
      };
    }
    traversed += segment.distance;
  }

  const last = segments.at(-1)!;
  return { coordinates: last.to, bearing: bearingBetween(last.from, last.to) };
}

export interface SnappedRoutePoint {
  coordinates: Coordinates;
  distance: number;
  progress: number;
  bearing: number;
}

function projectPointToSegment(point: Coordinates, from: Coordinates, to: Coordinates) {
  const latitudeScale = Math.cos(toRadians((from.latitude + to.latitude + point.latitude) / 3));
  const fromX = from.longitude * latitudeScale;
  const fromY = from.latitude;
  const toX = to.longitude * latitudeScale;
  const toY = to.latitude;
  const pointX = point.longitude * latitudeScale;
  const pointY = point.latitude;
  const deltaX = toX - fromX;
  const deltaY = toY - fromY;
  const lengthSquared = deltaX ** 2 + deltaY ** 2;
  const fraction = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1,
    ((pointX - fromX) * deltaX + (pointY - fromY) * deltaY) / lengthSquared,
  ));
  return {
    fraction,
    coordinates: {
      longitude: from.longitude + (to.longitude - from.longitude) * fraction,
      latitude: from.latitude + (to.latitude - from.latitude) * fraction,
    },
  };
}

export function nearestPointOnLine(line: GeoJSON.LineString, point: Coordinates): SnappedRoutePoint | null {
  if (line.coordinates.length === 0) return null;
  if (line.coordinates.length === 1) {
    const coordinates = { longitude: line.coordinates[0][0], latitude: line.coordinates[0][1] };
    return { coordinates, distance: haversineDistance(point, coordinates), progress: 0, bearing: 0 };
  }

  const segments = line.coordinates.slice(1).map((coordinate, index) => {
    const from = { longitude: line.coordinates[index][0], latitude: line.coordinates[index][1] };
    const to = { longitude: coordinate[0], latitude: coordinate[1] };
    return { from, to, distance: haversineDistance(from, to) };
  });
  const totalDistance = segments.reduce((sum, segment) => sum + segment.distance, 0);
  let traversed = 0;
  let nearest: SnappedRoutePoint | null = null;

  for (const segment of segments) {
    const projected = projectPointToSegment(point, segment.from, segment.to);
    const distance = haversineDistance(point, projected.coordinates);
    const routeDistance = traversed + segment.distance * projected.fraction;
    if (!nearest || distance < nearest.distance) {
      nearest = {
        coordinates: projected.coordinates,
        distance,
        progress: totalDistance === 0 ? 0 : routeDistance / totalDistance,
        bearing: bearingBetween(segment.from, segment.to),
      };
    }
    traversed += segment.distance;
  }
  return nearest;
}

export function boundsForLine(line: GeoJSON.LineString): [[number, number], [number, number]] {
  const longitudes = line.coordinates.map((coordinate) => coordinate[0]);
  const latitudes = line.coordinates.map((coordinate) => coordinate[1]);
  return [[Math.min(...longitudes), Math.min(...latitudes)], [Math.max(...longitudes), Math.max(...latitudes)]];
}

export function stepAtProgress(steps: NavigationStep[], totalDistance: number, progress: number) {
  if (steps.length === 0) return { step: null, stepIndex: -1, distanceIntoStep: 0, distanceRemaining: 0 };
  const travelled = Math.max(0, Math.min(1, progress)) * totalDistance;
  let traversed = 0;
  for (const [stepIndex, step] of steps.entries()) {
    const isLastStep = stepIndex === steps.length - 1;
    if (travelled < traversed + step.distance || isLastStep) {
      const distanceIntoStep = Math.max(0, travelled - traversed);
      return { step, stepIndex, distanceIntoStep, distanceRemaining: Math.max(0, step.distance - distanceIntoStep) };
    }
    traversed += step.distance;
  }
  return { step: steps.at(-1)!, stepIndex: steps.length - 1, distanceIntoStep: steps.at(-1)!.distance, distanceRemaining: 0 };
}

/**
 * Mapbox attaches a maneuver to the beginning of each step, while the step
 * distance describes the road segment after that maneuver. Guidance therefore
 * needs to announce the next step while the vehicle is still on the current
 * segment. Once the segment boundary is crossed, the following maneuver is
 * promoted immediately.
 */
export function maneuverGuidanceAtProgress(steps: NavigationStep[], totalDistance: number, progress: number) {
  const segment = stepAtProgress(steps, totalDistance, progress);
  if (!segment.step || segment.stepIndex < 0) {
    return {
      currentStep: null,
      currentStepIndex: -1,
      nextStep: null,
      segmentStep: null,
      distanceToCurrent: 0,
      distanceToNext: 0,
    };
  }

  const currentStepIndex = Math.min(segment.stepIndex + 1, steps.length - 1);
  const currentStep = steps[currentStepIndex] ?? segment.step;
  const nextStep = steps[currentStepIndex + 1] ?? null;

  return {
    currentStep,
    currentStepIndex,
    nextStep,
    segmentStep: segment.step,
    distanceToCurrent: segment.distanceRemaining,
    distanceToNext: nextStep ? currentStep.distance : 0,
  };
}
