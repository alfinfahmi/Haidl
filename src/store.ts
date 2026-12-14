import { useEffect, useState } from 'react';
import type { Catatan, Profil } from './engine/types';

const KUNCI = 'haidl:v1';

export interface Data {
  catatan: Catatan[];
  profil: Profil;
}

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
