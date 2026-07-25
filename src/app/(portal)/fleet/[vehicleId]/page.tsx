import { VehicleDetailClient } from "@/components/fleet/vehicle-detail-client";
export default async function VehicleDetailPage({params}:{params:Promise<{vehicleId:string}>}){const{vehicleId}=await params;return <VehicleDetailClient id={vehicleId}/>}
