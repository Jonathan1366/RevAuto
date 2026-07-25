import { ReportDetailClient } from "@/components/reports/report-detail-client";
export default async function ReportDetailPage({params}:{params:Promise<{reportId:string}>}){const {reportId}=await params;return <ReportDetailClient id={reportId}/>}
