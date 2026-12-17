/**
 * Kalender hijriah.
 *
 * - `mabims`: awal bulan dihisab dengan efemeris (astronomy-engine) memakai kriteria
 *   MABIMS baru yang dipakai Kemenag RI dan LF PBNU sejak 1443 H: saat matahari terbenam
 *   sesudah ijtimak, tinggi hilal ≥ 3° dan elongasi ≥ 6,4°. Lokasi acuan Banda Aceh
 *   (ujung barat Indonesia, tempat hilal paling tinggi). Bila belum memenuhi, bulan
 *   berjalan digenapkan 30 hari (istikmal).
 * - `ummulqura`: kalender Ummul Qura (Arab Saudi) bawaan perangkat.
 *
 * Keduanya bisa dikoreksi ±1–2 hari per bulan mengikuti hasil sidang isbat/ikhbar.
 */
import { AngleFromSun, Body, Equator, Horizon, Observer, SearchMoonPhase, SearchRiseSet } from 'astronomy-engine';
import { HARI, type Rentang } from './engine/types';

export type SistemHijri = 'mabims' | 'ummulqura';

export interface SetelanHijri {
  sistem: SistemHijri;
  /** Geser awal bulan, kunci "tahun-bulan" (mis. "1447-9"), nilai hari (+ = mundur sehari). */
  koreksi: Record<string, number>;
}

export const SETELAN_HIJRI_AWAL: SetelanHijri = { sistem: 'mabims', koreksi: {} };

export const NAMA_BULAN = [
  'Muharram', 'Safar', 'Rabiul Awal', 'Rabiul Akhir', 'Jumadil Awal', 'Jumadil Akhir',
  'Rajab', 'Syakban', 'Ramadan', 'Syawal', 'Zulkaidah', 'Zulhijah',
];

export const MABIMS = { tinggi: 3, elongasi: 6.4 };
const BANDA_ACEH = new Observer(5.55, 95.32, 0);
const WIB = 7 * 3_600_000;

export interface Bulan {
  tahun: number;
  bulan: number;
  /** Tengah malam lokal (perangkat) tanggal 1. */
  mulai: number;
}

export interface TanggalHijri {
  hari: number;
  bulan: number;
  tahun: number;
}

const fmtUQ = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Tanggal Ummul Qura untuk tanggal sipil (y, m, d). */
function uq(y: number, m: number, d: number): TanggalHijri {
  const p = fmtUQ.formatToParts(new Date(Date.UTC(y, m - 1, d, 12)));
  const ambil = (t: string) => parseInt(p.find((x) => x.type === t)?.value ?? '0');
  return { hari: ambil('day'), bulan: ambil('month'), tahun: ambil('year') };
}

/** Tengah malam lokal. */
export function awalHari(t: number) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Tambah n hari kalender (aman terhadap jam musim panas). */
function tambahHari(t: number, n: number) {
  const d = new Date(t);
  d.setDate(d.getDate() + n);
  return d.getTime();
}

const lokal = (y: number, m: number, d: number) => new Date(y, m - 1, d).getTime();
const selisihHari = (a: number, b: number) => Math.round((b - a) / HARI);

/** Hasil hisab satu ijtimak, untuk ditampilkan dan diuji. */
export interface DataHilal {
  ijtimak: Date;
  ghurub: Date;
  tinggi: number;
  elongasi: number;
  memenuhi: boolean;
  /** Tanggal 1 (yyyy-mm-dd, kalender sipil Indonesia). */
  tanggal1: string;
}

const cacheHilal = new Map<number, DataHilal>();

/** Hisab hilal sesudah ijtimak dengan kriteria MABIMS. */
export function hisabHilal(ijtimak: Date): DataHilal {
  const k = Math.round(ijtimak.getTime() / 60_000);
  const ada = cacheHilal.get(k);
  if (ada) return ada;
  const ghurub = SearchRiseSet(Body.Sun, BANDA_ACEH, -1, ijtimak, 2)!.date;
  const eq = Equator(Body.Moon, ghurub, BANDA_ACEH, true, true);
  const tinggi = Horizon(ghurub, BANDA_ACEH, eq.ra, eq.dec).altitude;
  const elongasi = AngleFromSun(Body.Moon, ghurub);
  const memenuhi = tinggi >= MABIMS.tinggi && elongasi >= MABIMS.elongasi;
  const w = new Date(ghurub.getTime() + WIB);
  const satu = new Date(Date.UTC(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate() + (memenuhi ? 1 : 2)));
  const hasil: DataHilal = {
    ijtimak,
    ghurub,
    tinggi,
    elongasi,
    memenuhi,
    tanggal1: satu.toISOString().slice(0, 10),
  };
  cacheHilal.set(k, hasil);
  return hasil;
}

