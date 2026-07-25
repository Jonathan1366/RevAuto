import type {
  CongestionLevel,
  Coordinates,
  NavigationRoute,
  NavigationStep,
  RouteDestination,
} from "@/types/domain";

interface SearchBoxFeature {
  id: string;
  geometry: { type: "Point"; coordinates: [number, number] };
  properties: {
    mapbox_id?: string;
    feature_type?: string;
    name?: string;
    name_preferred?: string;
    full_address?: string;
    place_formatted?: string;
    address?: string;
    maki?: string;
    poi_category?: string[];
    coordinates?: {
      routable_points?: Array<{ name?: string; longitude: number; latitude: number }>;
    };
  };
}

interface DirectionsLane {
  valid?: boolean;
  active?: boolean;
  indications?: string[];
}

interface DirectionsStep {
  distance: number;
  duration: number;
  name?: string;
  maneuver: {
    instruction?: string;
    type?: string;
    modifier?: string;
    location: [number, number];
  };
  intersections?: Array<{ lanes?: DirectionsLane[] }>;
}

interface DirectionsRoute {
  distance: number;
  duration: number;
  duration_typical?: number;
  geometry: GeoJSON.LineString;
  legs: Array<{
    steps?: DirectionsStep[];
    annotation?: {
      congestion?: CongestionLevel[];
      closure?: unknown[];
    };
    incidents?: unknown[];
  }>;
}

export interface MapboxRouteOptions {
  heading?: number | null;
  avoidManeuverRadius?: number;
  preferForward?: boolean;
}

class MapboxServiceError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = "MapboxServiceError";
  }
}

const jakartaLandmarks: RouteDestination[] = [
  { id: "poi-grand-indonesia", name: "Grand Indonesia", address: "Jl. M.H. Thamrin No.1, Jakarta Pusat", featureType: "poi", coordinates: { longitude: 106.8205, latitude: -6.1951 } },
  { id: "poi-central-park", name: "Central Park Mall", address: "Jl. Letjen S. Parman Kav. 28, Jakarta Barat", featureType: "poi", coordinates: { longitude: 106.7904, latitude: -6.1774 } },
  { id: "poi-plaza-indonesia", name: "Plaza Indonesia", address: "Jl. M.H. Thamrin Kav. 28-30, Jakarta Pusat", featureType: "poi", coordinates: { longitude: 106.8216, latitude: -6.1937 } },
  { id: "poi-mall-taman-anggrek", name: "Mall Taman Anggrek", address: "Jl. Letjen S. Parman Kav. 21, Jakarta Barat", featureType: "poi", coordinates: { longitude: 106.7921, latitude: -6.1786 } },
  { id: "poi-senayan-city", name: "Senayan City", address: "Jl. Asia Afrika Lot 19, Jakarta Pusat", featureType: "poi", coordinates: { longitude: 106.7973, latitude: -6.2272 } },
  { id: "poi-kota-kasablanka", name: "Kota Kasablanka", address: "Jl. Casablanca Raya Kav. 88, Jakarta Selatan", featureType: "poi", coordinates: { longitude: 106.8426, latitude: -6.2242 } },
];

function localLandmarkMatches(query: string) {
  const words = query.toLocaleLowerCase("id-ID").split(/\s+/).filter(Boolean);
  return jakartaLandmarks.filter((landmark) => {
    const haystack = `${landmark.name} ${landmark.address}`.toLocaleLowerCase("id-ID");
    return words.every((word) => haystack.includes(word));
  });
}

async function fetchMapboxJson<T>(url: URL, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal, headers: { Accept: "application/json" } });
  const body = await response.json().catch(() => null) as { message?: string; code?: string } | null;
  if (!response.ok) {
    throw new MapboxServiceError(body?.message ?? `Mapbox request gagal (${response.status})`, response.status);
  }
  return body as T;
}

export async function searchMapboxLocations(
  query: string,
  token: string,
  options: { proximity?: Coordinates; signal?: AbortSignal } = {},
) {
  const value = query.trim();
  if (value.length < 3) return [];

  const url = new URL("https://api.mapbox.com/search/searchbox/v1/forward");
  url.searchParams.set("q", value);
  url.searchParams.set("access_token", token);
  url.searchParams.set("auto_complete", "true");
  url.searchParams.set("country", "ID");
  url.searchParams.set("limit", "10");
  url.searchParams.set("language", "id");
  url.searchParams.set("types", "poi,category,address,street,place,city,locality,neighborhood,district");
  if (options.proximity) {
    url.searchParams.set("proximity", `${options.proximity.longitude},${options.proximity.latitude}`);
  }

  const localResults = localLandmarkMatches(value);
  let response: { features: SearchBoxFeature[] };
  try {
    response = await fetchMapboxJson<{ features: SearchBoxFeature[] }>(url, options.signal);
  } catch (error) {
    if (localResults.length > 0) return localResults.slice(0, 8);
    throw error;
  }
  const remoteResults = response.features
    .filter((feature) => feature.geometry?.type === "Point")
    .map<RouteDestination>((feature) => {
      const routablePoint = feature.properties.coordinates?.routable_points?.[0];
      return {
        id: feature.properties.mapbox_id ?? feature.id,
        name: feature.properties.name_preferred ?? feature.properties.name ?? "Lokasi tanpa nama",
        address: feature.properties.full_address ?? feature.properties.address ?? feature.properties.place_formatted ?? feature.properties.name ?? "",
        featureType: feature.properties.feature_type,
        categories: feature.properties.poi_category,
        icon: feature.properties.maki,
        coordinates: routablePoint
          ? { longitude: routablePoint.longitude, latitude: routablePoint.latitude }
          : { longitude: feature.geometry.coordinates[0], latitude: feature.geometry.coordinates[1] },
      };
    });
  const results = [...localResults, ...remoteResults];
  return results.filter((result, index) => results.findIndex((candidate) => candidate.id === result.id) === index).slice(0, 8);
}

