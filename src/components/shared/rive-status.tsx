"use client";

import { useRive } from "@rive-app/react-canvas";

export function RiveVehicleStatus({ className = "" }: { className?: string }) {
  const { RiveComponent } = useRive({
    src: "/assets/autorev-vehicle.riv",
    stateMachines: "bumpy",
    autoplay: true,
  });
  return <div className={`rive-status ${className}`}><span className="rive-fallback">AR</span><RiveComponent aria-label="Animasi status kendaraan RevAuto" /></div>;
}
