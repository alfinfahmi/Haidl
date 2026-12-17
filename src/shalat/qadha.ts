/**
 * Shalat yang wajib diqadha karena haid/nifas datang atau berhenti di tengah waktu shalat
 * (al-Ibanah wal-Ifadah hlm. 44–46: zawal al-mani' dan thuru' al-mani').
 */
import type { Rentang } from '../engine/types';
import { JAMAK_SEBELUM, RAKAAT, waktuFardhuPada, type Fardhu, type Lokasi, type SetelanShalat } from './waktu';

export interface Qadha {
  jenis: 'datang' | 'berhenti';
  /** Saat haid/nifas datang atau berhenti. */
  t: number;
  hukum: 'haid' | 'nifas';
  shalat: Fardhu[];
  alasan: string;
}

/** Perkiraan waktu paling singkat untuk mengerjakan shalat: 1 menit per rakaat. */
const MENIT = 60_000;
const lamaShalat = (f: Fardhu) => RAKAAT[f] * MENIT;

interface Blok {
  hukum: 'haid' | 'nifas';
  mulai: number;
  akhir: number;
  sementara: boolean;
}

export function blokHaidNifas(rentang: Rentang[]): Blok[] {
  const r: Blok[] = [];
  for (const x of rentang) {
    if (x.hukum !== 'haid' && x.hukum !== 'nifas') continue;
    const p = r[r.length - 1];
    if (p && p.akhir === x.mulai) {
      p.akhir = x.akhir;
      p.sementara ||= !!x.sementara;
    } else r.push({ hukum: x.hukum, mulai: x.mulai, akhir: x.akhir, sementara: !!x.sementara });
  }
  return r;
}

export function hitungQadha(rentang: Rentang[], lok: Lokasi, set?: SetelanShalat): Qadha[] {
  const hasil: Qadha[] = [];
  const blok = blokHaidNifas(rentang);
  blok.forEach((b, i) => {
    // Thuru' al-mani': datang setelah masuk waktu dan sempat mengerjakan shalat itu
    const w = waktuFardhuPada(b.mulai, lok, set);
    if (w && b.mulai - w.mulai >= lamaShalat(w.nama)) {
      hasil.push({
        jenis: 'datang',
        t: b.mulai,
        hukum: b.hukum,
        shalat: [w.nama],
        alasan:
          `${cap(b.hukum)} datang setelah masuk waktu dan sempat mengerjakan shalatnya. ` +
          'Bila shalat itu belum dikerjakan, wajib diqadha setelah suci (hlm. 45).',
      });
    }
    // Zawal al-mani': berhenti sebelum habis waktu, walau sekadar takbiratul ihram
    if (b.sementara) return;
    const z = waktuFardhuPada(b.akhir, lok, set);
    const berikut = blok[i + 1];
    if (z && z.akhir > b.akhir) {
      const shalat: Fardhu[] = [];
      const sebelum = JAMAK_SEBELUM[z.nama];
      if (sebelum) shalat.push(sebelum);
      shalat.push(z.nama);
      // syarat: tetap bebas dari penghalang selama cukup untuk bersuci & shalat
      const perlu = shalat.reduce((n, f) => n + lamaShalat(f), 5 * MENIT);
      if (!berikut || berikut.mulai - b.akhir >= perlu) {
        hasil.push({
          jenis: 'berhenti',
          t: b.akhir,
          hukum: b.hukum,
          shalat,
          alasan:
            `${cap(b.hukum)} berhenti sebelum habis waktu ${nama(z.nama)}` +
            (sebelum ? `, maka wajib shalat ${nama(z.nama)} beserta ${nama(sebelum)} karena bisa dijamak` : `, maka wajib shalat ${nama(z.nama)}`) +
            ' (hlm. 44–45).',
        });
      }
    }
  });
  return hasil;
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const NAMA: Record<Fardhu, string> = { subuh: 'Subuh', dhuhur: 'Dhuhur', ashar: 'Ashar', maghrib: 'Maghrib', isya: "Isya'" };
export const nama = (f: Fardhu) => NAMA[f];
