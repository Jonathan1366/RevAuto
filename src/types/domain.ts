export type UserRole = "owner" | "driver" | "workshop" | "admin";
export type VehicleStatus = "Aktif" | "Parkir" | "Dalam Perjalanan" | "Perlu Pemeriksaan" | "Dalam Perbaikan" | "Offline";
export type WorkshopCapacity = "Tersedia" | "Terbatas" | "Penuh";
export type Severity = "Rendah" | "Sedang" | "Tinggi" | "Darurat";

export interface Coordinates { longitude: number; latitude: number }
export interface Driver { id: string; name: string; phone: string; online: boolean; score: number }
export interface Vehicle {
  id: string; plate: string; model: string; driverId?: string; driver: string; status: VehicleStatus;
  battery: number; range: number; odometer: number; area: string; lastUpdate: string;
  coordinates: Coordinates; heading: number; health: number; tirePressure?: number; nextMaintenance: string;
}
export interface InventoryItem {
  id: string; name: string; partNumber: string; compatible: string[]; stock: number; reserved: number;
  category: string; updatedAt: string;
}
export interface Workshop {
  id: string; name: string; tier: "Priority" | "Certified" | "Partner"; area: string; address: string;
  distance: number; travelTime: number; rating: number; queue: number; capacity: WorkshopCapacity;
  open: boolean; evCapable: boolean; emergency: boolean; capabilities: string[]; coordinates: Coordinates;
  inventory: InventoryItem[]; responseTime: number; repairEstimate: string; phone: string;
}
export interface Report {
  id: string; vehicleId: string; plate: string; driver: string; title: string; category: string;
  severity: Severity; status: string; location: string; createdAt: string; description: string; workshop?: string;
}
export interface Message { id: string; sender: "me" | "them"; text: string; time: string; read: boolean }
export interface Conversation { id: string; participant: string; role: string; vehicle: string; online: boolean; unread: number; messages: Message[] }
export interface NotificationItem { id: string; type: string; title: string; detail: string; time: string; read: boolean }
export interface RoutePoint { x: number; y: number }

export type MapLightPreset = "dawn" | "day" | "dusk" | "night";
export type RouteStatus = "idle" | "loading" | "ready" | "error";
export type CongestionLevel = "unknown" | "low" | "moderate" | "heavy" | "severe";
export type NavigationMode = "simulation" | "gps";
export type CameraMode = "follow" | "north-up" | "overview";
export type LocationStatus = "idle" | "requesting" | "live" | "denied" | "error" | "unsupported";

export interface DeviceLocation {
  coordinates: Coordinates;
  heading: number | null;
  speedKmh: number | null;
  accuracy: number;
  timestamp: number;
}

export interface RouteDestination {
  id: string;
  name: string;
  address: string;
  coordinates: Coordinates;
  featureType?: string;
  categories?: string[];
  icon?: string;
}

export interface RouteLane {
  valid: boolean;
  active?: boolean;
  indications: string[];
}

export interface NavigationStep {
  instruction: string;
  name: string;
  distance: number;
  duration: number;
  maneuverType: string;
  modifier?: string;
  coordinates: Coordinates;
  lanes: RouteLane[];
}

export interface RouteAlternative {
  id: string;
  distance: number;
  duration: number;
  typicalDuration?: number;
  geometry: GeoJSON.LineString;
  steps: NavigationStep[];
  congestion: CongestionLevel;
  congestionSegments: CongestionLevel[];
  incidentCount: number;
  closureCount: number;
}

export interface NavigationRoute {
  id: string;
  origin: Coordinates;
  destination: RouteDestination;
  distance: number;
  duration: number;
  typicalDuration?: number;
  geometry: GeoJSON.LineString;
  steps: NavigationStep[];
  alternatives: RouteAlternative[];
  congestion: CongestionLevel;
  congestionSegments: CongestionLevel[];
  incidentCount: number;
  closureCount: number;
  createdAt: string;
}
