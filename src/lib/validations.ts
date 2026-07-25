import { z } from "zod";

export const reportSchema = z.object({
  vehicleId: z.string().min(1, "Pilih kendaraan"),
  category: z.string().min(1, "Pilih kategori masalah"),
  severity: z.enum(["Rendah", "Sedang", "Tinggi", "Darurat"]),
  location: z.string().min(3, "Tentukan lokasi kendaraan"),
  title: z.string().min(5, "Judul minimal 5 karakter"),
  description: z.string().min(15, "Deskripsi minimal 15 karakter"),
  canMove: z.boolean(),
});
export type ReportFormValues = z.infer<typeof reportSchema>;
