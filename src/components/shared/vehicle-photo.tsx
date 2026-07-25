import Image from "next/image";
import { cn } from "@/lib/utils";
import { getSketchfabVehicleModel } from "@/data/sketchfab-vehicles";

export function VehiclePhoto({
  model,
  className,
  priority = false,
}: {
  model: string;
  className?: string;
  priority?: boolean;
}) {
  const model3D = getSketchfabVehicleModel(model);

  return (
    <figure className={cn("vehicle-photo", className)}>
      <Image
        src={model3D?.thumbnail ?? "/assets/vehicles/byd-m6.jpg"}
        alt={`${model} armada RevAuto`}
        fill
        priority={priority}
        sizes="(max-width: 720px) 100vw, (max-width: 1300px) 33vw, 25vw"
      />
    </figure>
  );
}
