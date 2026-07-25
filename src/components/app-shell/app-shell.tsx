"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Bell, ChevronLeft, ChevronRight, Command, Menu, Radio, Search, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { BrandMark } from "@/components/shared/brand-mark";
import { CommandPalette } from "./command-palette";
import { LiveClock } from "./live-clock";
import { navigationForRole } from "@/config/navigation";
import { vehicles, workshops } from "@/data/mock-data";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/use-app-store";

const titles: Record<string, string> = { dashboard: "Ringkasan Operasi", "command-center": "Command Center", navigation: "Navigasi Aktif", fleet: "Armada", reports: "Laporan", workshops: "Bengkel Rekanan", messages: "Pesan", notifications: "Notifikasi", settings: "Pengaturan" };

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname(); const router = useRouter(); const role = useAppStore((s) => s.role); const collapsed = useAppStore((s) => s.sidebarCollapsed); const toggle = useAppStore((s) => s.toggleSidebar); const setCommandOpen = useAppStore((s) => s.setCommandOpen); const notifications = useAppStore((s) => s.notifications);
  const [mobileOpen, setMobileOpen] = useState(false); const [searchOpen, setSearchOpen] = useState(false); const [query, setQuery] = useState("");
  const items = navigationForRole(role); const title = titles[pathname.split("/").filter(Boolean)[0] ?? "dashboard"] ?? "Fleet Command";
  const commandSurface = pathname.startsWith("/command-center") || pathname.startsWith("/navigation");
  const liveDriverPage = commandSurface && Boolean(process.env.NEXT_PUBLIC_MAPBOX_TOKEN) && process.env.NEXT_PUBLIC_USE_SIMULATED_MAP !== "true";
  const results = useMemo(() => query.length < 2 ? [] : [...vehicles.map((v) => ({ label: v.plate, sub: `${v.model} · ${v.driver}`, href: `/fleet/${v.id}` })), ...workshops.map((w) => ({ label: w.name, sub: `${w.area} · ${w.distance} km`, href: `/workshops/${w.id}` }))].filter((item) => `${item.label} ${item.sub}`.toLowerCase().includes(query.toLowerCase())).slice(0, 6), [query]);
  useEffect(() => { const onKey = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setCommandOpen(true); } }; window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey); }, [setCommandOpen]);
  return <div className={cn("app-shell", collapsed && "shell-collapsed", commandSurface && "map-shell")}>
    <aside className={cn("sidebar", mobileOpen && "mobile-open")}>
      <div className="sidebar-brand"><BrandMark compact={collapsed} /></div>
      <button
        className="sidebar-toggle"
        onClick={toggle}
        aria-label={collapsed ? "Buka sidebar" : "Ciutkan sidebar"}
        aria-expanded={!collapsed}
        
        title={collapsed ? "Buka menu" : "Sembunyikan menu"}
      >
        {collapsed ? <ChevronRight size={22} /> : <ChevronLeft size={22} />}
      </button>
      <nav>{items.map((item) => { const active = pathname === item.href || pathname.startsWith(`${item.href}/`); return <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={cn("nav-item", active && "active")} title={collapsed ? item.label : undefined}><item.icon size={23} /><span>{item.label}</span>{active && <motion.i layoutId="active-nav" />}</Link>; })}</nav><div className="sidebar-footer">{liveDriverPage && <div className="connectivity"><div><strong>Navigasi siap</strong><small>GPS terhubung</small></div></div>}<div className="profile-mini"><span>JE</span><div><strong>Jonathan E.</strong><small>{role === "owner" ? "Fleet Owner" : role === "driver" ? "Driver" : role === "workshop" ? "Workshop Partner" : "Administrator"}</small></div></div></div>
    </aside>
    <div className="shell-main"><header className="topbar"><div className="title-group"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Buka navigasi"><Menu size={24} /></button><div><span className="eyebrow"><Radio size={15} /> {liveDriverPage ? "NAVIGASI LIVE" : "OPERASI"}</span><h1>{title}</h1></div></div><div className="topbar-actions">{!liveDriverPage && <div className={cn("global-search", searchOpen && "expanded")}><Search size={20} /><input value={query} onFocus={() => setSearchOpen(true)} onChange={(event) => setQuery(event.target.value)} placeholder="Kendaraan, driver, bengkel…" />{results.length > 0 && searchOpen && <div className="search-results">{results.map((result) => <button key={result.href} onClick={() => { router.push(result.href); setSearchOpen(false); setQuery(""); }}><strong>{result.label}</strong><small>{result.sub}</small></button>)}</div>}<kbd onClick={() => setCommandOpen(true)}>⌘ K</kbd></div>}{liveDriverPage && <div className="topbar-status">Terhubung</div>}<LiveClock />{!liveDriverPage && <><Link href="/notifications" className="icon-button notification-button" aria-label="Notifikasi"><Bell size={22} />{notifications.filter((n) => !n.read).length > 0 && <span>{notifications.filter((n) => !n.read).length}</span>}</Link><button className="quick-command" onClick={() => setCommandOpen(true)}><Sparkles size={20} /><span>Quick command</span><Command size={17} /></button></>}</div></header>
      <motion.main
        key={pathname}
        className={cn("page-container", commandSurface && "command-page")}
        initial={commandSurface ? false : { opacity: 0, y: 9, filter: "blur(2px)" }}
        animate={commandSurface ? undefined : { opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={commandSurface ? undefined : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        {!commandSurface && <motion.i
          className="route-transition-line"
          aria-hidden="true"
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: [0, 1, 1], opacity: [0, 0.78, 0] }}
          transition={{ duration: 0.68, times: [0, 0.62, 1], ease: [0.22, 1, 0.36, 1] }}
        />}
        {children}
      </motion.main>
      <nav className="mobile-bottom-nav">{items.slice(0, 5).map((item) => <Link key={item.href} href={item.href} className={cn(pathname.startsWith(item.href) && "active")}><item.icon size={21} /><span>{item.label.split(" ")[0]}</span></Link>)}</nav>
    </div><CommandPalette />{mobileOpen && <button className="mobile-overlay" onClick={() => setMobileOpen(false)} aria-label="Tutup navigasi" />}
  </div>;
}
