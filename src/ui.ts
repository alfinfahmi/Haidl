import { type Hukum, type Warna } from './engine/types';

export const HUKUM_LABEL: Record<Hukum, string> = {
  haid: 'Haid',
  nifas: 'Nifas',
  istihadhah: 'Istihadhah',
  suci: 'Suci',
  mutahayyirah: 'Mutahayyirah',
};

export const WARNA_DARAH: Record<Warna, string> = {
  hitam: '#2b1416',
  merah: '#b3172f',
  asyqar: '#c8563a',
  kuning: '#d8a326',
  keruh: '#9a8a6f',
};

export const fmtTgl = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const fmtJam = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const fmtTglPendek = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
export const fmtBulan = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' });

const dua = (n: number) => String(n).padStart(2, '0');
/** Tanggal & jam lokal perangkat (tanpa konversi UTC). */
export function keTanggal(t: number) {
  const d = new Date(t);
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
}
export function keJam(t: number) {
  const d = new Date(t);
  return `${dua(d.getHours())}:${dua(d.getMinutes())}`;
}
export function dariInput(tgl: string, jam: string) {
  const [y, m, d] = tgl.split('-').map(Number);
  const [h, mi] = jam.split(':').map(Number);
  return new Date(y, m - 1, d, h || 0, mi || 0).getTime();
}

export function awalHari(t: number) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
