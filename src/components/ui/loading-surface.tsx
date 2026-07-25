"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export function LoadingSurface({
  label = "Menyiapkan tampilan",
  compact = false,
  className,
}: {
  label?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <motion.div
      className={cn("loading-surface", compact && "compact", className)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      role="status"
      aria-live="polite"
    >
      <div className="line-loader" aria-hidden="true">
        <motion.i
          animate={{ rotate: 360 }}
          transition={{ duration: 1.05, ease: "linear", repeat: Infinity }}
        />
        <span />
      </div>
      <motion.p
        initial={{ opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: 0.08 }}
      >
        {label}
      </motion.p>
      <div className="loading-meter" aria-hidden="true"><i /></div>
    </motion.div>
  );
}
