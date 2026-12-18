import { useEffect, useState } from 'react';
import type { Catatan, Profil } from './engine/types';
import type { SetelanHijri } from './hijri';
import type { Lokasi, SetelanShalat } from './shalat/waktu';

import { baca, KUNCI_DATA, tulis } from './simpan';

export type ModeTampilan = 'otomatis' | 'terang' | 'gelap';

export interface Tampilan {
  tema: string;
  mode: ModeTampilan;
}

export interface Data {
  catatan: Catatan[];
  profil: Profil;
  tampilan?: Tampilan;
  hijri?: SetelanHijri;
  /** Waktu terakhir pengguna menjawab "darah masih keluar". */
  cekDarah?: number;
  /** Lokasi untuk jadwal shalat. */
  lokasi?: Lokasi;
  /** true bila lokasi dipilih sendiri dari daftar kecamatan; bawaan: otomatis dari GPS. */
  lokasiManual?: boolean;
  shalat?: SetelanShalat;
  /** Qadha shalat yang sudah dikerjakan: kunci `${waktu}-${shalat}`. */
  qadhaSelesai?: string[];
  /** Notifikasi pengingat di aplikasi Android/iPhone (bawaan: mati). */
  pengingat?: boolean;
}

/** Mawar + tujuh tema warna AFLAK (lib/theme/app_theme.dart) agar seragam. */
export const TEMA: { id: string; nama: string; warna: string }[] = [
  { id: 'mawar', nama: 'Mawar', warna: '#a82c55' },
  { id: 'hijau', nama: 'Hijau Zamrud', warna: '#0d5c3a' },
  { id: 'biru', nama: 'Biru Samudra', warna: '#0e4c7a' },
  { id: 'teal', nama: 'Toska', warna: '#00636b' },
  { id: 'coklat', nama: 'Coklat Kayu', warna: '#6b4226' },
  { id: 'marun', nama: 'Merah Marun', warna: '#7a1f2b' },
  { id: 'ungu', nama: 'Ungu Anggur', warna: '#4f2d7f' },
  { id: 'abu', nama: 'Abu Batu', warna: '#37474f' },
];

function muat(): Data {
  try {
    const s = baca(KUNCI_DATA);
    if (s) return JSON.parse(s) as Data;
  } catch {
    /* abaikan */
  }
  return { catatan: [], profil: {} };
}

/** Data disimpan hanya di perangkat ini (lihat simpan.ts), tidak dikirim ke mana pun. */
export function useData() {
  const [data, setData] = useState<Data>(muat);
  useEffect(() => {
    tulis(KUNCI_DATA, JSON.stringify(data));
  }, [data]);
  return [data, setData] as const;
}

const JENIS = ['darah', 'berhenti', 'melahirkan'];
const WARNA = ['hitam', 'merah', 'asyqar', 'kuning', 'keruh'];

/** Periksa isi berkas cadangan. Mengembalikan data yang valid atau pesan kesalahan. */
export function bacaCadangan(teks: string, tampilanSekarang?: Tampilan): Data | string {
  let d: unknown;
  try {
    d = JSON.parse(teks);
  } catch {
    return 'Berkas bukan cadangan Kalender Haidl (bukan JSON).';
  }
  if (!d || typeof d !== 'object' || !Array.isArray((d as Data).catatan)) return 'Berkas tidak berisi daftar catatan.';
  const x = d as Data;
  for (const [i, c] of x.catatan.entries()) {
    const ok =
      c && typeof c === 'object' &&
      typeof c.id === 'string' &&
      typeof c.t === 'number' && Number.isFinite(c.t) &&
      JENIS.includes(c.jenis) &&
      (c.warna === undefined || WARNA.includes(c.warna));
    if (!ok) return `Catatan ke-${i + 1} di berkas rusak atau tidak dikenal.`;
  }
  return {
    catatan: [...x.catatan].sort((a, b) => a.t - b.t),
    profil: x.profil && typeof x.profil === 'object' ? x.profil : {},
    tampilan: x.tampilan ?? tampilanSekarang,
    hijri: x.hijri,
  };
}

export function idBaru() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
