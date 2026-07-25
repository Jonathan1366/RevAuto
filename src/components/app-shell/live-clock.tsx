"use client";

import { useEffect, useState } from "react";

export function LiveClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const timer = window.setInterval(() => setNow(new Date()), 1000); return () => window.clearInterval(timer); }, []);
  if (!now) return <span className="live-clock">--:-- WIB</span>;
  return <span className="live-clock">{now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} <small>WIB</small></span>;
}
