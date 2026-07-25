import Link from "next/link";

export default function NotFound() {
  return <main className="centered-state"><span className="eyebrow">404 · RUTE TIDAK DIKENAL</span><h1>Halaman keluar dari jalur.</h1><p>Kembali ke dashboard.</p><Link className="button primary" href="/dashboard">Kembali ke dashboard</Link></main>;
}
