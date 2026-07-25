import type { Conversation, Driver, NotificationItem, Report, RoutePoint, Vehicle, Workshop } from "@/types/domain";

const driverNames = ["Raka Pratama", "Dimas Mahendra", "Fajar Nugraha", "Bayu Aditya", "Adit Firmansyah", "Reza Maulana", "Nanda Saputra", "Rizky Kurnia", "Agus Wijaya", "Ilham Ramadhan", "Yoga Permana", "Andri Setiawan", "Bagas Putra", "Eko Wibowo", "Arif Hidayat", "Deni Hermawan", "Taufik Akbar", "Surya Darma"];
export const drivers: Driver[] = driverNames.map((name, index) => ({ id: `drv-${index + 1}`, name, phone: `+62 812-${String(4100 + index)}-${String(8200 + index)}`, online: index < 16, score: 4.7 + (index % 3) / 10 }));

const models = [
  "BYD Sealion 7",
  "BYD Seal",
  "BYD Seagull",
  "BYD Dolphin",
  "VinFast VF6",
  "VinFast VF8",
  "VinFast VF9",
  "Hyundai Ioniq 5",
  "Hyundai Palisade",
  "Tesla Model S",
  "Tesla Model Y",
];
const areas = ["Petojo", "Grogol", "Cengkareng", "Pluit", "Kebon Jeruk", "Palmerah", "Tanah Abang", "Kemayoran", "Kelapa Gading", "PIK", "Alam Sutera", "Tangerang"];
const statuses: Vehicle["status"][] = ["Dalam Perjalanan", "Aktif", "Aktif", "Parkir", "Aktif", "Dalam Perbaikan", "Perlu Pemeriksaan", "Offline"];

export const vehicles: Vehicle[] = Array.from({ length: 24 }, (_, index) => ({
  id: `veh-${index + 1}`,
  plate: `B ${1234 + index * 127} ${["AUT", "REV", "FCT", "EVO"][index % 4]}`,
  model: models[index % models.length],
  driverId: index < 18 ? `drv-${index + 1}` : undefined,
  driver: index < 18 ? drivers[index].name : "Belum ditugaskan",
  status: statuses[index % statuses.length],
  battery: index === 6 ? 16 : 93 - (index * 7) % 68,
  range: 110 + (index * 31) % 280,
  odometer: 12640 + index * 1289,
  area: areas[index % areas.length],
  lastUpdate: `${2 + index % 12} dtk lalu`,
  coordinates: { longitude: 106.805 + (index % 8) * .008, latitude: -6.205 + Math.floor(index / 8) * .018 },
  heading: (index * 37) % 360,
  health: index % 6 === 0 ? 72 : 88 + index % 11,
  tirePressure: index === 0 ? 27 : 33,
  nextMaintenance: `${3 + index % 18} hari lagi`,
}));

const workshopSeed = [
  ["AutoCare Petojo", "Petojo", 2.8, 11, 4.9, 106.816, -6.168],
  ["BlueTorque Garage", "Grogol", 4.1, 16, 4.8, 106.790, -6.164],
  ["RevPoint Grogol", "Grogol", 4.8, 19, 4.7, 106.783, -6.172],
  ["E-Motion Workshop", "Kemayoran", 5.6, 22, 4.9, 106.846, -6.164],
  ["UrbanDrive Service Hub", "Kebon Jeruk", 7.2, 26, 4.6, 106.773, -6.190],
  ["VoltCare Cengkareng", "Cengkareng", 9.4, 32, 4.8, 106.724, -6.151],
  ["MetroFleet Auto Center", "Palmerah", 5.9, 24, 4.5, 106.795, -6.199],
  ["Northline Body Repair", "Pluit", 8.2, 29, 4.7, 106.787, -6.126],
  ["Prima EV Service", "Kelapa Gading", 11.6, 38, 4.8, 106.905, -6.158],
  ["Velocity Workshop PIK", "PIK", 14.3, 42, 4.9, 106.739, -6.108],
] as const;

