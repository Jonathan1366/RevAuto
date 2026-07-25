import { WorkshopDetailClient } from "@/components/workshops/workshop-detail-client";
export default async function WorkshopDetailPage({params}:{params:Promise<{workshopId:string}>}){const{workshopId}=await params;return <WorkshopDetailClient id={workshopId}/>}
