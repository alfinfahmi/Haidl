import { useEffect, useState } from 'react';
import type { Catatan, Profil } from './engine/types';

const KUNCI = 'haidl:v1';

export type ModeTampilan = 'otomatis' | 'terang' | 'gelap';

export interface Tampilan {
  tema: string;
  mode: ModeTampilan;
}

export interface Data {
  catatan: Catatan[];
  profil: Profil;
  tampilan?: Tampilan;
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
    const s = localStorage.getItem(KUNCI);
    if (s) return JSON.parse(s) as Data;
  } catch {
    /* abaikan */
  }
  return { catatan: [], profil: {} };
}

/** Data disimpan hanya di perangkat ini (localStorage), tidak dikirim ke mana pun. */
export function useData() {
  const [data, setData] = useState<Data>(muat);
  useEffect(() => {
    localStorage.setItem(KUNCI, JSON.stringify(data));
  }, [data]);
  return [data, setData] as const;
}

export function idBaru() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
