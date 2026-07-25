import type { Workshop } from "@/types/domain";

export interface WorkshopFilters { query?: string; openOnly?: boolean; stockOnly?: boolean; evOnly?: boolean; maxDistance?: number }
export type WorkshopSort = "recommended" | "distance" | "response" | "stock" | "rating";

export function filterWorkshops(items: Workshop[], filters: WorkshopFilters) {
  const query = filters.query?.toLowerCase().trim();
  return items.filter((workshop) => {
    const searchable = `${workshop.name} ${workshop.area} ${workshop.capabilities.join(" ")} ${workshop.inventory.map((item) => item.name).join(" ")}`.toLowerCase();
    return (!query || searchable.includes(query)) && (!filters.openOnly || workshop.open) && (!filters.stockOnly || workshop.inventory.some((item) => item.stock - item.reserved > 0)) && (!filters.evOnly || workshop.evCapable) && (!filters.maxDistance || workshop.distance <= filters.maxDistance);
  });
}

export function sortWorkshops(items: Workshop[], sort: WorkshopSort) {
  return [...items].sort((a, b) => {
    if (sort === "distance") return a.distance - b.distance;
    if (sort === "response") return a.responseTime - b.responseTime;
    if (sort === "stock") return b.inventory.reduce((sum, item) => sum + item.stock - item.reserved, 0) - a.inventory.reduce((sum, item) => sum + item.stock - item.reserved, 0);
    if (sort === "rating") return b.rating - a.rating;
    return (Number(b.open) * 2 + b.rating - b.distance / 10) - (Number(a.open) * 2 + a.rating - a.distance / 10);
  });
}
