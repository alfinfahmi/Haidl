/**
 * Penyimpanan di perangkat.
 *
 * Di web: localStorage. Di aplikasi Android/iPhone: Capacitor Preferences
 * (SharedPreferences / UserDefaults) sebagai simpanan utama, karena localStorage di
 * WebView iOS bisa dihapus sistem saat penyimpanan penuh. localStorage tetap dipakai
 * sebagai salinan agar data bisa dibaca seketika saat aplikasi dibuka.
 */
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

export const KUNCI_DATA = 'haidl:v1';
export const KUNCI_KUNCI = 'haidl:kunci';
const SEMUA = [KUNCI_DATA, KUNCI_KUNCI];

export const native = () => Capacitor.isNativePlatform();

/**
 * Dipanggil sekali sebelum aplikasi tampil. Simpanan native menang; bila kosong,
 * data lama dari localStorage dipindahkan ke sana.
 */
export async function siapkanPenyimpanan() {
  if (!native()) return;
  for (const k of SEMUA) {
    try {
      const { value } = await Preferences.get({ key: k });
      const lokal = localStorage.getItem(k);
      if (value !== null) {
        if (value !== lokal) localStorage.setItem(k, value);
      } else if (lokal !== null) {
        await Preferences.set({ key: k, value: lokal });
      }
    } catch {
      /* tetap jalan dengan localStorage */
    }
  }
}

export function baca(k: string): string | null {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}

export function tulis(k: string, nilai: string | null) {
  try {
    if (nilai === null) localStorage.removeItem(k);
    else localStorage.setItem(k, nilai);
  } catch {
    /* abaikan */
  }
  if (native()) {
    (nilai === null ? Preferences.remove({ key: k }) : Preferences.set({ key: k, value: nilai })).catch(() => {});
  }
}
