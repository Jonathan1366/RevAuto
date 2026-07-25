"use client";

import {
  Compass,
  LocateFixed,
  Minus,
  Plus,
  Route as RouteIcon,
  TrafficCone,
  TriangleAlert,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Map, {
  Layer,
  Marker,
  Source,
  type MapMouseEvent,
  type MapRef,
} from "react-map-gl/mapbox";
import { applyRevAutoBasemap, DEFAULT_MAPBOX_STYLE, lightPresetForTime } from "@/config/mapbox";
import { boundsForLine, nearestPointOnLine, pointAlongLine } from "@/lib/geo";
import { useAppStore } from "@/stores/use-app-store";

const TRAFFIC_SOURCE = "mapbox://mapbox.mapbox-traffic-v1";
const JAKARTA_CENTER = { longitude: 106.8272, latitude: -6.1754 };

const trafficColor: unknown[] = [
  "match",
  ["get", "congestion"],
  "low",
  "#37d58c",
  "moderate",
  "#f6c548",
  "heavy",
  "#ff8a34",
  "severe",
  "#ff4d5a",
  "rgba(117, 139, 158, .42)",
];

const trafficFilter: unknown[] = [
  "all",
  ["!=", ["get", "closed"], "yes"],
  ["in", ["get", "congestion"], ["literal", ["moderate", "heavy", "severe"]]],
];
const allOpenTrafficFilter: unknown[] = ["!=", ["get", "closed"], "yes"];
const lowTrafficFilter: unknown[] = [
  "all",
  ["!=", ["get", "closed"], "yes"],
  ["==", ["get", "congestion"], "low"],
];
const closureFilter: unknown[] = ["==", ["get", "closed"], "yes"];

export default function MapboxLive({ onReady }: { onReady?: () => void }) {
  const mapRef = useRef<MapRef>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const lastCameraUpdate = useRef(0);
  const readySignaled = useRef(false);
  const readyTimer = useRef<number | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);

  const activeRoute = useAppStore((state) => state.activeRoute);
  const routeActive = useAppStore((state) => state.routeActive);
  const navigationActive = useAppStore((state) => state.navigationActive);
  const navigationProgress = useAppStore((state) => state.navigationProgress);
  const navigationMode = useAppStore((state) => state.navigationMode);
  const cameraMode = useAppStore((state) => state.cameraMode);
  const deviceLocation = useAppStore((state) => state.deviceLocation);
  const routeOrigin = useAppStore((state) => state.routeOrigin);
  const offRouteDistance = useAppStore((state) => state.offRouteDistance);
  const trafficVisible = useAppStore((state) => state.trafficVisible);
  const toggleTraffic = useAppStore((state) => state.toggleTraffic);
  const setCameraMode = useAppStore((state) => state.setCameraMode);
  const selectRouteAlternative = useAppStore((state) => state.selectRouteAlternative);

  const styleUrl = process.env.NEXT_PUBLIC_MAPBOX_STYLE_URL || DEFAULT_MAPBOX_STYLE;
  const idlePosition = deviceLocation?.coordinates ?? routeOrigin?.coordinates ?? JAKARTA_CENTER;
  const idleBearing = deviceLocation?.heading ?? 0;
  const activeRouteFeature = useMemo<GeoJSON.Feature<GeoJSON.LineString> | null>(() => {
    if (!routeActive || !activeRoute) return null;
    return { type: "Feature", properties: {}, geometry: activeRoute.geometry };
  }, [activeRoute, routeActive]);
  const activeRouteTrafficFeatures = useMemo<GeoJSON.FeatureCollection<GeoJSON.LineString>>(() => {
    if (!routeActive || !activeRoute) return { type: "FeatureCollection", features: [] };
    const coordinates = activeRoute.geometry.coordinates;
    return {
      type: "FeatureCollection",
      features: coordinates.slice(0, -1).map((coordinate, index) => ({
        type: "Feature",
        properties: {
          congestion: activeRoute.congestionSegments[index] ?? "unknown",
          segment: index,
        },
        geometry: {
          type: "LineString",
          coordinates: [coordinate, coordinates[index + 1]],
        },
      })),
    };
  }, [activeRoute, routeActive]);
  const alternativeRouteFeatures = useMemo<GeoJSON.FeatureCollection<GeoJSON.LineString>>(() => ({
    type: "FeatureCollection",
    features: routeActive && activeRoute
      ? activeRoute.alternatives.map((route) => ({
        type: "Feature",
        properties: { id: route.id, duration: route.duration, distance: route.distance },
        geometry: route.geometry,
      }))
      : [],
  }), [activeRoute, routeActive]);

  const handleRouteClick = useCallback((event: MapMouseEvent) => {
    if (navigationActive) return;
    const routeId = event.features?.find((feature) => feature.layer?.id === "autorev-route-alternatives-hitbox")?.properties?.id;
    if (typeof routeId === "string") selectRouteAlternative(routeId);
  }, [navigationActive, selectRouteAlternative]);

  const navigationPosition = useMemo(() => {
    if (!activeRoute) return null;
    if (navigationMode === "gps" && deviceLocation) {
      const snapped = nearestPointOnLine(activeRoute.geometry, deviceLocation.coordinates);
      const snapTolerance = Math.max(55, deviceLocation.accuracy * 1.5);
      return {
        coordinates: snapped && snapped.distance <= snapTolerance ? snapped.coordinates : deviceLocation.coordinates,
        bearing: deviceLocation.heading ?? snapped?.bearing ?? 0,
        accuracy: deviceLocation.accuracy,
      };
    }
    return { ...pointAlongLine(activeRoute.geometry, navigationProgress), accuracy: 0 };
  }, [activeRoute, deviceLocation, navigationMode, navigationProgress]);

  const fitActiveRoute = useCallback(() => {
    if (!activeRoute || !mapRef.current) return;
    mapRef.current.fitBounds(boundsForLine(activeRoute.geometry), {
      padding: { top: 125, right: 310, bottom: 165, left: 390 },
      maxZoom: 15.8,
      pitch: 56,
      duration: 1100,
    });
  }, [activeRoute]);

  useEffect(() => {
    if (routeActive && activeRoute && !navigationActive) {
      const frame = requestAnimationFrame(fitActiveRoute);
      return () => cancelAnimationFrame(frame);
    }
  }, [activeRoute, fitActiveRoute, navigationActive, routeActive]);

  useEffect(() => {
    const handleFitRoute = () => {
      setCameraMode("overview");
      fitActiveRoute();
    };
    window.addEventListener("autorev:fit-route", handleFitRoute);
    return () => window.removeEventListener("autorev:fit-route", handleFitRoute);
  }, [fitActiveRoute, setCameraMode]);

  useEffect(() => {
    const handleFollowRoute = () => {
      if (!navigationPosition || !mapRef.current) return;
      setCameraMode("follow");
      mapRef.current.easeTo({
        center: [navigationPosition.coordinates.longitude, navigationPosition.coordinates.latitude],
        zoom: 17.25,
        pitch: 68,
        bearing: navigationPosition.bearing,
        duration: 450,
        essential: true,
      });
    };
    window.addEventListener("autorev:follow-route", handleFollowRoute);
    return () => window.removeEventListener("autorev:follow-route", handleFollowRoute);
  }, [navigationPosition, setCameraMode]);

  useEffect(() => {
    if (routeActive) return;
    mapRef.current?.flyTo({
      center: [idlePosition.longitude, idlePosition.latitude],
      zoom: 14.8,
      pitch: 62,
      bearing: idleBearing,
      duration: 1100,
    });
  }, [idleBearing, idlePosition.latitude, idlePosition.longitude, routeActive]);

  useEffect(() => {
    if (!navigationActive || !navigationPosition || !mapRef.current || cameraMode === "overview") return;
    const now = performance.now();
    if (now - lastCameraUpdate.current < 240) return;
    lastCameraUpdate.current = now;
    mapRef.current.easeTo({
      center: [navigationPosition.coordinates.longitude, navigationPosition.coordinates.latitude],
      zoom: 17.25,
      pitch: 68,
      bearing: cameraMode === "north-up" ? 0 : navigationPosition.bearing,
      offset: [0, 115],
      duration: 300,
      essential: true,
    });
  }, [cameraMode, navigationActive, navigationPosition]);

  useEffect(() => {
    const updateLighting = () => {
      const nextPreset = lightPresetForTime();
      const map = mapRef.current?.getMap();
      if (map?.isStyleLoaded()) applyRevAutoBasemap(map, nextPreset);
    };
    const interval = window.setInterval(updateLighting, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;
    let frame = 0;
    let timer = 0;
    let lastResize = 0;
    const commitResize = () => {
      frame = 0;
      lastResize = performance.now();
      mapRef.current?.resize();
    };
    const resizeMap = () => {
      const wait = Math.max(0, 48 - (performance.now() - lastResize));
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
      timer = window.setTimeout(() => {
        frame = window.requestAnimationFrame(commitResize);
      }, wait);
    };
    const settleMap = () => {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        mapRef.current?.resize();
        frame = window.requestAnimationFrame(commitResize);
      });
    };
    const observer = new ResizeObserver(resizeMap);
    observer.observe(shell);
    window.addEventListener("resize", resizeMap);
    const main = document.querySelector(".shell-main");
    main?.addEventListener("transitionend", settleMap);
    settleMap();
    return () => {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resizeMap);
      main?.removeEventListener("transitionend", settleMap);
    };
  }, []);

  const signalReady = useCallback(() => {
    if (readySignaled.current) return;
    readySignaled.current = true;
    if (readyTimer.current !== null) window.clearTimeout(readyTimer.current);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => onReady?.());
    });
  }, [onReady]);

  const mapIsCompletelyReady = useCallback(() => {
    const map = mapRef.current?.getMap();
    return Boolean(map?.isStyleLoaded() && map.areTilesLoaded() && map.loaded());
  }, []);

  useEffect(() => {
    const checkReadiness = () => {
      if (mapIsCompletelyReady()) signalReady();
    };
    const poll = window.setInterval(() => {
      checkReadiness();
    }, 120);
    readyTimer.current = window.setTimeout(() => {
      mapRef.current?.resize();
      mapRef.current?.getMap().triggerRepaint();
      checkReadiness();
    }, 8_000);
    return () => {
      window.clearInterval(poll);
      if (readyTimer.current !== null) window.clearTimeout(readyTimer.current);
    };
  }, [mapIsCompletelyReady, signalReady]);

  const handleLoad = useCallback(() => {
    const map = mapRef.current?.getMap();
    if (!map) return;
    setMapError(null);
    const preset = lightPresetForTime();
    applyRevAutoBasemap(map, preset);
    const revealWhenComplete = () => {
      if (mapIsCompletelyReady()) signalReady();
      else map.once("idle", revealWhenComplete);
    };
    map.once("idle", revealWhenComplete);
  }, [mapIsCompletelyReady, signalReady]);

  const handleError = useCallback((message?: string) => {
    setMapError(message ?? "Mapbox gagal memuat peta.");
  }, []);

  return (
    <div ref={shellRef} className="mapbox-live-shell">
      <Map
        ref={mapRef}
        initialViewState={{
          longitude: idlePosition.longitude,
          latitude: idlePosition.latitude,
          zoom: 14.7,
          pitch: 67,
          bearing: idleBearing,
        }}
        mapStyle={styleUrl}
        mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
        antialias
        maxPitch={85}
        reuseMaps
        interactiveLayerIds={navigationActive ? [] : ["autorev-route-alternatives-hitbox"]}
        onClick={handleRouteClick}
        onLoad={handleLoad}
        onError={(event) => handleError(event.error?.message)}
      >
        {trafficVisible && (
          <Source id="autorev-traffic" type="vector" url={TRAFFIC_SOURCE}>
            <Layer
              id="autorev-traffic-low-network"
              type="line"
              source-layer="traffic"
              minzoom={10}
              filter={allOpenTrafficFilter as never}
              paint={{
                "line-color": "#435669",
                "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.45, 15, 1.35, 18, 3.2],
                "line-opacity": ["interpolate", ["linear"], ["zoom"], 10, 0.12, 15, 0.38, 18, 0.52],
              }}
            />
            <Layer
              id="autorev-traffic-casing"
              type="line"
              source-layer="traffic"
              filter={trafficFilter as never}
              paint={{
                "line-color": "rgba(3, 7, 11, .76)",
                "line-width": ["interpolate", ["linear"], ["zoom"], 8, 2.4, 16, 8],
                "line-opacity": ["interpolate", ["linear"], ["zoom"], 8, 0.3, 12, 0.85],
              }}
            />
            <Layer
              id="autorev-traffic-flow"
              type="line"
              source-layer="traffic"
              filter={trafficFilter as never}
              paint={{
                "line-color": trafficColor as never,
                "line-width": ["interpolate", ["linear"], ["zoom"], 8, 1.2, 16, 4.5],
                "line-opacity": [
                  "interpolate",
                  ["linear"],
                  ["zoom"],
                  9,
                  ["match", ["get", "congestion"], "low", 0.04, "moderate", 0.18, "heavy", 0.72, "severe", 0.94, 0.12],
                  13,
                  ["match", ["get", "congestion"], "low", 0.22, "moderate", 0.62, "heavy", 0.9, "severe", 0.98, 0.24],
                  16,
                  ["match", ["get", "congestion"], "low", 0.5, "moderate", 0.88, "heavy", 0.94, "severe", 1, 0.35],
                ],
              }}
            />
            <Layer
              id="autorev-traffic-low"
              type="line"
              source-layer="traffic"
              minzoom={15}
              filter={lowTrafficFilter as never}
              paint={{
                "line-color": "#37d58c",
                "line-width": ["interpolate", ["linear"], ["zoom"], 15, 1, 18, 3],
                "line-opacity": ["interpolate", ["linear"], ["zoom"], 15, 0.08, 17, 0.24],
              }}
            />
            <Layer
              id="autorev-road-closures"
              type="line"
              source-layer="traffic"
              filter={closureFilter as never}
              paint={{
                "line-color": "#ff3347",
                "line-width": ["interpolate", ["linear"], ["zoom"], 8, 2, 16, 6],
                "line-dasharray": [1.2, 1.2],
                "line-opacity": 0.95,
              }}
            />
          </Source>
        )}

        {alternativeRouteFeatures.features.length > 0 && (
          <Source id="autorev-route-alternatives" type="geojson" data={alternativeRouteFeatures}>
            <Layer
              id="autorev-route-alternatives-hitbox"
              type="line"
              layout={{ "line-cap": "round", "line-join": "round" }}
              paint={{
                "line-color": "#78a9c9",
                "line-width": ["interpolate", ["linear"], ["zoom"], 10, 12, 14, 16, 18, 22],
                "line-opacity": 0,
              }}
            />
            <Layer
              id="autorev-route-alternatives-line"
              type="line"
              layout={{ "line-cap": "round", "line-join": "round" }}
              paint={{
                "line-color": "#78a9c9",
                "line-width": ["interpolate", ["linear"], ["zoom"], 10, 2, 14, 3.5, 18, 6],
                "line-opacity": 0.38,
              }}
            />
          </Source>
        )}

        {activeRouteFeature && (
          <Source id="autorev-active-route" type="geojson" data={activeRouteFeature}>
            <Layer
              id="autorev-active-route-halo"
              type="line"
              layout={{ "line-cap": "round", "line-join": "round" }}
              paint={{
                "line-color": "#0d75c4",
                "line-width": ["interpolate", ["linear"], ["zoom"], 10, 7, 14, 11, 18, 17],
                "line-opacity": 0.42,
                "line-blur": 1.2,
              }}
            />
            <Layer
              id="autorev-active-route-line"
              type="line"
              layout={{ "line-cap": "round", "line-join": "round" }}
              paint={{
                "line-color": "#168ff0",
                "line-width": ["interpolate", ["linear"], ["zoom"], 10, 4, 14, 7, 18, 11],
                "line-opacity": 0.34,
              }}
            />
            <Layer
              id="autorev-active-route-highlight"
              type="line"
              layout={{ "line-cap": "round", "line-join": "round" }}
              paint={{
                "line-color": "#b7e7ff",
                "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.8, 14, 1.4, 18, 2.2],
                "line-opacity": 0.24,
              }}
            />
          </Source>
        )}

        {activeRouteTrafficFeatures.features.length > 0 && (
          <Source id="autorev-active-route-traffic" type="geojson" data={activeRouteTrafficFeatures}>
            <Layer
              id="autorev-active-route-traffic-line"
              type="line"
              layout={{ "line-cap": "round", "line-join": "round" }}
              paint={{
                "line-color": [
                  "match",
                  ["get", "congestion"],
                  "low",
                  "#168ff0",
                  "moderate",
                  "#f1c84b",
                  "heavy",
                  "#ff8a32",
                  "severe",
                  "#ef3f4c",
                  "#168ff0",
                ],
                "line-width": ["interpolate", ["linear"], ["zoom"], 10, 4, 14, 7, 18, 11],
                "line-opacity": 0.98,
              }}
            />
            <Layer
              id="autorev-active-route-traffic-highlight"
              type="line"
              layout={{ "line-cap": "round", "line-join": "round" }}
              paint={{
                "line-color": "rgba(255,255,255,.72)",
                "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.45, 14, 0.9, 18, 1.35],
                "line-opacity": 0.56,
              }}
            />
          </Source>
        )}

        {activeRoute && routeActive && (
          <Marker
            longitude={activeRoute.destination.coordinates.longitude}
            latitude={activeRoute.destination.coordinates.latitude}
            anchor="bottom"
          >
            <div className="mapbox-route-destination" aria-label={`Tujuan ${activeRoute.destination.name}`}>
              <RouteIcon size={15} />
            </div>
          </Marker>
        )}

        {!navigationActive && deviceLocation && (
          <Marker
            longitude={deviceLocation.coordinates.longitude}
            latitude={deviceLocation.coordinates.latitude}
            anchor="center"
          >
            <div className="mapbox-live-gps-puck" aria-label={`Posisi GPS nyata, akurasi ${Math.round(deviceLocation.accuracy)} meter`}>
              <span />
            </div>
          </Marker>
        )}

        {navigationActive && navigationPosition && (
          <Marker
            longitude={navigationPosition.coordinates.longitude}
            latitude={navigationPosition.coordinates.latitude}
            anchor="center"
            rotation={navigationPosition.bearing}
            rotationAlignment="map"
            pitchAlignment="viewport"
            style={{ zIndex: 20 }}
          >
            <div
              className={`mapbox-navigation-arrow ${navigationMode}`}
              aria-label={navigationMode === "gps" ? "Posisi GPS kendaraan" : "Posisi pratinjau kendaraan"}
            >
              <svg viewBox="0 0 48 56" aria-hidden="true">
                <path className="arrow-border" d="M24 2 45 51 24 40 3 51 24 2Z" />
                <path className="arrow-fill" d="M24 8 39 44 24 35 9 44 24 8Z" />
              </svg>
            </div>
          </Marker>
        )}

      </Map>

      <div className={`map-tools ${navigationActive ? "navigation" : ""}`} aria-label="Kontrol peta">
        <button onClick={() => mapRef.current?.zoomIn()} aria-label="Perbesar peta"><Plus /></button>
        <button onClick={() => mapRef.current?.zoomOut()} aria-label="Perkecil peta"><Minus /></button>
        <button
          className={navigationActive && cameraMode === "north-up" ? "active" : ""}
          onClick={() => {
            if (navigationActive) setCameraMode("north-up");
            else mapRef.current?.resetNorth({ duration: 500 });
          }}
          aria-label="Peta menghadap utara"
        ><Compass /></button>
        <button
          className={navigationActive && cameraMode === "follow" ? "active" : ""}
          onClick={() => {
            if (navigationActive) {
              setCameraMode("follow");
              window.dispatchEvent(new Event("autorev:follow-route"));
              return;
            }
            mapRef.current?.flyTo({
              center: [idlePosition.longitude, idlePosition.latitude],
              zoom: 16,
              pitch: 62,
              bearing: idleBearing,
            });
          }}
          aria-label="Ikuti kendaraan"
        >
          <LocateFixed />
        </button>
        {navigationActive && <button className={cameraMode === "overview" ? "active" : ""} onClick={() => { setCameraMode("overview"); fitActiveRoute(); }} aria-label="Lihat seluruh rute"><RouteIcon /></button>}
        <button
          className={trafficVisible ? "active" : ""}
          onClick={toggleTraffic}
          aria-label={`${trafficVisible ? "Sembunyikan" : "Tampilkan"} lalu lintas`}
          aria-pressed={trafficVisible}
        >
          <TrafficCone />
        </button>
      </div>

      {navigationActive && navigationMode === "gps" && offRouteDistance !== null && offRouteDistance > 55 && (
        <div className="off-route-map-alert"><TriangleAlert />Keluar rute · {Math.round(offRouteDistance)} m</div>
      )}

      {mapError && (
        <div className="map-runtime-error" role="alert">
          <TriangleAlert size={14} />
          <span><strong>Peta belum dapat dimuat</strong>{mapError}</span>
        </div>
      )}
    </div>
  );
}
