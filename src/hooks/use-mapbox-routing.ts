"use client";

import { useCallback } from "react";
import { calculateMapboxRoute, mapboxErrorMessage } from "@/services/mapbox-service";
import { useAppStore } from "@/stores/use-app-store";
import type { Coordinates, RouteDestination } from "@/types/domain";

export function useMapboxRouting() {
  const setRouteLoading = useAppStore((state) => state.setRouteLoading);
  const setActiveRoute = useAppStore((state) => state.setActiveRoute);
  const setRouteError = useAppStore((state) => state.setRouteError);

  return useCallback(async (origin: Coordinates, destination: RouteDestination, signal?: AbortSignal, originPlace?: RouteDestination) => {
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    if (!token) {
      const message = "Token Mapbox belum tersedia.";
      setRouteError(message);
      throw new Error(message);
    }

    setRouteLoading(destination, originPlace);
    try {
      const route = await calculateMapboxRoute(origin, destination, token, signal);
      setActiveRoute(route);
      return route;
    } catch (error) {
      const message = mapboxErrorMessage(error);
      if (message) setRouteError(message);
      throw error;
    }
  }, [setActiveRoute, setRouteError, setRouteLoading]);
}