/** Awal-awal bulan (sebelum koreksi) di sekitar tanggal t. */
function bulanSekitar(sistem: SistemHijri, t: number): Bulan[] {
  if (sistem === 'mabims') {
    const r: Bulan[] = [];
    let cari = new Date(t - 75 * HARI);
    for (let i = 0; i < 5; i++) {
      const ij = SearchMoonPhase(0, cari, 40);
      if (!ij) break;
      const h = hisabHilal(ij.date);
      const [y, m, d] = h.tanggal1.split('-').map(Number);
      // nama bulan & tahun diambil dari Ummul Qura di pertengahan bulan
      const tengah = new Date(Date.UTC(y, m - 1, d + 14));
      const label = uq(tengah.getUTCFullYear(), tengah.getUTCMonth() + 1, tengah.getUTCDate());
      r.push({ tahun: label.tahun, bulan: label.bulan, mulai: lokal(y, m, d) });
      cari = new Date(ij.date.getTime() + 20 * HARI);
    }
    return r;
  }
  // Ummul Qura: cari tanggal 1 dari beberapa bulan di sekitar t
  const r: Bulan[] = [];
  let x = tambahHari(awalHari(t), -40);
  for (let i = 0; i < 4; i++) {
    const d = new Date(x);
    const h = uq(d.getFullYear(), d.getMonth() + 1, d.getDate());
    const mulai = tambahHari(x, -(h.hari - 1));
    r.push({ tahun: h.tahun, bulan: h.bulan, mulai });
    x = tambahHari(mulai, 32);
  }
  return r;
}

export const kunciBulan = (tahun: number, bulan: number) => `${tahun}-${bulan}`;

/** Kalender hijriah dengan setelan tertentu. Buat sekali per setelan (ada cache). */
export class KalenderHijri {
  private cache = new Map<number, TanggalHijri>();
  constructor(public setelan: SetelanHijri = SETELAN_HIJRI_AWAL) {}

  /** Daftar bulan di sekitar t, sudah dikoreksi. */
  bulanDi(t: number): Bulan[] {
    return bulanSekitar(this.setelan.sistem, t).map((b) => ({
      ...b,
      mulai: tambahHari(b.mulai, this.setelan.koreksi[kunciBulan(b.tahun, b.bulan)] ?? 0),
    }));
  }

  /** Bulan yang memuat tanggal t beserta tanggal 1 bulan berikutnya. */
  bulanPada(t: number): Bulan & { akhir: number } {
    const hari = awalHari(t);
    const bs = this.bulanDi(hari);
    let i = bs.length - 1;
    while (i > 0 && bs[i].mulai > hari) i--;
    return { ...bs[i], akhir: bs[i + 1]?.mulai ?? tambahHari(bs[i].mulai, 30) };
  }

  /** Tanggal hijriah untuk hari sipil yang memuat t (pergantian hari mengikuti tengah malam). */
  tanggal(t: number | Date): TanggalHijri {
    const hari = awalHari(typeof t === 'number' ? t : t.getTime());
    const ada = this.cache.get(hari);
    if (ada) return ada;
    const b = this.bulanPada(hari);
    const h = { hari: selisihHari(b.mulai, hari) + 1, bulan: b.bulan, tahun: b.tahun };
    this.cache.set(hari, h);
    return h;
  }

  teks(t: number | Date) {
    const h = this.tanggal(t);
    return `${h.hari} ${NAMA_BULAN[h.bulan - 1]} ${h.tahun} H`;
  }

  /**
   * Hari Ramadan yang puasanya batal karena haid/nifas: haid/nifas beririsan dengan
   * siang hari. `siang(t)` memberi [Subuh, Maghrib] untuk hari t (dari jadwal shalat);
   * tanpa lokasi dipakai perkiraan pukul 04.00–18.00.
   */
  hutangPuasa(rentang: Rentang[], siang?: (t: number) => [number, number]) {
    const per: Record<number, string[]> = {};
    const hh = rentang.filter((r) => r.hukum === 'haid' || r.hukum === 'nifas');
    if (!hh.length) return per;
    const akhir = hh[hh.length - 1].akhir;
    for (let t = awalHari(hh[0].mulai); t < akhir; t = tambahHari(t, 1)) {
      const h = this.tanggal(t);
      if (h.bulan !== 9) continue;
      const [fajar, maghrib] = siang ? siang(t) : [new Date(t).setHours(4, 0, 0, 0), new Date(t).setHours(18, 0, 0, 0)];
      if (hh.some((r) => r.mulai < maghrib && r.akhir > fajar)) {
        const d = new Date(t);
        (per[h.tahun] ??= []).push(`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`);
      }
    }
    return per;
  }
}
