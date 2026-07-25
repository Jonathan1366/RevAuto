"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { CheckCheck, FileImage, Image as ImageIcon, MessageSquareText, MoreHorizontal, Paperclip, Phone, Search, Send, Smile, SquarePen, Video, X } from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import { Button, StatusBadge } from "@/components/ui/primitives";
import { conversations as initialConversations } from "@/data/mock-data";
import type { Conversation, Message } from "@/types/domain";

export function MessagesClient() {
  const [conversations, setConversations] = useState<Conversation[]>(initialConversations);
  const [selectedId, setSelectedId] = useState(initialConversations[0].id);
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [typing, setTyping] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  const [attachment, setAttachment] = useState<string | null>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const selected = conversations.find((conversation) => conversation.id === selectedId) ?? conversations[0];
  const filtered = useMemo(() => conversations.filter((conversation) => `${conversation.participant} ${conversation.vehicle}`.toLowerCase().includes(query.toLowerCase())), [conversations, query]);

  const send = () => {
    if (!draft.trim() && !attachment) return;
    const message: Message = { id: `m-${Date.now()}`, sender: "me", text: draft.trim() || "Foto kondisi kendaraan terlampir.", time: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }), read: true };
    setConversations((items) => items.map((conversation) => conversation.id === selectedId ? { ...conversation, messages: [...conversation.messages, message] } : conversation));
    setDraft(""); setAttachment(null); setTyping(true);
    window.setTimeout(() => {
      const reply: Message = { id: `m-${Date.now()}-reply`, sender: "them", text: "Baik, saya sudah menerima pembaruannya. Silakan lanjut ke AutoCare Petojo dengan aman.", time: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }), read: true };
      setConversations((items) => items.map((conversation) => conversation.id === selectedId ? { ...conversation, messages: [...conversation.messages, reply] } : conversation));
      setTyping(false);
    }, 1500);
  };

  return <div className="messages-page"><div className="messaging-shell">
    <aside className="conversation-panel"><div className="conversation-heading"><div className="conversation-title"><span className="conversation-title-icon"><MessageSquareText /></span><div><span className="eyebrow">KOMUNIKASI ARMADA</span><h2>Pesan</h2></div></div><button className="new-message-button" aria-label="Tulis pesan" title="Tulis pesan" onClick={() => composerRef.current?.focus()}><SquarePen /><span>Tulis</span></button></div><div className="conversation-search"><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari percakapan…" /></div><div className="conversation-tabs"><button className="active">Semua</button><button>Belum dibaca</button><button>Driver</button></div><div className="conversation-list">{filtered.map((conversation) => { const last = conversation.messages.at(-1); return <button key={conversation.id} className={selectedId === conversation.id ? "active" : ""} onClick={() => { setSelectedId(conversation.id); setConversations((items) => items.map((item) => item.id === conversation.id ? { ...item, unread: 0 } : item)); }}><div className="avatar"><span>{initials(conversation.participant)}</span>{conversation.online && <i />}</div><div><div><strong>{conversation.participant}</strong><small>{last?.time}</small></div><span>{conversation.role} · {conversation.vehicle}</span><p>{last?.text}</p></div>{conversation.unread > 0 && <em>{conversation.unread}</em>}</button>; })}</div></aside>
    <section className="chat-panel"><header className="chat-header"><div className="avatar"><span>{initials(selected.participant)}</span><i /></div><div className="chat-person"><strong>{selected.participant}</strong><span><i />Online sekarang · {selected.vehicle}</span></div><StatusBadge tone="success">Operasional</StatusBadge><div className="chat-head-actions"><button onClick={() => setCallOpen(true)} aria-label="Telepon"><Phone /></button><button aria-label="Video"><Video /></button><button aria-label="Cari pesan"><Search /></button><button aria-label="Menu"><MoreHorizontal /></button></div></header><div className="chat-context"><span>TERKAIT KENDARAAN</span><strong>{selected.vehicle}</strong><em>BYD M6 · Laporan ban</em><button>Buka laporan</button></div><div className="message-history"><div className="date-separator"><span>Hari ini · 22 Juli 2026</span></div>{selected.messages.map((message) => <motion.div initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} className={`message-bubble ${message.sender}`} key={message.id}><p>{message.text}</p><span>{message.time}{message.sender === "me" && <CheckCheck />}</span></motion.div>)}{attachment && <div className="attachment-preview"><ImageIcon /><span>{attachment}</span><button onClick={() => setAttachment(null)}><X /></button></div>}{typing && <div className="typing-indicator"><i /><i /><i /><span>Owner sedang mengetik</span></div>}</div><div className="message-composer"><label><input type="file" accept="image/*" onChange={(event) => setAttachment(event.target.files?.[0]?.name ?? null)} /><Paperclip /></label><textarea ref={composerRef} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); send(); } }} placeholder="Tulis pembaruan operasional…" rows={1} /><button aria-label="Emoji"><Smile /></button><button className="send-button" onClick={send} aria-label="Kirim pesan"><Send /></button></div></section>
    <aside className="chat-info"><div className="contact-profile"><div className="avatar large"><span>JE</span><i /></div><h3>{selected.participant}</h3><p>{selected.role} · RevAuto Jakarta</p><div><button onClick={() => setCallOpen(true)}><Phone /><span>Telepon</span></button><button><Video /><span>Video</span></button><button><Search /><span>Cari</span></button></div></div><div className="shared-context"><span className="eyebrow">INFORMASI OPERASI</span><div><strong>Kendaraan</strong><span>{selected.vehicle}</span></div><div><strong>Laporan aktif</strong><span>RPT-2026-0722-0148</span></div><div><strong>Lokasi</strong><span>Petojo, Jakarta Pusat</span></div></div><div className="shared-media"><span className="eyebrow">MEDIA & DOKUMEN</span><div className="shared-media-empty"><FileImage /><span>Belum ada lampiran</span></div></div></aside>
  </div><Dialog.Root open={callOpen} onOpenChange={setCallOpen}><Dialog.Portal><Dialog.Overlay className="dialog-overlay" /><Dialog.Content className="call-dialog"><Dialog.Title className="sr-only">Panggilan</Dialog.Title><div className="call-ring"><span>JE</span><i /><i /></div><span className="eyebrow">PANGGILAN</span><h3>{selected.participant}</h3><p>+62 812 •••• 5678 · RevAuto Jakarta</p><small>Gunakan perangkat aktif.</small><div><Button onClick={() => setCallOpen(false)}>Batal</Button><a className="button primary" href="tel:+6281212345678"><Phone />Mulai panggilan</a></div></Dialog.Content></Dialog.Portal></Dialog.Root></div>;
}

function initials(name: string) { return name.split(" ").map((part) => part[0]).join("").slice(0, 2); }
