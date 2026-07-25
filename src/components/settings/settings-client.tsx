"use client";

import { useTheme } from "next-themes";
import { Coffee, Database, Moon, ShieldCheck, Sun, UserRoundCog } from "lucide-react";
import { GlassPanel, StatusBadge } from "@/components/ui/primitives";
import { useAppStore } from "@/stores/use-app-store";
import type { UserRole } from "@/types/domain";

const roles: { value: UserRole; label: string; note: string }[] = [
  { value: "owner", label: "Fleet Owner", note: "Armada dan analitik" },
  { value: "driver", label: "Driver", note: "Kendaraan dan navigasi" },
  { value: "workshop", label: "Workshop Partner", note: "Antrean dan stok" },
  { value: "admin", label: "Administrator", note: "Semua modul" },
];

const themes = [
  { value: "dark", label: "Dark", note: "Neon biru", icon: Moon },
  { value: "light", label: "Light", note: "Putih bersih", icon: Sun },
  { value: "warm", label: "Warm", note: "Putih hangat", icon: Coffee },
] as const;

export function SettingsClient() {
  const role = useAppStore((state) => state.role);
  const setRole = useAppStore((state) => state.setRole);
  const { theme, setTheme } = useTheme();

  return (
    <div>
      <div className="page-intro">
        <div><span className="eyebrow">PREFERENSI</span><h2>Pengaturan</h2><p>Atur tampilan dan akses.</p></div>
        <StatusBadge tone="success">Normal</StatusBadge>
      </div>
      <div className="settings-grid">
        <GlassPanel className="settings-card">
          <div className="settings-card-head"><UserRoundCog /><div><h3>Ganti role</h3><p>Pilih akses kerja.</p></div></div>
          <div className="role-settings">
            {roles.map((item) => (
              <button
                className={role === item.value ? "active" : ""}
                onClick={() => setRole(item.value)}
                aria-pressed={role === item.value}
                key={item.value}
              >
                <span>{item.label.slice(0, 2).toUpperCase()}</span>
                <div><strong>{item.label}</strong><small>{item.note}</small></div>
                {role === item.value && <StatusBadge tone="success">Selected</StatusBadge>}
              </button>
            ))}
          </div>
        </GlassPanel>
        <div className="settings-column">
          <GlassPanel className="settings-card">
            <div className="settings-card-head"><Sun /><div><h3>Tampilan</h3><p>Berlaku ke seluruh dashboard.</p></div></div>
            <div className="theme-select">
              {themes.map((item) => {
                const Icon = item.icon;
                return (
                  <button className={theme === item.value ? "active" : ""} onClick={() => setTheme(item.value)} key={item.value}>
                    <Icon /><span><strong>{item.label}</strong><small>{item.note}</small></span>
                  </button>
                );
              })}
            </div>
            <p className="map-time-note">Peta mengikuti waktu lokal otomatis.</p>
          </GlassPanel>
          <GlassPanel className="settings-card system-config">
            <div className="settings-card-head"><Database /><div><h3>Integrasi</h3><p>Status layanan.</p></div></div>
            <div><span>Map & traffic</span><StatusBadge tone={process.env.NEXT_PUBLIC_MAPBOX_TOKEN ? "success" : "warning"}>{process.env.NEXT_PUBLIC_MAPBOX_TOKEN ? "Terhubung" : "Atur token"}</StatusBadge></div>
            <div><span>GPS perangkat</span><StatusBadge tone="info">Siap</StatusBadge></div>
            <div><span>Backend armada</span><StatusBadge>Belum terhubung</StatusBadge></div>
          </GlassPanel>
          <GlassPanel className="settings-card">
            <div className="settings-card-head"><ShieldCheck /><div><h3>Keselamatan</h3><p>Pengaturan berkendara.</p></div></div>
            <div className="setting-toggle"><span><strong>Hemat data</strong><small>Kurangi update peta</small></span><button aria-label="Aktifkan mode hemat data"><i /></button></div>
            <div className="setting-toggle"><span><strong>Notifikasi</strong><small>Laporan dan pesan</small></span><button className="active" aria-label="Notifikasi aktif"><i /></button></div>
          </GlassPanel>
        </div>
      </div>
    </div>
  );
}
