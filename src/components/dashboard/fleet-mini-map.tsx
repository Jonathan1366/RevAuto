"use client";

import Link from "next/link";
import { ArrowUpRight, LocateFixed, MapPin } from "lucide-react";
import { vehicles, workshops } from "@/data/mock-data";

export function FleetMiniMap() {
  return <div className="mini-map"><div className="map-grid" /><div className="map-river" />{vehicles.slice(0, 9).map((vehicle, index) => <button key={vehicle.id} className={`mini-vehicle marker-${index + 1}`} title={`${vehicle.plate} · ${vehicle.status}`}><span style={{ transform: `rotate(${vehicle.heading}deg)` }} /><i /></button>)}{workshops.slice(0, 3).map((workshop,index) => <button key={workshop.id} className={`mini-workshop workshop-${index + 1}`} title={workshop.name}><MapPin size={14} /></button>)}<div className="map-location-card"><LocateFixed size={16} /><div><strong>Jakarta Operations</strong><small>18 unit terpantau</small></div></div><Link href="/command-center" className="map-open">Buka Command Center <ArrowUpRight size={14} /></Link></div>;
}
