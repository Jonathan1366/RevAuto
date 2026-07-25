"use client";

import {
  ArrowDownUp,
  Building2,
  Check,
  Fuel,
  Landmark,
  LoaderCircle,
  LocateFixed,
  MapPin,
  Navigation,
  Search,
  ShoppingBag,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useMapboxRouting } from "@/hooks/use-mapbox-routing";
import { mapboxErrorMessage, searchMapboxLocations } from "@/services/mapbox-service";
import { useAppStore } from "@/stores/use-app-store";
import type { RouteDestination } from "@/types/domain";

function routeDescription(distance: number, duration: number) {
  const kilometers = (distance / 1_000).toLocaleString("id-ID", { maximumFractionDigits: 1 });
  const minutes = Math.max(1, Math.round(duration / 60));
  return `${kilometers} km · ${minutes} menit · traffic live`;
}

function distanceBetween(origin: RouteDestination, destination: RouteDestination) {
  const earthRadiusKm = 6_371;
  const toRadians = (value: number) => value * Math.PI / 180;
  const latitudeDelta = toRadians(destination.coordinates.latitude - origin.coordinates.latitude);
  const longitudeDelta = toRadians(destination.coordinates.longitude - origin.coordinates.longitude);
  const originLatitude = toRadians(origin.coordinates.latitude);
  const destinationLatitude = toRadians(destination.coordinates.latitude);
  const haversine = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(originLatitude) * Math.cos(destinationLatitude) * Math.sin(longitudeDelta / 2) ** 2;
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function featureLabel(destination: RouteDestination) {
  if (destination.categories?.length) {
    return destination.categories
      .slice(0, 2)
      .map((category) => category.replaceAll("_", " "))
      .join(" · ");
  }
  const labels: Record<string, string> = {
    address: "Alamat",
    category: "Kategori tempat",
    city: "Kota",
    district: "Distrik",
    locality: "Area",
    neighborhood: "Kawasan",
    poi: "Tempat",
    street: "Jalan",
  };
  return labels[destination.featureType ?? ""] ?? "Lokasi";
}

interface DestinationSearchProps {
  defaultOrigin?: RouteDestination | null;
  onEnableGps: () => void;
}

const JAKARTA_CENTER = { longitude: 106.8272, latitude: -6.1754 };
const quickDestinationSearches = [
  { label: "Mall", query: "shopping mall Jakarta", icon: ShoppingBag },
  { label: "SPBU", query: "gas station Jakarta", icon: Fuel },
  { label: "EV charging", query: "EV charging station Jakarta", icon: Zap },
  { label: "Bengkel", query: "car repair Jakarta", icon: Wrench },
  { label: "Perkantoran", query: "office tower Jakarta", icon: Building2 },
  { label: "Landmark", query: "landmark Jakarta", icon: Landmark },
];

export function DestinationSearch({ defaultOrigin = null, onEnableGps }: DestinationSearchProps) {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  const requestRoute = useMapboxRouting();
  const clearRoute = useAppStore((state) => state.clearRoute);
  const routeStatus = useAppStore((state) => state.routeStatus);
  const routeOrigin = useAppStore((state) => state.routeOrigin);
  const routeDestination = useAppStore((state) => state.routeDestination);
  const setRouteOrigin = useAppStore((state) => state.setRouteOrigin);
  const deviceLocation = useAppStore((state) => state.deviceLocation);
  const locationStatus = useAppStore((state) => state.locationStatus);
  const locationError = useAppStore((state) => state.locationError);
  const [originQuery, setOriginQuery] = useState(routeOrigin?.name ?? defaultOrigin?.name ?? "");
  const [destinationQuery, setDestinationQuery] = useState(routeDestination?.name ?? "");
  const [originExpanded, setOriginExpanded] = useState(Boolean(routeDestination));
  const [selectedPlace, setSelectedPlace] = useState<RouteDestination | null>(null);
  const [activeField, setActiveField] = useState<"origin" | "destination" | null>(null);
  const [results, setResults] = useState<RouteDestination[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [gpsRequested, setGpsRequested] = useState(false);
  const requestNumber = useRef(0);
  const gpsApplied = useRef(false);

  const effectiveOrigin = routeOrigin ?? defaultOrigin;
  const activeQuery = activeField === "origin" ? originQuery : destinationQuery;
  const proximity = deviceLocation?.coordinates ?? effectiveOrigin?.coordinates ?? JAKARTA_CENTER;

  useEffect(() => {
    if (!routeOrigin && defaultOrigin) setRouteOrigin(defaultOrigin);
  }, [defaultOrigin, routeOrigin, setRouteOrigin]);

  useEffect(() => {
    if (routeOrigin && activeField !== "origin") setOriginQuery(routeOrigin.name);
  }, [activeField, routeOrigin]);

  useEffect(() => {
    if (!routeDestination || activeField === "destination") return;
    setDestinationQuery(routeDestination.name);
    setOriginExpanded(true);
  }, [activeField, routeDestination]);

  const buildRoute = useCallback(async (origin: RouteDestination, destination: RouteDestination) => {
    try {
      const route = await requestRoute(origin.coordinates, destination, undefined, origin);
      toast.success(`Rute ke ${destination.name} siap`, { description: routeDescription(route.distance, route.duration) });
    } catch (error) {
      const message = mapboxErrorMessage(error);
      if (message) toast.error("Rute belum berhasil dibuat", { description: message });
    }
  }, [requestRoute]);

  useEffect(() => {
    if (!gpsRequested || gpsApplied.current || locationStatus !== "live" || !deviceLocation) return;
    const gpsOrigin: RouteDestination = {
      id: "device-gps",
      name: "Lokasi GPS saat ini",
      address: `Akurasi ±${Math.round(deviceLocation.accuracy)} meter`,
      featureType: "gps",
      coordinates: deviceLocation.coordinates,
    };
    gpsApplied.current = true;
    setRouteOrigin(gpsOrigin);
    setOriginQuery(gpsOrigin.name);
    setActiveField(null);
  }, [deviceLocation, gpsRequested, locationStatus, setRouteOrigin]);

  useEffect(() => {
    const value = activeQuery.trim();
    const selectedName = activeField === "origin" ? effectiveOrigin?.name : (selectedPlace ?? routeDestination)?.name;
    if (!activeField || !token || value.length < 3 || value === selectedName) {
      setResults([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    const currentRequest = ++requestNumber.current;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const locations = await searchMapboxLocations(value, token, { proximity, signal: controller.signal });
        if (requestNumber.current === currentRequest) setResults(locations);
      } catch (error) {
        const message = mapboxErrorMessage(error);
        if (message && requestNumber.current === currentRequest) setSearchError(message);
      } finally {
        if (requestNumber.current === currentRequest) setSearching(false);
      }
    }, 380);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeField, activeQuery, effectiveOrigin?.name, proximity, routeDestination, selectedPlace, token]);

  const selectResult = (result: RouteDestination) => {
    setResults([]);
    setSearchError(null);
    if (activeField === "origin") {
      setRouteOrigin(result);
      setOriginQuery(result.name);
      setActiveField(null);
      gpsApplied.current = false;
      setGpsRequested(false);
      return;
    }
    clearRoute();
    setSelectedPlace(result);
    setDestinationQuery(result.name);
    setOriginExpanded(true);
    setActiveField(null);
    if (!effectiveOrigin) {
      setActiveField("origin");
      toast.info("Tentukan lokasi awal", { description: "Pilih titik awal atau gunakan GPS." });
    }
  };

  const resetDestination = () => {
    setDestinationQuery("");
    setActiveField(null);
    setResults([]);
    setSearchError(null);
    setSelectedPlace(null);
    setOriginExpanded(false);
    clearRoute();
  };

  const activateGps = () => {
    gpsApplied.current = false;
    setGpsRequested(true);
    onEnableGps();
  };

  const swapRoute = () => {
    const currentDestination = routeDestination ?? selectedPlace;
    if (!currentDestination || !effectiveOrigin) return;
    const nextOrigin = currentDestination;
    const nextDestination = effectiveOrigin;
    clearRoute();
    setRouteOrigin(nextOrigin);
    setOriginQuery(nextOrigin.name);
    setDestinationQuery(nextDestination.name);
    setSelectedPlace(nextDestination);
    setOriginExpanded(true);
    setActiveField(null);
  };

  const startSelectedRoute = async () => {
    if (!selectedPlace) return;
    if (!effectiveOrigin) {
      setOriginExpanded(true);
      setActiveField("origin");
      toast.info("Tentukan lokasi awal", { description: "Pilih titik awal atau gunakan GPS." });
      return;
    }
    setActiveField(null);
    await buildRoute(effectiveOrigin, selectedPlace);
  };

  const directDistance = selectedPlace && effectiveOrigin
    ? distanceBetween(effectiveOrigin, selectedPlace)
    : null;

  const gpsLabel = useMemo(() => {
    if (locationStatus === "requesting") return "Cari GPS";
    if (locationStatus === "live") return `GPS ±${Math.round(deviceLocation?.accuracy ?? 0)} m`;
    if (locationStatus === "denied") return "Izin GPS ditolak";
    return "Pakai GPS";
  }, [deviceLocation?.accuracy, locationStatus]);

  return (
    <div
      className={`route-search-shell unified-route-search ${originExpanded ? "expanded" : ""} ${activeField ? "open" : ""}`}
    >
      <div className={`route-search-primary ${activeField === "destination" ? "active" : ""}`}>
        <Search className="route-primary-icon" />
        <label className="sr-only" htmlFor="map-destination">Cari tujuan navigasi</label>
        <input
          id="map-destination"
          value={destinationQuery}
          onChange={(event) => { setDestinationQuery(event.target.value); setActiveField("destination"); }}
          onFocus={() => setActiveField("destination")}
          placeholder="Cari tujuan"
          autoComplete="off"
          aria-autocomplete="list"
          disabled={!token}
        />
        {(searching || routeStatus === "loading") && <LoaderCircle className="destination-spinner" />}
        {(destinationQuery || routeDestination) && routeStatus !== "loading" && (
          <button className="route-clear-button" onClick={resetDestination} aria-label="Hapus tujuan"><X /></button>
        )}
      </div>

      {originExpanded && (
        <div className="route-origin-expansion">
          <span className="route-origin-connector"><Navigation /></span>
          <div className={`route-origin-field ${activeField === "origin" ? "active" : ""}`}>
            <span className="route-field-dot" />
            <div>
              <small>MULAI DARI</small>
              <label className="sr-only" htmlFor="map-origin">Lokasi awal navigasi</label>
              <input
                id="map-origin"
                value={originQuery}
                onChange={(event) => { setOriginQuery(event.target.value); setActiveField("origin"); }}
                onFocus={() => setActiveField("origin")}
                placeholder="Pilih lokasi awal"
                autoComplete="off"
                disabled={!token}
              />
            </div>
          </div>

          <button
            className={`gps-origin-button ${locationStatus === "live" ? "live" : ""}`}
            onClick={activateGps}
            title={locationError ?? gpsLabel}
            aria-label={gpsLabel}
          >
            {locationStatus === "requesting" ? <LoaderCircle className="destination-spinner" /> : <LocateFixed />}
            <span>{gpsLabel}</span>
          </button>

          <button
            className="route-swap-button"
            onClick={swapRoute}
            disabled={!(routeDestination ?? selectedPlace) || !effectiveOrigin}
            aria-label="Tukar lokasi awal dan tujuan"
          >
            <ArrowDownUp />
          </button>
        </div>
      )}

      {activeField === "destination" && activeQuery.trim().length < 3 && (
          <div
            id="destination-discovery"
            className="destination-quick-search destination-disclosure"
            aria-label="Kategori tujuan populer"
          >
            <section>
              {quickDestinationSearches.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    onClick={() => {
                      setDestinationQuery(item.query);
                      setActiveField("destination");
                    }}
                  >
                    <Icon />{item.label}
                  </button>
                );
              })}
            </section>
          </div>
      )}

      {activeField && activeQuery.trim().length >= 3 && searching && (
          <div
            className="destination-search-status destination-disclosure"
            role="status"
            aria-live="polite"
          >
            <LoaderCircle />
            <span>
              <strong>Mencari tempat</strong>
              <small>Memeriksa nama dan alamat tujuan.</small>
            </span>
          </div>
      )}

      {activeField && activeQuery.trim().length >= 3 && (results.length > 0 || searchError || (!searching && results.length === 0)) && (
          <div
            id="destination-results"
            className="destination-results route-destination-results destination-disclosure"
            role="listbox"
          >
            {searchError && <div className="destination-error" role="alert">{searchError}</div>}
            {!searching && !searchError && results.length === 0 && <div className="destination-empty"><Search />Lokasi tidak ditemukan. Perjelas alamat.</div>}
            {results.map((result) => (
              <button key={result.id} role="option" aria-selected="false" onClick={() => selectResult(result)}>
                <span>{result.featureType === "gps" ? <LocateFixed /> : <MapPin />}</span>
                <div><strong>{result.name}</strong><small>{result.address}</small><em>{featureLabel(result)}</em></div>
                <Navigation />
              </button>
            ))}
          </div>
      )}

      {selectedPlace && routeStatus !== "loading" && routeStatus !== "ready" && !activeField && (
        <section className="place-preview-card" aria-label="Detail tempat terpilih">
          <header>
            <span><MapPin /></span>
            <div>
              <small>DESTINASI TERPILIH</small>
              <strong>{featureLabel(selectedPlace)}</strong>
            </div>
            <Check />
          </header>
          <div className="place-preview-copy">
            <h3>{selectedPlace.name}</h3>
            <p>{selectedPlace.address || "Alamat tersedia pada titik peta."}</p>
          </div>
          <dl>
            <div>
              <dt>Mulai dari</dt>
              <dd>{effectiveOrigin?.name ?? "Belum dipilih"}</dd>
            </div>
            <div>
              <dt>Jarak garis lurus</dt>
              <dd>{directDistance === null ? "—" : `${directDistance.toLocaleString("id-ID", { maximumFractionDigits: 1 })} km`}</dd>
            </div>
          </dl>
          <footer>
            <button className="place-secondary-action" onClick={resetDestination}>Ganti tujuan</button>
            <button className="button primary place-route-action" onClick={() => void startSelectedRoute()}>
              <Navigation />Mulai rute
            </button>
          </footer>
        </section>
      )}

      {selectedPlace && routeStatus === "loading" && (
        <section className="route-calculation-card" role="status" aria-live="polite">
          <LoaderCircle />
          <span>
            <small>RUTE LIVE</small>
            <strong>Menghitung rute</strong>
            <em>Memeriksa waktu, jarak, alternatif, dan kondisi lalu lintas.</em>
          </span>
        </section>
      )}
    </div>
  );
}