function normalizeCongestion(value: unknown): CongestionLevel {
  return value === "low" || value === "moderate" || value === "heavy" || value === "severe" ? value : "unknown";
}

function congestionSummary(levels: CongestionLevel[]): CongestionLevel {
  const score: Record<CongestionLevel, number> = { unknown: 0, low: 1, moderate: 2, heavy: 3, severe: 4 };
  return levels.reduce<CongestionLevel>((worst, level) => score[level] > score[worst] ? level : worst, "unknown");
}

function mapSteps(route: DirectionsRoute): NavigationStep[] {
  return route.legs.flatMap((leg) => leg.steps ?? []).map((step) => {
    const intersectionWithLanes = step.intersections?.find((intersection) => intersection.lanes?.length);
    return {
      instruction: step.maneuver.instruction ?? step.name ?? "Lanjutkan perjalanan",
      name: step.name ?? "",
      distance: step.distance,
      duration: step.duration,
      maneuverType: step.maneuver.type ?? "continue",
      modifier: step.maneuver.modifier,
      coordinates: { longitude: step.maneuver.location[0], latitude: step.maneuver.location[1] },
      lanes: (intersectionWithLanes?.lanes ?? []).map((lane) => ({
        valid: Boolean(lane.valid),
        active: lane.active,
        indications: lane.indications ?? [],
      })),
    };
  });
}

function routeMetadata(route: DirectionsRoute, id: string) {
  const congestionSegments = route.legs
    .flatMap((leg) => leg.annotation?.congestion ?? [])
    .map(normalizeCongestion);
  return {
    id,
    distance: route.distance,
    duration: route.duration,
    typicalDuration: route.duration_typical,
    geometry: route.geometry,
    steps: mapSteps(route),
    congestion: congestionSummary(congestionSegments),
    congestionSegments,
    incidentCount: route.legs.reduce((sum, leg) => sum + (leg.incidents?.length ?? 0), 0),
    closureCount: route.legs.reduce((sum, leg) => sum + (leg.annotation?.closure?.length ?? 0), 0),
  };
}

function startsWithUTurn(route: DirectionsRoute) {
  return route.legs
    .flatMap((leg) => leg.steps ?? [])
    .slice(0, 2)
    .some((step) => step.maneuver.modifier?.includes("uturn"));
}

export async function calculateMapboxRoute(
  origin: Coordinates,
  destination: RouteDestination,
  token: string,
  signal?: AbortSignal,
  options: MapboxRouteOptions = {},
): Promise<NavigationRoute> {
  const coordinates = `${origin.longitude},${origin.latitude};${destination.coordinates.longitude},${destination.coordinates.latitude}`;
  const url = new URL(`https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${coordinates}`);
  url.searchParams.set("access_token", token);
  url.searchParams.set("alternatives", "true");
  url.searchParams.set("annotations", "distance,duration,speed,congestion,congestion_numeric,maxspeed,closure");
  url.searchParams.set("banner_instructions", "true");
  url.searchParams.set("depart_at", "now");
  url.searchParams.set("geometries", "geojson");
  url.searchParams.set("language", "id");
  url.searchParams.set("overview", "full");
  url.searchParams.set("roundabout_exits", "true");
  url.searchParams.set("steps", "true");
  url.searchParams.set("voice_instructions", "false");
  url.searchParams.set("voice_units", "metric");
  url.searchParams.set("continue_straight", "true");
  if (typeof options.heading === "number" && Number.isFinite(options.heading)) {
    const heading = ((Math.round(options.heading) % 360) + 360) % 360;
    url.searchParams.set("bearings", `${heading},60;`);
  }
  if (typeof options.avoidManeuverRadius === "number") {
    const radius = Math.max(1, Math.min(1_000, Math.round(options.avoidManeuverRadius)));
    url.searchParams.set("avoid_maneuver_radius", String(radius));
  }

  const response = await fetchMapboxJson<{ code: string; routes?: DirectionsRoute[]; message?: string }>(url, signal);
  const routes = response.routes ?? [];
  if (response.code !== "Ok" || routes.length === 0) {
    throw new MapboxServiceError(response.message ?? "Rute tidak ditemukan. Pilih tujuan lain.");
  }

  const forwardIndex = options.preferForward ? routes.findIndex((route) => !startsWithUTurn(route)) : 0;
  const primaryIndex = forwardIndex >= 0 ? forwardIndex : 0;
  const requestId = Date.now();
  const candidates = routes.map((route, index) => routeMetadata(route, `route-${requestId}-${index + 1}`));
  const primary = candidates[primaryIndex];

  return {
    ...primary,
    origin,
    destination,
    alternatives: candidates.filter((_, index) => index !== primaryIndex),
    createdAt: new Date().toISOString(),
  };
}

export function mapboxErrorMessage(error: unknown) {
  if (error instanceof DOMException && error.name === "AbortError") return null;
  if (error instanceof MapboxServiceError) return error.message;
  if (error instanceof TypeError) return "Tidak dapat terhubung ke Mapbox. Periksa koneksi internet dan pembatasan token.";
  return "Terjadi kendala saat memuat layanan navigasi.";
}
