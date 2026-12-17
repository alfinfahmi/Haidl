/**
 * Kunci aplikasi (opsional): PIN 4–6 angka, ditambah sidik jari / Face ID di aplikasi
 * Android & iPhone bila perangkat mendukung. Mati secara bawaan.
 * PIN tidak disimpan; yang disimpan hanya hash SHA-256 dengan garam acak.
 */
import { NativeBiometric } from '@capgo/capacitor-native-biometric';
import { useCallback, useEffect, useState } from 'react';
import { baca, KUNCI_KUNCI, native, tulis } from './simpan';

export interface SetelanKunci {
  garam: string;
  hash: string;
  biometrik: boolean;
  /** Panjang PIN, agar layar kunci bisa langsung memeriksa tanpa tombol OK. */
  panjang: number;
}

/** Terkunci lagi bila aplikasi ditinggalkan selama ini. */
export const JEDA_KUNCI = 60_000;

export function bacaKunci(): SetelanKunci | null {
  try {
    const s = baca(KUNCI_KUNCI);
    const k = s ? JSON.parse(s) : null;
    return k && typeof k.hash === 'string' && typeof k.garam === 'string' ? k : null;
  } catch {
    return null;
  }
}

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

export async function hashPin(pin: string, garam: string) {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${garam}:${pin}`)));
}

export async function buatKunci(pin: string, biometrik: boolean): Promise<SetelanKunci> {
  const garam = hex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  return { garam, hash: await hashPin(pin, garam), biometrik, panjang: pin.length };
}

export async function cocok(k: SetelanKunci, pin: string) {
  return (await hashPin(pin, k.garam)) === k.hash;
}

export const pinSah = (pin: string) => /^\d{4,6}$/.test(pin);

/** Jenis biometrik yang tersedia di perangkat, atau null. */
export async function biometrikTersedia(): Promise<string | null> {
  if (!native()) return null;
  try {
    const r = await NativeBiometric.isAvailable();
    if (!r.isAvailable) return null;
    // BiometryType: 1 TOUCH_ID, 2 FACE_ID, 3 FINGERPRINT, 4 FACE_AUTHENTICATION, 5 IRIS_AUTHENTICATION, 6 MULTIPLE
    return r.biometryType === 2 ? 'Face ID' : r.biometryType === 4 ? 'pengenal wajah' : 'sidik jari';
  } catch {
    return null;
  }
}

export async function verifikasiBiometrik(): Promise<boolean> {
  try {
    await NativeBiometric.verifyIdentity({
      reason: 'Buka Kalender Haidl',
      title: 'Buka Kalender Haidl',
      negativeButtonText: 'Pakai PIN',
    });
    return true;
  } catch {
    return false;
  }
}

/** Status kunci untuk App: terkunci saat dibuka dan setelah ditinggal ≥ JEDA_KUNCI. */
export function useKunci() {
  const [setelan, setSetelan] = useState<SetelanKunci | null>(bacaKunci);
  const [terkunci, setTerkunci] = useState(() => !!bacaKunci());

  useEffect(() => {
    if (!setelan) return;
    let pergi = 0;
    const ubah = () => {
      if (document.visibilityState === 'hidden') pergi = Date.now();
      else if (pergi && Date.now() - pergi >= JEDA_KUNCI) setTerkunci(true);
    };
    document.addEventListener('visibilitychange', ubah);
    return () => document.removeEventListener('visibilitychange', ubah);
  }, [setelan]);

  const simpan = useCallback((k: SetelanKunci | null) => {
    tulis(KUNCI_KUNCI, k ? JSON.stringify(k) : null);
    setSetelan(k);
    if (!k) setTerkunci(false);
  }, []);

  return { setelan, terkunci, buka: () => setTerkunci(false), simpan };
}
