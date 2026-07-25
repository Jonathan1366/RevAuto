"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { initialNotifications } from "@/data/mock-data";
import type {
  CameraMode,
  DeviceLocation,
  LocationStatus,
  NavigationMode,
  NavigationRoute,
  NotificationItem,
  RouteDestination,
  RouteStatus,
  UserRole,
} from "@/types/domain";

interface AppState {
  role: UserRole; authenticated: boolean; sidebarCollapsed: boolean; commandOpen: boolean;
  selectedVehicleId: string | null; selectedWorkshopId: string | null; routeActive: boolean;
  navigationActive: boolean; navigationPaused: boolean; navigationProgress: number; navigationSpeed: 1 | 2 | 4;
  navigationMode: NavigationMode; cameraMode: CameraMode;
  deviceLocation: DeviceLocation | null; locationStatus: LocationStatus; locationError: string | null;
  offRouteDistance: number | null; rerouting: boolean;
  activeRoute: NavigationRoute | null; routeOrigin: RouteDestination | null; routeDestination: RouteDestination | null; routeStatus: RouteStatus; routeError: string | null;
  trafficVisible: boolean;
  notifications: NotificationItem[];
  login: (role: UserRole) => void; setRole: (role: UserRole) => void; toggleSidebar: () => void;
  setCommandOpen: (open: boolean) => void; selectVehicle: (id: string | null) => void; selectWorkshop: (id: string | null) => void;
  createRoute: () => void; startNavigation: (mode?: NavigationMode) => void; stopNavigation: () => void; toggleNavigationPause: () => void;
  setNavigationProgress: (progress: number) => void; setNavigationSpeed: (speed: 1 | 2 | 4) => void; restartNavigation: () => void;
  setNavigationMode: (mode: NavigationMode) => void; setCameraMode: (mode: CameraMode) => void;
  setDeviceLocation: (location: DeviceLocation | null) => void; setLocationStatus: (status: LocationStatus, error?: string | null) => void;
  setOffRouteDistance: (distance: number | null) => void; setRerouting: (rerouting: boolean) => void;
  setRouteOrigin: (origin: RouteDestination | null) => void;
  setRouteLoading: (destination: RouteDestination, origin?: RouteDestination) => void; setActiveRoute: (route: NavigationRoute) => void;
  replaceActiveRoute: (route: NavigationRoute) => void;
  selectRouteAlternative: (routeId: string) => void;
  setRouteError: (message: string) => void; clearRoute: () => void; toggleTraffic: () => void;
  markNotificationRead: (id: string) => void; markAllRead: () => void; removeNotification: (id: string) => void;
}

export const useAppStore = create<AppState>()(persist((set) => ({
  role: "owner", authenticated: true, sidebarCollapsed: false, commandOpen: false,
  selectedVehicleId: "veh-1", selectedWorkshopId: null, routeActive: false,
  navigationActive: false, navigationPaused: false, navigationProgress: 0, navigationSpeed: 1,
  navigationMode: "simulation", cameraMode: "follow",
  deviceLocation: null, locationStatus: "idle", locationError: null, offRouteDistance: null, rerouting: false,
  activeRoute: null, routeOrigin: null, routeDestination: null, routeStatus: "idle", routeError: null, trafficVisible: true,
  notifications: initialNotifications,
  login: (role) => set({ authenticated: true, role }), setRole: (role) => set({ role }),
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })), setCommandOpen: (commandOpen) => set({ commandOpen }),
  selectVehicle: (selectedVehicleId) => set({ selectedVehicleId }), selectWorkshop: (selectedWorkshopId) => set({ selectedWorkshopId }),
  createRoute: () => set({ routeActive: true, navigationProgress: 0 }),
  startNavigation: (navigationMode = "simulation") => set({ navigationActive: true, navigationPaused: false, navigationMode, cameraMode: "follow" }),
  stopNavigation: () => set({ navigationActive: false, navigationPaused: false, navigationProgress: 0, offRouteDistance: null, rerouting: false }), toggleNavigationPause: () => set((state) => ({ navigationPaused: !state.navigationPaused })),
  setNavigationProgress: (navigationProgress) => set({ navigationProgress }), setNavigationSpeed: (navigationSpeed) => set({ navigationSpeed }), restartNavigation: () => set({ navigationProgress: 0, navigationPaused: false }),
  setNavigationMode: (navigationMode) => set({ navigationMode }), setCameraMode: (cameraMode) => set({ cameraMode }),
  setDeviceLocation: (deviceLocation) => set({ deviceLocation }),
  setLocationStatus: (locationStatus, locationError = null) => set({ locationStatus, locationError }),
  setOffRouteDistance: (offRouteDistance) => set({ offRouteDistance }), setRerouting: (rerouting) => set({ rerouting }),
  setRouteOrigin: (routeOrigin) => set({ routeOrigin }),
  setRouteLoading: (routeDestination, routeOrigin) => set((state) => ({ routeDestination, routeOrigin: routeOrigin ?? state.routeOrigin, routeStatus: "loading", routeError: null, routeActive: false, navigationActive: false, navigationProgress: 0, offRouteDistance: null })),
  setActiveRoute: (activeRoute) => set({ activeRoute, routeDestination: activeRoute.destination, routeStatus: "ready", routeError: null, routeActive: true, navigationActive: false, navigationProgress: 0 }),
  replaceActiveRoute: (activeRoute) => set({ activeRoute, routeDestination: activeRoute.destination, routeStatus: "ready", routeError: null, routeActive: true, navigationActive: true, navigationProgress: 0, rerouting: false, offRouteDistance: null }),
  selectRouteAlternative: (routeId) => set((state) => {
    const current = state.activeRoute;
    if (!current || current.id === routeId || state.navigationActive) return state;
    const selected = current.alternatives.find((route) => route.id === routeId);
    if (!selected) return state;
    const previous = {
      id: current.id,
      distance: current.distance,
      duration: current.duration,
      typicalDuration: current.typicalDuration,
      geometry: current.geometry,
      steps: current.steps,
      congestion: current.congestion,
      congestionSegments: current.congestionSegments,
      incidentCount: current.incidentCount,
      closureCount: current.closureCount,
    };
    return {
      activeRoute: {
        ...current,
        ...selected,
        alternatives: [previous, ...current.alternatives.filter((route) => route.id !== routeId)],
        createdAt: new Date().toISOString(),
      },
      navigationProgress: 0,
      cameraMode: "overview",
    };
  }),
  setRouteError: (routeError) => set({ routeStatus: "error", routeError, routeActive: false, navigationActive: false }),
  clearRoute: () => set({ activeRoute: null, routeDestination: null, routeStatus: "idle", routeError: null, routeActive: false, navigationActive: false, navigationProgress: 0, offRouteDistance: null, rerouting: false }),
  toggleTraffic: () => set((state) => ({ trafficVisible: !state.trafficVisible })),
  markNotificationRead: (id) => set((state) => ({ notifications: state.notifications.map((item) => item.id === id ? { ...item, read: true } : item) })),
  markAllRead: () => set((state) => ({ notifications: state.notifications.map((item) => ({ ...item, read: true })) })),
  removeNotification: (id) => set((state) => ({ notifications: state.notifications.filter((item) => item.id !== id) })),
}), { name: "autorev-demo", partialize: (state) => ({ role: state.role, authenticated: state.authenticated, sidebarCollapsed: state.sidebarCollapsed }) }));
