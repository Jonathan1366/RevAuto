"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { bearingBetween, haversineDistance, nearestPointOnLine } from "@/lib/geo";
import { calculateMapboxRoute, mapboxErrorMessage } from "@/services/mapbox-service";
import { useAppStore } from "@/stores/use-app-store";
import type { DeviceLocation } from "@/types/domain";

const MIN_OFF_ROUTE_METERS = 40;
const OFF_ROUTE_SAMPLES = 2;
const REROUTE_COOLDOWN_MS = 12_000;

export function useLiveNavigation() {
  const activeRoute = useAppStore((state) => state.activeRoute);
  const deviceLocation = useAppStore((state) => state.deviceLocation);
  const navigationActive = useAppStore((state) => state.navigationActive);
  const navigationMode = useAppStore((state) => state.navigationMode);
  const navigationPaused = useAppStore((state) => state.navigationPaused);
  const rerouting = useAppStore((state) => state.rerouting);
  const setNavigationProgress = useAppStore((state) => state.setNavigationProgress);
  const setOffRouteDistance = useAppStore((state) => state.setOffRouteDistance);
  const setRerouting = useAppStore((state) => state.setRerouting);
  const replaceActiveRoute = useAppStore((state) => state.replaceActiveRoute);
  const offRouteSamples = useRef(0);
  const lastReroute = useRef(0);
  const reroutingRef = useRef(false);
  const previousLocation = useRef<DeviceLocation | null>(null);

  useEffect(() => {
    if (!navigationActive || navigationMode !== "gps" || navigationPaused || !activeRoute || !deviceLocation) {
      offRouteSamples.current = 0;
      return;
    }

    const previous = previousLocation.current;
    previousLocation.current = deviceLocation;
    const travelledSincePrevious = previous
      ? haversineDistance(previous.coordinates, deviceLocation.coordinates)
      : 0;
    const travelHeading = deviceLocation.heading ?? (
      previous && travelledSincePrevious >= 7
        ? bearingBetween(previous.coordinates, deviceLocation.coordinates)
        : null
    );

    const snapped = nearestPointOnLine(activeRoute.geometry, deviceLocation.coordinates);
    if (!snapped) return;
    setOffRouteDistance(snapped.distance);
    const speedTolerance = (deviceLocation.speedKmh ?? 0) >= 50 ? 55 : MIN_OFF_ROUTE_METERS;
    const tolerance = Math.max(speedTolerance, deviceLocation.accuracy * 1.25);

    if (snapped.distance <= tolerance) {
      offRouteSamples.current = 0;
      const currentProgress = useAppStore.getState().navigationProgress;
      if (snapped.progress + 0.015 >= currentProgress) {
        setNavigationProgress(Math.max(currentProgress, snapped.progress));
      }
      return;
    }

    if (deviceLocation.accuracy > 100) return;
    offRouteSamples.current += 1;
    const now = Date.now();
    if (offRouteSamples.current < OFF_ROUTE_SAMPLES || rerouting || reroutingRef.current || now - lastReroute.current < REROUTE_COOLDOWN_MS) return;

    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    if (!token) return;
    offRouteSamples.current = 0;
    lastReroute.current = now;
    reroutingRef.current = true;
    setRerouting(true);
    const avoidManeuverRadius = Math.max(70, Math.min(260, (deviceLocation.speedKmh ?? 25) * 4));
    toast.info("Menghitung ulang rute", {
      description: "Arah kendaraan saat ini diprioritaskan agar tidak dipaksa putar balik.",
    });
    calculateMapboxRoute(deviceLocation.coordinates, activeRoute.destination, token, undefined, {
      heading: travelHeading,
      avoidManeuverRadius,
      preferForward: true,
    })
      .then((route) => {
        reroutingRef.current = false;
        const state = useAppStore.getState();
        if (!state.navigationActive || state.navigationMode !== "gps") {
          setRerouting(false);
          return;
        }
        replaceActiveRoute(route);
        toast.success("Rute baru siap", {
          description: travelHeading === null
            ? "Navigasi dilanjutkan dari posisi GPS terbaru."
            : "Rute menyesuaikan posisi dan arah laju kendaraan terbaru.",
        });
      })
      .catch((error) => {
        reroutingRef.current = false;
        const message = mapboxErrorMessage(error);
        if (message) toast.error("Belum dapat menghitung ulang rute", { description: message });
        setRerouting(false);
      });
  }, [
    activeRoute,
    deviceLocation,
    navigationActive,
    navigationMode,
    navigationPaused,
    replaceActiveRoute,
    rerouting,
    setNavigationProgress,
    setOffRouteDistance,
    setRerouting,
  ]);
}
