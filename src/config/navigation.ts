import { Bell, Building2, CarFront, Gauge, Map, MapPinned, MessageSquareText, Settings, TriangleAlert, type LucideIcon } from "lucide-react";
import type { UserRole } from "@/types/domain";

export interface NavigationItem { href: string; label: string; icon: LucideIcon; roles: UserRole[] }
const all: UserRole[] = ["owner", "driver", "workshop", "admin"];
export const navigationItems: NavigationItem[] = [
  { href: "/dashboard", label: "Ringkasan", icon: Gauge, roles: all },
  { href: "/command-center", label: "Command Center", icon: Map, roles: ["owner", "driver", "admin"] },
  { href: "/navigation", label: "Navigasi", icon: MapPinned, roles: ["driver", "owner", "admin"] },
  { href: "/fleet", label: "Armada", icon: CarFront, roles: ["owner", "admin"] },
  { href: "/reports", label: "Laporan", icon: TriangleAlert, roles: all },
  { href: "/workshops", label: "Bengkel Rekanan", icon: Building2, roles: all },
  { href: "/messages", label: "Pesan", icon: MessageSquareText, roles: all },
  { href: "/notifications", label: "Notifikasi", icon: Bell, roles: all },
  { href: "/settings", label: "Pengaturan", icon: Settings, roles: all },
];
export function navigationForRole(role: UserRole) { return navigationItems.filter((item) => item.roles.includes(role)); }
