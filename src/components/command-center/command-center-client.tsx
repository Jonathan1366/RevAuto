"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BatteryCharging,
  CarFront,
  Check,
  Clock3,
  Filter,
  Gauge,
  MapPin,
  Navigation,
  Play,
  Phone,
  Route,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  TriangleAlert,
  Wrench,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { SimulatedMap } from "@/components/map/simulated-map";
import { Button, StatusBadge } from "@/components/ui/primitives";
import { SelectMenu } from "@/components/ui/select-menu";
import { vehicles, workshops } from "@/data/mock-data";
import { useMapboxRouting } from "@/hooks/use-mapbox-routing";
import { useDeviceGeolocation } from "@/hooks/use-device-geolocation";
import { useLiveNavigation } from "@/hooks/use-live-navigation";
import { filterWorkshops, sortWorkshops, type WorkshopSort } from "@/lib/workshop-utils";
import { mapboxErrorMessage } from "@/services/mapbox-service";
import { useAppStore } from "@/stores/use-app-store";
import type { CongestionLevel, DeviceLocation } from "@/types/domain";
import { DestinationSearch } from "./destination-search";
import { NavigationHud } from "./navigation-hud";

const MapboxLive = dynamic(() => import("@/components/map/mapbox-live"), {
  ssr: false,
  loading: () => null,
});

// Keep the boot cover scoped to the first Mapbox initialization in this
// browser session. Client-side moves between map pages reuse the ready state.
let mapBootCompleted = false;

function formatDistance(meters: number) {
  return (meters / 1_000).toLocaleString("id-ID", { maximumFractionDigits: 1 });
}

function formatDuration(seconds: number) {
  return Math.max(1, Math.round(seconds / 60));
}

function congestionMeta(congestion: CongestionLevel) {
  if (congestion === "severe") return { label: "Sangat padat", tone: "danger" as const };
  if (congestion === "heavy") return { label: "Padat", tone: "danger" as const };
  if (congestion === "moderate") return { label: "Sedang", tone: "warning" as const };
  if (congestion === "low") return { label: "Lancar", tone: "success" as const };
  return { label: "Live", tone: "info" as const };
}

const workshopSortOptions = [
  { value: "recommended", label: "Rekomendasi terbaik" },
  { value: "distance", label: "Jarak terdekat" },
  { value: "response", label: "Respons tercepat" },
  { value: "stock", label: "Stok terlengkap" },
  { value: "rating", label: "Rating tertinggi" },
] as const;

