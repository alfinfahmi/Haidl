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

export const TEMA: { id: string; nama: string; warna: string }[] = [
  { id: 'mawar', nama: 'Mawar', warna: '#b0305c' },
  { id: 'ungu', nama: 'Lavender', warna: '#6d4bb8' },
  { id: 'hijau', nama: 'Zaitun', warna: '#2f7a5f' },
  { id: 'biru', nama: 'Laut', warna: '#25679a' },
  { id: 'kopi', nama: 'Kopi', warna: '#8a5a3b' },
  { id: 'malam', nama: 'Malam', warna: '#3c4a6b' },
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
