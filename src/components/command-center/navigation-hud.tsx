"use client";

import { ArrowUp, Compass, CornerUpLeft, CornerUpRight, Flag, Gauge, LocateFixed, MapPinned, Pause, Play, RotateCcw, Route, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button, StatusBadge } from "@/components/ui/primitives";
import { maneuverGuidanceAtProgress } from "@/lib/geo";
import { useAppStore } from "@/stores/use-app-store";
import type { CongestionLevel, NavigationStep } from "@/types/domain";

function distanceLabel(meters: number) {
  if (meters < 1_000) return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  return `${(meters / 1_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} km`;
}

function TurnIcon({ step }: { step: NavigationStep | null }) {
  const modifier = step?.modifier ?? "straight";
  if (modifier.includes("uturn") || step?.maneuverType === "roundabout" || step?.maneuverType === "rotary") return <RotateCcw />;
  if (modifier.includes("left")) return <CornerUpLeft />;
  if (modifier.includes("right")) return <CornerUpRight />;
  return <ArrowUp />;
}

function laneArrow(indications: string[]) {
  const value = indications.join(" ");
  if (value.includes("left")) return "←";
  if (value.includes("right")) return "→";
  if (value.includes("uturn")) return "↶";
  return "↑";
}

function congestionMeta(congestion: CongestionLevel) {
  if (congestion === "severe") return { label: "Sangat padat", tone: "danger" as const };
  if (congestion === "heavy") return { label: "Padat", tone: "danger" as const };
  if (congestion === "moderate") return { label: "Sedang", tone: "warning" as const };
  if (congestion === "low") return { label: "Lancar", tone: "success" as const };
  return { label: "Traffic live", tone: "info" as const };
}

