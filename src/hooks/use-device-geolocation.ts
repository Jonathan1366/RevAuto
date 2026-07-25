"use client";

import { useCallback, useEffect, useRef } from "react";
import { bearingBetween, haversineDistance } from "@/lib/geo";
import { useAppStore } from "@/stores/use-app-store";
import type { Coordinates, DeviceLocation } from "@/types/domain";

function geolocationMessage(error: GeolocationPositionError) {
  if (error.code === error.PERMISSION_DENIED) return "Izin lokasi ditolak. Aktifkan izin lokasi browser untuk memakai GPS live.";
  if (error.code === error.POSITION_UNAVAILABLE) return "Sinyal GPS belum tersedia. Coba pindah ke area yang lebih terbuka.";
  if (error.code === error.TIMEOUT) return "GPS membutuhkan waktu terlalu lama. Silakan coba lagi.";
  return "Lokasi perangkat belum dapat dibaca.";
}

export function useDeviceGeolocation() {
  const watchId = useRef<number | null>(null);
  const previousCoordinates = useRef<Coordinates | null>(null);
  const setDeviceLocation = useAppStore((state) => state.setDeviceLocation);
  const setLocationStatus = useAppStore((state) => state.setLocationStatus);

  const stopTracking = useCallback(() => {
    if (watchId.current !== null && typeof navigator !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
    setLocationStatus("idle");
  }, [setLocationStatus]);

  const startTracking = useCallback(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setLocationStatus("unsupported", "Browser atau perangkat ini tidak mendukung GPS.");
      return;
    }
    if (watchId.current !== null) return;

    setLocationStatus("requesting");
    watchId.current = navigator.geolocation.watchPosition((position) => {
      const coordinates = {
        longitude: position.coords.longitude,
        latitude: position.coords.latitude,
      };
      const previous = previousCoordinates.current;
      const measuredHeading = Number.isFinite(position.coords.heading) ? position.coords.heading : null;
      const derivedHeading = previous && haversineDistance(previous, coordinates) >= 3
        ? bearingBetween(previous, coordinates)
        : null;
      const location: DeviceLocation = {
        coordinates,
        heading: measuredHeading ?? derivedHeading,
        speedKmh: Number.isFinite(position.coords.speed) && position.coords.speed !== null
          ? Math.max(0, position.coords.speed * 3.6)
          : null,
        accuracy: Math.max(0, position.coords.accuracy),
        timestamp: position.timestamp,
      };
      previousCoordinates.current = coordinates;
      setDeviceLocation(location);
      setLocationStatus("live");
    }, (error) => {
      const status = error.code === error.PERMISSION_DENIED ? "denied" : "error";
      setLocationStatus(status, geolocationMessage(error));
      if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }, {
      enableHighAccuracy: true,
      maximumAge: 1_000,
      timeout: 15_000,
    });
  }, [setDeviceLocation, setLocationStatus]);

  useEffect(() => () => {
    if (watchId.current !== null && "geolocation" in navigator) navigator.geolocation.clearWatch(watchId.current);
    setLocationStatus("idle");
  }, [setLocationStatus]);

  return { startTracking, stopTracking };
}
