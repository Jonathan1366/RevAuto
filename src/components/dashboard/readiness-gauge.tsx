"use client";

import { motion } from "motion/react";

export function ReadinessGauge({ value = 87 }: { value?: number }) {
  const circumference = 2 * Math.PI * 68;
  return <div className="readiness-gauge"><svg viewBox="0 0 180 180"><circle cx="90" cy="90" r="68" className="gauge-track" /><motion.circle cx="90" cy="90" r="68" className="gauge-progress" strokeDasharray={circumference} initial={{ strokeDashoffset: circumference }} animate={{ strokeDashoffset: circumference * (1 - value / 100) }} transition={{ duration: 1.4, ease: "easeOut" }} /><circle cx="90" cy="90" r="55" className="gauge-inner" /></svg><div><strong>{value}<small>%</small></strong><span>FLEET READY</span></div></div>;
}