export function NavigationHud({ onExit }: { onExit?: () => void }) {
  const active = useAppStore((state) => state.navigationActive);
  const paused = useAppStore((state) => state.navigationPaused);
  const progress = useAppStore((state) => state.navigationProgress);
  const playbackSpeed = useAppStore((state) => state.navigationSpeed);
  const navigationMode = useAppStore((state) => state.navigationMode);
  const cameraMode = useAppStore((state) => state.cameraMode);
  const deviceLocation = useAppStore((state) => state.deviceLocation);
  const offRouteDistance = useAppStore((state) => state.offRouteDistance);
  const rerouting = useAppStore((state) => state.rerouting);
  const activeRoute = useAppStore((state) => state.activeRoute);
  const toggle = useAppStore((state) => state.toggleNavigationPause);
  const setPlaybackSpeed = useAppStore((state) => state.setNavigationSpeed);
  const setCameraMode = useAppStore((state) => state.setCameraMode);
  const stop = useAppStore((state) => state.stopNavigation);
  const restart = useAppStore((state) => state.restartNavigation);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const finishNavigation = () => {
    if (onExit) {
      onExit();
      window.setTimeout(() => useAppStore.getState().stopNavigation(), 240);
      return;
    }
    stop();
  };

  const guidance = useMemo(
    () => maneuverGuidanceAtProgress(activeRoute?.steps ?? [], activeRoute?.distance ?? 0, progress),
    [activeRoute, progress],
  );
  const currentStep = guidance.currentStep;
  const nextStep = guidance.nextStep;
  const arrived = progress >= 0.999;

  useEffect(() => {
    if (!active || paused || navigationMode !== "simulation") return;
    let previous = performance.now();
    const routeDurationMs = Math.max(1_000, (activeRoute?.duration ?? 90) * 1_000);
    const interval = window.setInterval(() => {
      const now = performance.now();
      const delta = now - previous;
      previous = now;
      const state = useAppStore.getState();
      if (!state.navigationActive || state.navigationPaused || state.navigationMode !== "simulation" || state.navigationProgress >= 1) return;
      state.setNavigationProgress(Math.min(1, state.navigationProgress + (delta / routeDurationMs) * state.navigationSpeed));
    }, 100);
    return () => window.clearInterval(interval);
  }, [active, activeRoute?.duration, navigationMode, paused]);

  useEffect(() => {
    if (!active || paused || !voiceEnabled || !currentStep?.instruction || arrived) return;
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const message = new SpeechSynthesisUtterance(currentStep.instruction);
    message.lang = "id-ID";
    message.rate = 0.94;
    window.speechSynthesis.speak(message);
    return () => window.speechSynthesis.cancel();
  }, [active, arrived, currentStep?.instruction, paused, voiceEnabled]);

  useEffect(() => () => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  if (!active) return null;

  const totalDistance = activeRoute?.distance ?? 7_400;
  const totalDuration = activeRoute?.duration ?? 1_080;
  const remainingDistance = Math.max(0, totalDistance * (1 - progress));
  const remainingSeconds = Math.max(0, totalDuration * (1 - progress));
  const remainingMinutes = Math.max(0, Math.ceil(remainingSeconds / 60));
  const eta = new Date(Date.now() + remainingSeconds * 1_000)
    .toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  const congestion = congestionMeta(activeRoute?.congestion ?? "moderate");
  const destination = activeRoute?.destination.name ?? "Tujuan perjalanan";
  const nextRoad = currentStep?.name ? `Menuju ${currentStep.name}` : "Ikuti jalur biru";
  const stepSpeed = guidance.segmentStep?.duration
    ? (guidance.segmentStep.distance / guidance.segmentStep.duration) * 3.6
    : 0;
  const averageSpeed = totalDuration ? (totalDistance / totalDuration) * 3.6 : 0;
  const displayedSpeed = navigationMode === "gps"
    ? deviceLocation?.speedKmh ?? (stepSpeed || averageSpeed)
    : stepSpeed || averageSpeed;
  const modeLabel = navigationMode === "gps" ? "GPS LIVE" : `PRATINJAU ${playbackSpeed}×`;

  return (
    <div className="navigation-hud">
      <div className="nav-instruction">
        <div className="nav-guidance-meta">
          <span><Route /> NAVIGASI</span>
          <strong><Flag />{destination}</strong>
        </div>

        <div className="nav-primary-maneuver">
          <div className="turn-arrow"><TurnIcon step={currentStep} /></div>
          <div className="nav-instruction-copy">
            <span>DALAM {distanceLabel(guidance.distanceToCurrent)}</span>
            <strong>{currentStep?.instruction ?? "Ikuti rute menuju tujuan"}</strong>
            <small>{nextRoad}</small>
          </div>
        </div>

        {currentStep?.lanes && currentStep.lanes.length > 0 && (
          <div className="nav-lanes" aria-label="Panduan lajur">
            <small>LAJUR</small>
            <span>
              {currentStep.lanes.map((lane, index) => (
                <i key={`${lane.indications.join("-")}-${index}`} className={lane.valid ? "valid" : ""}>
                  {laneArrow(lane.indications)}
                </i>
              ))}
            </span>
          </div>
        )}

        {nextStep && (
          <div className="next-maneuver-preview">
            <small>BERIKUTNYA</small>
            <strong><i><TurnIcon step={nextStep} /></i>{distanceLabel(guidance.distanceToNext)}</strong>
            <span>{nextStep.name || nextStep.instruction}</span>
          </div>
        )}

        <div className="nav-trip-summary">
          <div><small>TIBA</small><strong>{eta}</strong></div>
          <div><small>SISA WAKTU</small><strong>{remainingMinutes} mnt</strong></div>
          <div><small>JARAK</small><strong>{distanceLabel(remainingDistance)}</strong></div>
          <StatusBadge tone={congestion.tone}>{congestion.label}</StatusBadge>
        </div>
      </div>

      <div className="nav-speed-readout">
        <Gauge />
        <span><small>KECEPATAN</small><strong>{Math.round(displayedSpeed)}<em> km/h</em></strong></span>
        <small>{modeLabel}</small>
      </div>

      {(rerouting || (navigationMode === "gps" && offRouteDistance !== null && offRouteDistance > 55)) && (
        <div className="nav-reroute-banner"><Route />{rerouting ? "Menghitung ulang rute…" : `Keluar rute ${Math.round(offRouteDistance ?? 0)} meter`}</div>
      )}

      <div className="nav-controls">
        <button onClick={() => setVoiceEnabled(!voiceEnabled)} className={voiceEnabled ? "active" : ""} aria-label={voiceEnabled ? "Matikan suara navigasi" : "Aktifkan suara navigasi"}>
          {voiceEnabled ? <Volume2 /> : <VolumeX />}
        </button>
        <button onClick={() => { setCameraMode("follow"); window.dispatchEvent(new Event("autorev:follow-route")); }} className={cameraMode === "follow" ? "active" : ""} aria-label="Kamera mengikuti arah kendaraan"><LocateFixed /></button>
        <button onClick={() => setCameraMode("north-up")} className={cameraMode === "north-up" ? "active" : ""} aria-label="Kamera menghadap utara"><Compass /></button>
        <button onClick={() => { setCameraMode("overview"); window.dispatchEvent(new Event("autorev:fit-route")); }} className={cameraMode === "overview" ? "active" : ""} aria-label="Lihat ringkasan rute"><MapPinned /></button>
        <button onClick={toggle} className="play-control" aria-label={paused ? "Lanjutkan" : "Jeda"}>{paused ? <Play /> : <Pause />}</button>
        {navigationMode === "simulation" && ([1, 2, 4] as const).map((value) => <button key={value} className={playbackSpeed === value ? "active" : ""} onClick={() => setPlaybackSpeed(value)}>{value}×</button>)}
        {navigationMode === "simulation" && <button onClick={restart} aria-label="Mulai ulang"><RotateCcw /></button>}
        <Button variant="danger" onClick={finishNavigation}><X size={20} />Akhiri navigasi</Button>
      </div>

      <div className="nav-progress-line"><i style={{ width: `${progress * 100}%` }} /></div>
      {arrived && (
        <div className="arrival-overlay">
          <Flag size={20} />
          <h3>Anda telah tiba</h3>
          <p>{destination} sudah dekat.</p>
          <Button variant="primary" onClick={finishNavigation}>Selesaikan perjalanan</Button>
        </div>
      )}
    </div>
  );
}
