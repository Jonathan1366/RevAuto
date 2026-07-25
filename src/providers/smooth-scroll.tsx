"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function SmoothScroll() {
  const pathname = usePathname();
  useEffect(() => {
    const nativeScrollRoutes = ["/command-center", "/navigation", "/dashboard", "/fleet"];
    if (nativeScrollRoutes.some((route) => pathname.startsWith(route))) return;
    const lenis = new Lenis({ autoRaf: true, smoothWheel: true });
    return () => lenis.destroy();
  }, [pathname]);
  return null;
}
