"use client";

import { useState } from "react";
import { Box } from "lucide-react";
import { SketchfabVehicleViewer } from "@/components/shared/sketchfab-vehicle-viewer";
import { GlassPanel, SectionHeading, StatusBadge } from "@/components/ui/primitives";
import { sketchfabVehicleModels } from "@/data/sketchfab-vehicles";

export function Vehicle3DShowcase() {
  const [selectedId, setSelectedId] = useState(sketchfabVehicleModels[0].id);
  const selected = sketchfabVehicleModels.find((model) => model.id === selectedId) ?? sketchfabVehicleModels[0];

  return (
    <GlassPanel className="vehicle-3d-showcase">
      <SectionHeading
        eyebrow="GARASI 3D"
        title="Model armada interaktif"
        action={<StatusBadge tone="success">11 model</StatusBadge>}
      />
      <div className="vehicle-3d-showcase-layout">
        <div className="vehicle-model-picker" role="listbox" aria-label="Pilih model kendaraan 3D">
          {sketchfabVehicleModels.map((model) => (
            <button
              key={model.id}
              type="button"
              role="option"
              aria-selected={selected.id === model.id}
              className={selected.id === model.id ? "active" : ""}
              onClick={() => setSelectedId(model.id)}
            >
              <Box />
              <span><strong>{model.fleetName}</strong></span>
            </button>
          ))}
        </div>
        <SketchfabVehicleViewer model={selected} autostart />
      </div>
    </GlassPanel>
  );
}
