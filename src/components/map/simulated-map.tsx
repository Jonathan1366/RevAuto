"use client";

import { Building2, CarFront, Compass, Layers3, LocateFixed, Minus, Plus, TriangleAlert } from "lucide-react";
import { useMemo, type CSSProperties } from "react";
import { navigationRoute, vehicles, workshops } from "@/data/mock-data";
import { useAppStore } from "@/stores/use-app-store";

function pointAtProgress(progress: number) {
  const scaled = Math.min(.999, progress) * (navigationRoute.length - 1);
  const index = Math.floor(scaled);
  const mix = scaled - index;
  const a = navigationRoute[index];
  const b = navigationRoute[Math.min(index + 1, navigationRoute.length - 1)];
  return { x: a.x + (b.x - a.x) * mix, y: a.y + (b.y - a.y) * mix };
}

export function SimulatedMap() {
  const selectedVehicleId = useAppStore((s) => s.selectedVehicleId);
  const selectVehicle = useAppStore((s) => s.selectVehicle);
  const selectedWorkshopId = useAppStore((s) => s.selectedWorkshopId);
  const selectWorkshop = useAppStore((s) => s.selectWorkshop);
  const routeActive = useAppStore((s) => s.routeActive);
  const navigationActive = useAppStore((s) => s.navigationActive);
  const progress = useAppStore((s) => s.navigationProgress);
  const routePath = useMemo(() => navigationRoute.map((point, index) => `${index === 0 ? "M" : "L"}${point.x} ${point.y}`).join(" "), []);
  const position = pointAtProgress(progress);

  return <div className="sim-map" aria-label="Peta 3D Jakarta">
    <div className="sim-sky" />
    <div className="city-plane">
      <div className="road-grid" />
      <div className="city-blocks">{Array.from({ length: 48 }, (_, index) => <i key={index} style={{ "--h": `${16 + (index * 17) % 52}px`, "--delay": `${(index % 8) * -.2}s` } as CSSProperties} />)}</div>
      <div className="district-labels"><span style={{ left: "14%", top: "24%" }}>TANAH ABANG</span><span style={{ left: "61%", top: "18%" }}>KEMAYORAN</span><span style={{ left: "34%", top: "70%" }}>PETOJO</span><span style={{ left: "77%", top: "62%" }}>MENTENG</span></div>
      {routeActive && <svg className="sim-route" viewBox="0 0 100 100" preserveAspectRatio="none"><path className="route-shadow" d={routePath} /><path className="route-line" d={routePath} /></svg>}
      {routeActive && <div className="route-car" style={{ left: `${position.x}%`, top: `${position.y}%` }}><NavigationArrow /></div>}
      {!navigationActive && vehicles.slice(0, 8).map((vehicle, index) => <button key={vehicle.id} className={`sim-vehicle sim-v${index + 1} ${selectedVehicleId === vehicle.id ? "selected" : ""}`} onClick={() => selectVehicle(vehicle.id)} title={`${vehicle.plate} · ${vehicle.status}`}><CarFront size={15} /><span /></button>)}
      {!navigationActive && workshops.slice(0, 6).map((workshop, index) => <button key={workshop.id} className={`sim-workshop sim-w${index + 1} ${selectedWorkshopId === workshop.id ? "selected" : ""}`} onClick={() => selectWorkshop(workshop.id)} title={workshop.name}><Building2 size={14} /><span>{index + 1}</span></button>)}
      <button className="sim-incident" aria-label="Insiden severity tinggi"><TriangleAlert size={14} /></button>
    </div>
    <div className="map-atmosphere" />
    <div className="map-tools"><button aria-label="Perbesar"><Plus /></button><button aria-label="Perkecil"><Minus /></button><button aria-label="Kompas"><Compass /></button><button aria-label="Lokasi saya"><LocateFixed /></button><button aria-label="Layer peta"><Layers3 /></button></div>
    <div className="map-provider-badge">PETA 3D <small>Layanan live belum tersedia</small></div>
  </div>;
}

function NavigationArrow() { return <svg viewBox="0 0 24 30"><path d="M12 1 23 28 12 23 1 28Z" fill="#ecf8ff" stroke="#1688ff" strokeWidth="1.5" /></svg>; }
