"use client";

import { motion } from "motion/react";
import type { LucideIcon } from "lucide-react";
import { GlassPanel } from "@/components/ui/primitives";

export function MetricCard({ label, value, suffix, note, icon: Icon, tone = "blue" }: { label: string; value: string | number; suffix?: string; note: string; icon: LucideIcon; tone?: "blue" | "green" | "amber" | "red" }) {
  return <motion.div whileHover={{ y: -3 }} transition={{ duration: .18 }}><GlassPanel className={`metric-card tone-${tone}`}><div className="metric-top"><span>{label}</span><Icon size={18} /></div><div className="metric-value">{value}<small>{suffix}</small></div><p>{note}</p><div className="metric-line" /></GlassPanel></motion.div>;
}
