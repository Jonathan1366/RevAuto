import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }
export function formatDistance(distance: number) { return distance < 1 ? `${Math.round(distance * 1000)} m` : `${distance.toFixed(1)} km`; }
export function formatNumber(value: number) { return new Intl.NumberFormat("id-ID").format(value); }
export function delay(ms = 350) { return new Promise((resolve) => setTimeout(resolve, ms)); }
export function routeProgress(progress: number, totalDistance: number) { return Math.max(0, totalDistance * (1 - Math.min(1, Math.max(0, progress)))); }
