import { conversations, reports, vehicles, workshops } from "@/data/mock-data";
import { delay } from "@/lib/utils";
import { filterWorkshops, sortWorkshops, type WorkshopFilters, type WorkshopSort } from "@/lib/workshop-utils";
import type { Conversation, Report, Vehicle, Workshop } from "@/types/domain";

export interface FleetService { getVehicles(): Promise<Vehicle[]>; getVehicle(id: string): Promise<Vehicle | null> }
export interface WorkshopService { getWorkshops(filters?: WorkshopFilters, sort?: WorkshopSort): Promise<Workshop[]>; getWorkshop(id: string): Promise<Workshop | null> }

class MockFleetService implements FleetService {
  async getVehicles() { await delay(); return vehicles; }
  async getVehicle(id: string) { await delay(250); return vehicles.find((item) => item.id === id) ?? null; }
}
class MockWorkshopService implements WorkshopService {
  async getWorkshops(filters: WorkshopFilters = {}, sort: WorkshopSort = "recommended") { await delay(); return sortWorkshops(filterWorkshops(workshops, filters), sort); }
  async getWorkshop(id: string) { await delay(250); return workshops.find((item) => item.id === id) ?? null; }
}
class MockReportService {
  async getReports(): Promise<Report[]> { await delay(); return reports; }
  async getReport(id: string): Promise<Report | null> { await delay(250); return reports.find((item) => item.id === id) ?? reports[0]; }
}
class MockMessagingService {
  async getConversations(): Promise<Conversation[]> { await delay(300); return conversations; }
}

export const fleetService = new MockFleetService();
export const workshopService = new MockWorkshopService();
export const reportService = new MockReportService();
export const messagingService = new MockMessagingService();

export const queryKeys = {
  fleet: ["fleet"] as const,
  vehicle: (id: string) => ["fleet", id] as const,
  workshops: (filters: WorkshopFilters, sort: WorkshopSort) => ["workshops", filters, sort] as const,
  workshop: (id: string) => ["workshops", id] as const,
  reports: ["reports"] as const,
  report: (id: string) => ["reports", id] as const,
  conversations: ["conversations"] as const,
};
