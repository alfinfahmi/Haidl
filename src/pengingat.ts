/**
 * Pengingat (notifikasi lokal) di aplikasi Android & iPhone.
 * Rencana dihitung ulang setiap data berubah atau aplikasi dibuka, lalu dijadwalkan
 * ulang. Tidak ada yang dikirim ke server.
 */
import { LocalNotifications } from '@capacitor/local-notifications';
import { useEffect } from 'react';
import { perkiraanBerikut } from './engine/hitung';
import { HARI, type Catatan, type Hasil } from './engine/types';
import { jadwalPada, LABEL_WAKTU, type Lokasi, type SetelanShalat } from './shalat/waktu';
import { native } from './simpan';

export interface Pengingat {
  id: number;
  at: number;
  judul: string;
  isi: string;
}

const FARDHU = ['subuh', 'dhuhur', 'ashar', 'maghrib', 'isya'] as const;
/** Rentang id milik aplikasi ini, supaya hanya pengingat sendiri yang dibatalkan. */
const ID_AWAL = 7000;
const MAKS = 40;

/** Susun daftar pengingat ke depan (fungsi murni, mudah diuji). */
export function rencanaPengingat(o: {
  catatan: Catatan[];
  hasil: Hasil;
  sekarang: number;
  cekDarah?: number;
  lokasi?: Lokasi;
  shalat?: SetelanShalat;
}): Pengingat[] {
  const { catatan, hasil, sekarang, lokasi, shalat } = o;
  const r: Omit<Pengingat, 'id'>[] = [];
  const terakhir = [...catatan].filter((c) => c.t <= sekarang).pop();

  // 1. Darah masih tercatat keluar: periksa di setiap waktu shalat (atau tiap 24 jam tanpa lokasi).
  if (terakhir?.jenis === 'darah') {
    if (lokasi) {
      for (let i = 0; i < 3; i++) {
        const j = jadwalPada(sekarang + i * HARI, lokasi, shalat);
        for (const w of FARDHU) {
          if (j[w] > sekarang) {
            r.push({
              at: j[w],
              judul: `Masuk waktu ${LABEL_WAKTU[w]}`,
              isi: `Periksa apakah darah sudah berhenti. Bila sudah bersih, mandi lalu shalat ${LABEL_WAKTU[w]} sebelum waktunya habis, dan catat di aplikasi.`,
            });
          }
        }
      }
    } else {
      const dasar = Math.max(terakhir.t, o.cekDarah ?? 0);
      for (let i = 1; i <= 3; i++) {
        const at = dasar + i * HARI;
        if (at > sekarang) {
          r.push({ at, judul: 'Apakah darah masih keluar?', isi: 'Bila sudah berhenti, catat waktunya agar hukumnya tidak keliru.' });
        }
      }
    }
  }

  // 2. Perkiraan haid berikutnya: sehari sebelumnya pukul 07.00.
  const berikut = perkiraanBerikut(hasil);
  if (berikut) {
    const d = new Date(berikut - HARI);
    d.setHours(7, 0, 0, 0);
    if (d.getTime() > sekarang) {
      r.push({
        at: d.getTime(),
        judul: 'Perkiraan haid besok',
        isi: 'Menurut kebiasaan Anda, haid diperkirakan datang besok. Catat saat darah keluar.',
      });
    }
  }

  return r
    .sort((a, b) => a.at - b.at)
    .slice(0, MAKS)
    .map((p, i) => ({ ...p, id: ID_AWAL + i }));
}

export async function izinNotifikasi(minta: boolean): Promise<boolean> {
  if (!native()) return false;
  try {
    const s = minta ? await LocalNotifications.requestPermissions() : await LocalNotifications.checkPermissions();
    return s.display === 'granted';
  } catch {
    return false;
  }
}

async function jadwalkan(daftar: Pengingat[]) {
  const ada = await LocalNotifications.getPending();
  const milikKita = ada.notifications.filter((n) => n.id >= ID_AWAL && n.id < ID_AWAL + MAKS);
  if (milikKita.length) await LocalNotifications.cancel({ notifications: milikKita.map((n) => ({ id: n.id })) });
  if (!daftar.length) return;
  await LocalNotifications.schedule({
    notifications: daftar.map((p) => ({
      id: p.id,
      title: p.judul,
      body: p.isi,
      schedule: { at: new Date(p.at), allowWhileIdle: true },
    })),
  });
}

/** Jadwalkan ulang pengingat setiap rencananya berubah. */
export function useSinkronPengingat(aktif: boolean, daftar: Pengingat[]) {
  const kunci = aktif ? JSON.stringify(daftar.map((p) => [p.at, p.judul])) : '';
  useEffect(() => {
    if (!native()) return;
    const id = setTimeout(() => {
      izinNotifikasi(false)
        .then((boleh) => (boleh ? jadwalkan(aktif ? daftar : []) : undefined))
        .catch(() => {});
    }, 800);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kunci]);
}
