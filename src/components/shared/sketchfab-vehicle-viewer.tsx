"use client";

import { Box } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { getSketchfabVehicleModel, type SketchfabVehicleModel } from "@/data/sketchfab-vehicles";

function embedUrl(model: SketchfabVehicleModel, autostart: boolean, lightInterface: boolean) {
  const params = new URLSearchParams({
    autostart: autostart ? "1" : "0",
    preload: "1",
    camera: "0",
    dnt: "1",
    ui_theme: lightInterface ? "light" : "dark",
    ui_infos: "0",
    ui_controls: "0",
    ui_general_controls: "0",
    ui_inspector: "0",
    ui_settings: "0",
    ui_help: "0",
    ui_vr: "0",
    ui_fullscreen: "0",
    ui_annotations: "0",
    ui_watermark: "0",
    ui_watermark_link: "0",
    ui_hint: "0",
    ui_stop: "0",
  });
  return `https://sketchfab.com/models/${model.id}/embed?${params.toString()}`;
}

export function SketchfabVehicleViewer({
  vehicleModel,
  model: suppliedModel,
  className,
  autostart = true,
}: {
  vehicleModel?: string;
  model?: SketchfabVehicleModel;
  className?: string;
  autostart?: boolean;
}) {
  const { theme } = useTheme();
  const model = suppliedModel ?? (vehicleModel ? getSketchfabVehicleModel(vehicleModel) : undefined);
  const lightInterface = theme === "light" || theme === "warm";

  if (!model) {
    return (
      <div className={cn("sketchfab-vehicle-viewer unavailable", className)}>
        <Box />
        <strong>Model 3D belum tersedia</strong>
        <small>{vehicleModel ?? "Kendaraan tidak dikenali"}</small>
      </div>
    );
  }

  return (
    <figure
      className={cn("sketchfab-vehicle-viewer", className)}
      data-model-id={model.id}
      aria-label={`${model.fleetName} · model 3D interaktif`}
    >
      <div className="sketchfab-frame" style={{ backgroundImage: `url("${model.thumbnail}")` }}>
        <iframe
          key={model.id}
          title={`${model.fleetName} · model 3D interaktif`}
          src={embedUrl(model, autostart, lightInterface)}
          allow="autoplay; fullscreen; xr-spatial-tracking; accelerometer; gyroscope"
          allowFullScreen
          loading="eager"
          referrerPolicy="no-referrer"
        />
      </div>
    </figure>
  );
}