const parts = ["Ban 205/55 R16", "Brake Pad Front", "Bumper Depan BYD M6", "Lampu Depan Kanan", "Coolant EV", "Cabin Filter"];
export const workshops: Workshop[] = workshopSeed.map((w, index) => ({
  id: `ws-${index + 1}`, name: w[0], area: w[1], distance: w[2], travelTime: w[3], rating: w[4],
  tier: index < 3 ? "Priority" : index < 7 ? "Certified" : "Partner", address: `Jl. Operasional ${index + 2}, ${w[1]}, Jakarta`,
  queue: index % 4, capacity: index === 6 ? "Penuh" : index % 3 === 1 ? "Terbatas" : "Tersedia", open: index !== 6,
  evCapable: index !== 7, emergency: index < 4, capabilities: index % 2 ? ["General Service", "EV", "Battery"] : ["Tire Service", "Body Repair", "General Service"],
  coordinates: { longitude: w[5], latitude: w[6] }, responseTime: 8 + index * 2, repairEstimate: `${2 + index % 4}–${4 + index % 5} jam`, phone: `+62 21 555 ${1100 + index}`,
  inventory: Array.from({ length: 4 }, (_, partIndex) => { const stock = (12 + index * 3 - partIndex * 4) % 19; return { id: `inv-${index}-${partIndex}`, name: parts[(index + partIndex) % parts.length], partNumber: `AR-${205 + index}-${55 + partIndex}`, compatible: [models[(index + partIndex) % models.length], models[(index + partIndex + 1) % models.length]], stock, reserved: stock > 3 ? index % 3 : 0, category: partIndex === 0 ? "Ban" : partIndex === 1 ? "Rem" : "Suku cadang", updatedAt: `${3 + index} menit lalu` }; }),
}));

const reportStatus = ["Dilaporkan", "Sedang Ditinjau", "Bengkel Ditugaskan", "Dalam Perbaikan", "Selesai"];
export const reports: Report[] = Array.from({ length: 16 }, (_, index) => ({ id: `RPT-2026-0722-${String(148 - index).padStart(4, "0")}`, vehicleId: vehicles[index].id, plate: vehicles[index].plate, driver: vehicles[index].driver, title: index === 0 ? "Indikator tekanan ban menyala" : ["Getaran saat pengereman", "Jadwal inspeksi berkala", "Daya baterai turun cepat", "Lampu utama redup"][index % 5], category: ["Ban dan roda", "Rem", "Perawatan", "Baterai atau charging", "Lampu"][index % 5], severity: index === 5 ? "Darurat" : index % 4 === 0 ? "Tinggi" : index % 3 === 0 ? "Rendah" : "Sedang", status: reportStatus[index % reportStatus.length], location: vehicles[index].area, createdAt: `${8 + index % 10}:${String(index * 7 % 60).padStart(2, "0")}`, description: "Driver mendeteksi perubahan kondisi kendaraan saat menjalankan tugas operasional.", workshop: index % 3 ? workshops[index % workshops.length].name : undefined }));

export const conversations: Conversation[] = Array.from({ length: 8 }, (_, index) => ({ id: `chat-${index + 1}`, participant: index === 0 ? "Jonathan Emanuel" : drivers[index + 2].name, role: index === 0 ? "Fleet Owner" : "Driver", vehicle: vehicles[index].plate, online: index < 5, unread: index === 2 ? 3 : 0, messages: index === 0 ? [
  { id: "m1", sender: "me", text: "Pak, indikator tekanan ban menyala sejak tadi pagi.", time: "13.42", read: true },
  { id: "m2", sender: "them", text: "Baik, berhenti di lokasi yang aman dahulu. Saya cek bengkel terdekat.", time: "13.43", read: true },
  { id: "m3", sender: "me", text: "Posisi aman. Tekanan ban belakang kanan tercatat 27 PSI.", time: "13.45", read: true },
  { id: "m4", sender: "them", text: "AutoCare Petojo tersedia dan hanya 11 menit dari lokasi Anda.", time: "13.46", read: true },
] : [{ id: `m-${index}`, sender: "them", text: "Pembaruan kendaraan sudah saya kirim. Kondisi operasional aman.", time: `1${index}.20`, read: true }] }));

export const initialNotifications: NotificationItem[] = Array.from({ length: 20 }, (_, index) => ({ id: `notif-${index + 1}`, type: ["Laporan", "Bengkel", "Pesan", "Perawatan"][index % 4], title: ["Laporan kendaraan baru", "Bengkel menerima permintaan", "Pesan dari driver", "Perawatan dijadwalkan"][index % 4], detail: `${vehicles[index % vehicles.length].plate} · ${areas[index % areas.length]}`, time: `${2 + index * 3} mnt lalu`, read: index > 4 }));

export const navigationRoute: RoutePoint[] = [{x:18,y:74},{x:24,y:67},{x:31,y:66},{x:37,y:57},{x:45,y:53},{x:51,y:44},{x:60,y:43},{x:66,y:34},{x:75,y:30},{x:82,y:22}];

export const operationalTimeline = [
  ["14.08", "AutoCare Petojo menerima permintaan", "B 1234 AUT"], ["13.52", "Driver mengirim laporan tekanan ban", "Raka Pratama"], ["13.31", "Unit tiba di bengkel rekanan", "B 8871 REV"], ["12.44", "Stok bumper depan dikonfirmasi", "RevPoint Grogol"], ["11.16", "Perbaikan kendaraan selesai", "B 3281 AUT"],
];