export function CommandCenterClient({ navigationPage = false }: { navigationPage?: boolean }) {
  const router = useRouter();
  useLiveNavigation();
  const { startTracking } = useDeviceGeolocation();

  const [query, setQuery] = useState("");
  const [openOnly, setOpenOnly] = useState(true);
  const [stockOnly, setStockOnly] = useState(false);
  const [evOnly, setEvOnly] = useState(false);
  const [sort, setSort] = useState<WorkshopSort>("recommended");
  const [panelOpen, setPanelOpen] = useState(true);
  const [gpsNavigationRequested, setGpsNavigationRequested] = useState(false);
  const [navigationClosing, setNavigationClosing] = useState(false);
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  const simulatedMapEnabled = process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_USE_SIMULATED_MAP === "true";
  const liveMapEnabled = Boolean(token) && !simulatedMapEnabled;
  const demoDataEnabled = simulatedMapEnabled;
  const [mapReady, setMapReady] = useState(() => !liveMapEnabled || mapBootCompleted);
  const markMapReady = useCallback(() => {
    mapBootCompleted = true;
    setMapReady(true);
  }, []);
  const requestRoute = useMapboxRouting();

  const selectedVehicleId = useAppStore((state) => state.selectedVehicleId);
  const selectedWorkshopId = useAppStore((state) => state.selectedWorkshopId);
  const selectWorkshop = useAppStore((state) => state.selectWorkshop);
  const routeActive = useAppStore((state) => state.routeActive);
  const activeRoute = useAppStore((state) => state.activeRoute);
  const routeStatus = useAppStore((state) => state.routeStatus);
  const routeError = useAppStore((state) => state.routeError);
  const routeOrigin = useAppStore((state) => state.routeOrigin);
  const createRoute = useAppStore((state) => state.createRoute);
  const navigationActive = useAppStore((state) => state.navigationActive);
  const deviceLocation = useAppStore((state) => state.deviceLocation);
  const locationStatus = useAppStore((state) => state.locationStatus);
  const locationError = useAppStore((state) => state.locationError);
  const selectRouteAlternative = useAppStore((state) => state.selectRouteAlternative);
  const openActiveNavigation = useCallback((mode: "simulation" | "gps") => {
    router.push(`/navigation?mode=${mode}`);
  }, [router]);

  useEffect(() => {
    if (activeRoute) router.prefetch("/navigation");
  }, [activeRoute, router]);

  useEffect(() => {
    if (!navigationPage || navigationActive || !activeRoute) return;
    const requestedMode = new URLSearchParams(window.location.search).get("mode");
    if (requestedMode !== "simulation" && requestedMode !== "gps") return;
    useAppStore.getState().startNavigation(requestedMode);
    window.history.replaceState(window.history.state, "", "/navigation");
  }, [activeRoute, navigationActive, navigationPage]);

  const vehicle = vehicles.find((item) => item.id === selectedVehicleId) ?? vehicles[0];
  const vehicleOrigin = useMemo(() => ({
    id: `vehicle-${vehicle.id}`,
    name: `${vehicle.plate} · Posisi kendaraan`,
    address: `${vehicle.area} · telematics armada`,
    coordinates: vehicle.coordinates,
    featureType: "vehicle",
  }), [vehicle]);
  const selectedWorkshop = workshops.find((item) => item.id === selectedWorkshopId);
  const filtered = useMemo(
    () => sortWorkshops(filterWorkshops(workshops, { query, openOnly, stockOnly, evOnly }), sort),
    [evOnly, openOnly, query, sort, stockOnly],
  );

  const launchGpsNavigation = useCallback(async (location: DeviceLocation) => {
    if (!activeRoute) return;
    const gpsOrigin = {
      id: "device-gps",
      name: "Lokasi GPS saat ini",
      address: `Akurasi ±${Math.round(location.accuracy)} meter`,
      coordinates: location.coordinates,
      featureType: "gps",
      };
    try {
      await requestRoute(location.coordinates, activeRoute.destination, undefined, gpsOrigin);
      openActiveNavigation("gps");
      toast.success("Navigasi GPS aktif", { description: `Rute dimulai dari posisi aktual · akurasi ±${Math.round(location.accuracy)} meter.` });
    } catch (error) {
      const message = mapboxErrorMessage(error);
      if (message) toast.error("Navigasi GPS belum dapat dimulai", { description: message });
    }
  }, [activeRoute, openActiveNavigation, requestRoute]);

  useEffect(() => {
    if (!gpsNavigationRequested) return;
    if (locationStatus === "live" && deviceLocation) {
      setGpsNavigationRequested(false);
      void launchGpsNavigation(deviceLocation);
    } else if (locationStatus === "denied" || locationStatus === "error" || locationStatus === "unsupported") {
      setGpsNavigationRequested(false);
      toast.error("GPS belum dapat diaktifkan", { description: locationError ?? "Periksa izin lokasi perangkat." });
    }
  }, [deviceLocation, gpsNavigationRequested, launchGpsNavigation, locationError, locationStatus]);

  const beginRoute = async () => {
    const workshop = selectedWorkshop ?? filtered[0];
    if (!workshop) return;
    if (!selectedWorkshopId) selectWorkshop(workshop.id);

    if (!token) {
      createRoute();
      toast.info("Rute sementara disiapkan", { description: "Traffic dan ETA live sedang tidak tersedia." });
      return;
    }

    try {
      const origin = routeOrigin ?? (deviceLocation && locationStatus === "live" ? {
        id: "device-gps",
        name: "Lokasi GPS saat ini",
        address: `Akurasi ±${Math.round(deviceLocation.accuracy)} meter`,
        coordinates: deviceLocation.coordinates,
        featureType: "gps",
      } : vehicleOrigin);
      const route = await requestRoute(origin.coordinates, {
        id: `workshop-${workshop.id}`,
        name: workshop.name,
        address: workshop.address,
        coordinates: workshop.coordinates,
        featureType: "workshop",
      }, undefined, origin);
      toast.success("Rute tercepat berhasil disiapkan", {
        description: `${formatDistance(route.distance)} km · ${formatDuration(route.duration)} menit · traffic live`,
      });
    } catch (error) {
      const message = mapboxErrorMessage(error);
      if (message) toast.error("Rute belum berhasil dibuat", { description: message });
    }
  };

  const startGpsNavigation = () => {
    if (locationStatus === "live" && deviceLocation) {
      void launchGpsNavigation(deviceLocation);
      return;
    }
    setGpsNavigationRequested(true);
    startTracking();
  };

  const routeTraffic = congestionMeta(activeRoute?.congestion ?? "unknown");
  const routeChoices = useMemo(() => {
    if (!activeRoute) return [];
    return [
      {
        id: activeRoute.id,
        distance: activeRoute.distance,
        duration: activeRoute.duration,
        congestion: activeRoute.congestion,
        selected: true,
      },
      ...activeRoute.alternatives.map((route) => ({
        id: route.id,
        distance: route.distance,
        duration: route.duration,
        congestion: route.congestion,
        selected: false,
      })),
    ].sort((first, second) => first.duration - second.duration);
  }, [activeRoute]);
  const fastestDuration = routeChoices[0]?.duration ?? 0;
  const eta = activeRoute
    ? new Date(Date.now() + activeRoute.duration * 1_000).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
    : "—";
  const startPreviewNavigation = () => {
    useAppStore.getState().startNavigation("simulation");
    openActiveNavigation("simulation");
  };

  return (
    <div className="command-center">
      <div className="map-surface">
        {simulatedMapEnabled ? (
          <SimulatedMap />
        ) : liveMapEnabled ? (
          <MapboxLive onReady={markMapReady} />
        ) : (
          <div className="map-configuration-error" role="alert">
            <TriangleAlert />
            <div><strong>Layanan peta belum tersedia</strong><span>Hubungi administrator.</span></div>
          </div>
        )}
      </div>

      {!navigationPage && !navigationActive && <div className="command-top-panel">
        <DestinationSearch defaultOrigin={demoDataEnabled ? vehicleOrigin : null} onEnableGps={startTracking} />
      </div>}

      {routeError && <div className="route-error-banner" role="alert"><TriangleAlert size={14} />{routeError}</div>}

      {!navigationPage && demoDataEnabled && !navigationActive && (
        <motion.aside
          className={`workshop-panel ${panelOpen ? "" : "closed"}`}
          initial={false}
          animate={{ x: 0, opacity: 1 }}
        >
          <div className="panel-drag"><button onClick={() => setPanelOpen(!panelOpen)}><ArrowLeft size={14} /></button></div>
          <div className="workshop-panel-inner">
            <div className="panel-title">
              <div><span className="eyebrow">NEARBY SERVICE NETWORK</span><h2>Bengkel di sekitar</h2></div>
              <StatusBadge tone="success">{filtered.length} tersedia</StatusBadge>
            </div>
            <div className="map-search-box">
              <Search size={16} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nama, area, layanan, spare part…" />
              <button aria-label="Filter bengkel"><SlidersHorizontal size={15} /></button>
            </div>
            <div className="map-filters">
              <button className={openOnly ? "active" : ""} onClick={() => setOpenOnly(!openOnly)}>Buka sekarang</button>
              <button className={stockOnly ? "active" : ""} onClick={() => setStockOnly(!stockOnly)}>Stok tersedia</button>
              <button className={evOnly ? "active" : ""} onClick={() => setEvOnly(!evOnly)}>EV capable</button>
            </div>
            <div className="workshop-sort">
              <span>DIURUTKAN</span>
              <SelectMenu
                value={sort}
                options={workshopSortOptions}
                onValueChange={setSort}
                ariaLabel="Urutkan bengkel pada peta"
              />
            </div>
            <div className="workshop-scroll">
              {filtered.map((workshop, index) => (
                <motion.button
                  layout
                  key={workshop.id}
                  className={`map-workshop-card ${selectedWorkshopId === workshop.id ? "selected" : ""}`}
                  onClick={() => selectWorkshop(workshop.id)}
                  whileHover={{ x: 3 }}
                >
                  <div className="workshop-rank"><BuildingIcon /><span>{index + 1}</span></div>
                  <div className="workshop-card-info">
                    <div>
                      <strong>{workshop.name}</strong>
                      <StatusBadge tone={workshop.capacity === "Tersedia" ? "success" : "warning"}>{workshop.capacity}</StatusBadge>
                    </div>
                    <span>{workshop.tier} Partner · {workshop.area}</span>
                    <div className="workshop-facts">
                      <span><MapPin />{workshop.distance} km</span>
                      <span><Clock3 />{workshop.travelTime} min</span>
                      <span><Star />{workshop.rating}</span>
                    </div>
                    <div className="stock-readiness">
                      <i style={{ width: `${78 - index * 4}%` }} />
                      <small>{workshop.inventory.filter((item) => item.stock - item.reserved > 0).length}/{workshop.inventory.length} kebutuhan tersedia</small>
                    </div>
                  </div>
                  <ArrowRight size={14} />
                </motion.button>
              ))}
              {filtered.length === 0 && (
                <div className="map-empty-result"><Filter /><strong>Belum ada bengkel sesuai filter</strong><span>Coba perluas pencarian atau matikan filter.</span></div>
              )}
            </div>
          </div>
        </motion.aside>
      )}

      <AnimatePresence initial={false}>
        {!navigationPage && demoDataEnabled && !navigationActive && selectedWorkshop && (
          <motion.aside className="map-context-panel" initial={{ x: 35, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 35, opacity: 0 }}>
            <div className="context-cover"><span>{selectedWorkshop.tier} partner</span><strong>{selectedWorkshop.responseTime}<small> mnt</small></strong><em>RESPONS</em></div>
            <div className="context-content">
              <div className="context-head">
                <div><span className="eyebrow">BENGKEL TERPILIH</span><h3>{selectedWorkshop.name}</h3></div>
                <StatusBadge tone="success">Buka</StatusBadge>
              </div>
              <p><MapPin size={13} />{selectedWorkshop.address}</p>
              <div className="context-metrics">
                <div><Star /><strong>{selectedWorkshop.rating}</strong><span>Rating</span></div>
                <div><CarFront /><strong>{selectedWorkshop.queue}</strong><span>Antrean</span></div>
                <div><ShieldCheck /><strong>{selectedWorkshop.inventory.reduce((sum, item) => sum + item.stock - item.reserved, 0)}</strong><span>Part ready</span></div>
              </div>
              <div className="capability-list">{selectedWorkshop.capabilities.map((item) => <span key={item}>{item}</span>)}</div>
              <div className="context-stock">
                <div><strong>Ban 205/55 R16</strong><small>Diperbarui 3 menit lalu</small></div>
                <StatusBadge tone="success">12 tersedia</StatusBadge>
              </div>
              <div className="context-actions">
                <Link href={`/workshops/${selectedWorkshop.id}`} className="button">Detail bengkel</Link>
                <Button variant="primary" onClick={beginRoute} disabled={routeStatus === "loading"}>
                  <Route size={15} />{routeStatus === "loading" ? "Menghitung…" : "Buat rute"}
                </Button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {!navigationPage && demoDataEnabled && !navigationActive && !routeActive && (
        <div className="vehicle-telemetry-bar">
          <div className="selected-car"><span><CarFront /></span><div><small>UNIT TERPILIH</small><strong>{vehicle.plate}</strong><em>{vehicle.model} · {vehicle.driver}</em></div></div>
          <div className="telemetry-stat"><BatteryCharging /><span><strong>{vehicle.battery}%</strong><small>BATTERY</small></span></div>
          <div className="telemetry-stat"><Gauge /><span><strong>{vehicle.range} km</strong><small>RANGE</small></span></div>
          <div className="telemetry-stat"><Navigation /><span><strong>42 km/h</strong><small>SPEED</small></span></div>
          <div className="telemetry-stat"><ShieldCheck /><span><strong>{vehicle.health}%</strong><small>HEALTH</small></span></div>
          <div className="bar-actions"><button><Phone />Hubungi</button><Link href={`/fleet/${vehicle.id}`}><Sparkles />Detail unit</Link></div>
        </div>
      )}

      {!navigationPage && routeActive && activeRoute && !navigationActive && (
        <div className="route-choice-anchor">
          <motion.div
            className={`route-choice-panel routes-${Math.min(routeChoices.length, 5)}`}
            initial={false}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
          >
            <div className="route-choice-heading">
              <span><small>PILIH RUTE</small><strong>{activeRoute.destination.name}</strong></span>
              <em>{routeChoices.length} opsi rute</em>
            </div>
            <div className="route-choice-list" role="radiogroup" aria-label="Pilih alternatif rute">
              {routeChoices.map((route, index) => {
                const traffic = congestionMeta(route.congestion);
                const delayMinutes = Math.max(0, Math.round((route.duration - fastestDuration) / 60));
                return (
                  <button
                    key={route.id}
                    role="radio"
                    aria-checked={route.selected}
                    className={route.selected ? "selected" : ""}
                    onClick={() => selectRouteAlternative(route.id)}
                  >
                    <i>{route.selected ? <Check /> : index + 1}</i>
                    <span>
                      <small>{index === 0 ? "TERCEPAT" : `ALTERNATIF ${index}`}</small>
                      <strong>{formatDuration(route.duration)} mnt</strong>
                      <em>{formatDistance(route.distance)} km{delayMinutes > 0 ? ` · +${delayMinutes} mnt` : ""}</em>
                    </span>
                    <StatusBadge tone={traffic.tone}>{traffic.label}</StatusBadge>
                  </button>
                );
              })}
            </div>
            <div className="route-choice-actions">
              <span><small>ETA PILIHAN</small><strong>{eta}</strong><StatusBadge tone={routeTraffic.tone}>{routeTraffic.label}</StatusBadge></span>
              <Button onClick={startPreviewNavigation}><Play size={14} />Pratinjau</Button>
              <Button variant="primary" onClick={startGpsNavigation}><Navigation size={14} />{locationStatus === "live" ? "Mulai GPS" : "Aktifkan GPS"}</Button>
            </div>
          </motion.div>
        </div>
      )}

      {navigationPage && !navigationActive && !navigationClosing && (
        <div className="navigation-empty-state">
          <span className="navigation-empty-icon"><Navigation /></span>
          <small>NAVIGASI AKTIF</small>
          <h2>{activeRoute ? "Rute siap dimulai" : "Belum ada rute"}</h2>
          <p>
            {activeRoute
              ? `${activeRoute.destination.name} · ${formatDistance(activeRoute.distance)} km · ${formatDuration(activeRoute.duration)} menit`
              : "Pilih tujuan di Command Center."}
          </p>
          <div>
            <Link href="/command-center" className="button"><ArrowLeft size={15} />Rencanakan rute</Link>
            {activeRoute && <Button onClick={startPreviewNavigation}><Play size={14} />Pratinjau</Button>}
            {activeRoute && <Button variant="primary" onClick={startGpsNavigation}><Navigation size={14} />Mulai GPS</Button>}
          </div>
        </div>
      )}
      <NavigationHud
        onExit={navigationPage ? () => {
          setNavigationClosing(true);
          router.replace("/command-center");
        } : undefined}
      />
      {!mapReady && (
        <div className="revauto-map-loader" role="status" aria-live="polite" aria-label="Peta sedang dimuat">
          <strong>RevAuto</strong>
          <span className="revauto-map-loader-dots" aria-hidden="true"><i /><i /><i /></span>
        </div>
      )}
    </div>
  );
}

function BuildingIcon() {
  return <div className="building-icon"><Wrench size={15} /></div>;
}
