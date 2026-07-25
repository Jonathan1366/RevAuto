export interface SketchfabVehicleModel {
  id: string;
  fleetName: string;
  title: string;
  author: string;
  authorUrl: string;
  pageUrl: string;
  thumbnail: string;
}

export const sketchfabVehicleModels: SketchfabVehicleModel[] = [
  {
    id: "4eb4a93ae47b47f4b213dd89a0ad89f0",
    fleetName: "BYD Sealion 7",
    title: "2024 BYD Sealion 7",
    author: "Ddiaz Design",
    authorUrl: "https://sketchfab.com/ddiaz-design",
    pageUrl: "https://sketchfab.com/3d-models/2024-byd-sealion-7-4eb4a93ae47b47f4b213dd89a0ad89f0",
    thumbnail: "/assets/vehicles/sketchfab/byd-sealion-7.jpg",
  },
  {
    id: "2e82d2aaaa3d47debf39b1160d3fe376",
    fleetName: "BYD Seal",
    title: "2024 BYD Seal",
    author: "Ddiaz Design",
    authorUrl: "https://sketchfab.com/ddiaz-design",
    pageUrl: "https://sketchfab.com/3d-models/2024-byd-seal-2e82d2aaaa3d47debf39b1160d3fe376",
    thumbnail: "/assets/vehicles/sketchfab/byd-seal.jpg",
  },
  {
    id: "7ffd92188fcd43429545e5e0b12c416c",
    fleetName: "BYD Seagull",
    title: "2024 BYD Seagull",
    author: "Ddiaz Design",
    authorUrl: "https://sketchfab.com/ddiaz-design",
    pageUrl: "https://sketchfab.com/3d-models/2024-byd-seagull-7ffd92188fcd43429545e5e0b12c416c",
    thumbnail: "/assets/vehicles/sketchfab/byd-seagull.jpg",
  },
  {
    id: "e8f3cf54c0e545b1b290d7a55ca77fca",
    fleetName: "BYD Dolphin",
    title: "2024 BYD Dolphin",
    author: "Ddiaz Design",
    authorUrl: "https://sketchfab.com/ddiaz-design",
    pageUrl: "https://sketchfab.com/3d-models/2024-byd-dolphin-e8f3cf54c0e545b1b290d7a55ca77fca",
    thumbnail: "/assets/vehicles/sketchfab/byd-dolphin.jpg",
  },
  {
    id: "aa05ba4d64334f218386fb51c1e3eecd",
    fleetName: "VinFast VF6",
    title: "VinFast VF6",
    author: "Leo Tran",
    authorUrl: "https://sketchfab.com/Leotran07",
    pageUrl: "https://sketchfab.com/3d-models/vinfast-vf6-aa05ba4d64334f218386fb51c1e3eecd",
    thumbnail: "/assets/vehicles/sketchfab/vinfast-vf6.jpg",
  },
  {
    id: "49c2fb2d989849db86967f8f4b6f9507",
    fleetName: "VinFast VF8",
    title: "VinFast VF8",
    author: "Leo Tran",
    authorUrl: "https://sketchfab.com/Leotran07",
    pageUrl: "https://sketchfab.com/3d-models/vinfast-vf8-49c2fb2d989849db86967f8f4b6f9507",
    thumbnail: "/assets/vehicles/sketchfab/vinfast-vf8.jpg",
  },
  {
    id: "eb0bf6c601944289aac22f99485af0f5",
    fleetName: "VinFast VF9",
    title: "VinFast VF9",
    author: "Leo Tran",
    authorUrl: "https://sketchfab.com/Leotran07",
    pageUrl: "https://sketchfab.com/3d-models/vinfast-vf9-eb0bf6c601944289aac22f99485af0f5",
    thumbnail: "/assets/vehicles/sketchfab/vinfast-vf9.jpg",
  },
  {
    id: "53f1b0e8d2e4473ab543b7f0c67a258a",
    fleetName: "Hyundai Ioniq 5",
    title: "Hyundai Ioniq 5 2022",
    author: "SQUIR3D",
    authorUrl: "https://sketchfab.com/SQUIR3D",
    pageUrl: "https://sketchfab.com/3d-models/hyundai-ioniq-5-2022-53f1b0e8d2e4473ab543b7f0c67a258a",
    thumbnail: "/assets/vehicles/sketchfab/hyundai-ioniq-5.jpg",
  },
  {
    id: "d6a4d98ea0f34584a9228f854028e3f4",
    fleetName: "Hyundai Palisade",
    title: "Hyundai Palisade 2020",
    author: "SQUIR3D",
    authorUrl: "https://sketchfab.com/SQUIR3D",
    pageUrl: "https://sketchfab.com/3d-models/hyundai-palisade-2020-d6a4d98ea0f34584a9228f854028e3f4",
    thumbnail: "/assets/vehicles/sketchfab/hyundai-palisade.jpg",
  },
  {
    id: "2319afe5d8664297bd5a404cd3069af8",
    fleetName: "Tesla Model S",
    title: "Tesla Model S",
    author: "arloc",
    authorUrl: "https://sketchfab.com/arloc",
    pageUrl: "https://sketchfab.com/3d-models/tesla-model-s-2319afe5d8664297bd5a404cd3069af8",
    thumbnail: "/assets/vehicles/sketchfab/tesla-model-s.jpg",
  },
  {
    id: "b083d9e8def44d878db35299160f2556",
    fleetName: "Tesla Model Y",
    title: "Tesla Model Y White with interior",
    author: "dragosburian",
    authorUrl: "https://sketchfab.com/dragosburian",
    pageUrl: "https://sketchfab.com/3d-models/tesla-model-y-white-with-interior-b083d9e8def44d878db35299160f2556",
    thumbnail: "/assets/vehicles/sketchfab/tesla-model-y.jpg",
  },
];

export function getSketchfabVehicleModel(vehicleModel: string) {
  const normalized = vehicleModel.trim().toLocaleLowerCase("id-ID");
  if (!normalized) return undefined;

  const exactMatch = sketchfabVehicleModels.find(
    (model) => model.fleetName.toLocaleLowerCase("id-ID") === normalized,
  );
  if (exactMatch) return exactMatch;

  const brandFallbacks: Array<[string, string]> = [
    ["byd", "4eb4a93ae47b47f4b213dd89a0ad89f0"],
    ["vinfast", "49c2fb2d989849db86967f8f4b6f9507"],
    ["hyundai", "53f1b0e8d2e4473ab543b7f0c67a258a"],
    ["tesla", "b083d9e8def44d878db35299160f2556"],
  ];
  const brandFallback = brandFallbacks.find(([brand]) => normalized.includes(brand));
  if (brandFallback) {
    return sketchfabVehicleModels.find((model) => model.id === brandFallback[1]);
  }

  const stableIndex = Array.from(normalized).reduce(
    (total, character) => (total * 31 + character.charCodeAt(0)) >>> 0,
    0,
  ) % sketchfabVehicleModels.length;
  return sketchfabVehicleModels[stableIndex];
}
