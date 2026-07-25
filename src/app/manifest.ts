import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return { name: "RevAuto Fleet Command", short_name: "RevAuto", start_url: "/dashboard", display: "standalone", background_color: "#05070b", theme_color: "#1688ff" };
}
