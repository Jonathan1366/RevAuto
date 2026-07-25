"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { CarFront, Command, MapPinned, MessageSquareText, Phone, Plus, Search, UserRoundCog, Wrench, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useAppStore } from "@/stores/use-app-store";

const commands = [
  ["Cari kendaraan", "/fleet", CarFront], ["Buat laporan baru", "/reports/new", Plus], ["Buka peta bengkel", "/command-center", MapPinned], ["Hubungi owner", "/messages", Phone], ["Buka pesan", "/messages", MessageSquareText], ["Kendaraan bermasalah", "/fleet", Wrench], ["Ganti role", "/settings", UserRoundCog],
] as const;

export function CommandPalette() {
  const router = useRouter(); const open = useAppStore((s) => s.commandOpen); const setOpen = useAppStore((s) => s.setCommandOpen); const [query, setQuery] = useState("");
  const filtered = useMemo(() => commands.filter(([label]) => label.toLowerCase().includes(query.toLowerCase())), [query]);
  return <Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Portal><Dialog.Overlay className="dialog-overlay" /><Dialog.Content className="command-dialog"><Dialog.Title className="sr-only">Quick command</Dialog.Title><div className="command-search"><Search size={19} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari perintah, kendaraan, atau bengkel…" /><kbd>ESC</kbd></div><div className="command-list"><span className="eyebrow">PERINTAH CEPAT</span>{filtered.map(([label, href, Icon]) => <button key={label} onClick={() => { setOpen(false); router.push(href); }}><Icon size={18} /><span>{label}</span><Command size={13} /></button>)}</div><Dialog.Close className="dialog-close" aria-label="Tutup"><X size={18} /></Dialog.Close></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
