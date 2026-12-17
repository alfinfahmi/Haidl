/**
 * Hisab waktu shalat, di-port dari AFLAK (lib/services/hisab_service.dart):
 * posisi matahari Meeus/NOAA presisi rendah, data matahari pukul 12.00 waktu daerah,
 * Ashar bayang-bayang jumhur, Maghrib -0,833° dikurangi kerendahan ufuk,
 * sudut Subuh -19,8° & Isya -17,8°, ihtiyath +2 menit (Terbit -2 menit),
 * Imsak 10 menit sebelum Subuh, Dhuha tinggi matahari 4,5°.
 */

export interface Lokasi {
  nama: string;
  lat: number;
  lng: number;
  elevasi: number;
  /** Selisih zona waktu daerah terhadap UTC (WIB 7, WITA 8, WIT 9). */
  zona: number;
}

export interface SetelanShalat {
  sudutSubuh: number;
  sudutIsya: number;
  ihtiyath: number;
}

export const SETELAN_SHALAT_AWAL: SetelanShalat = { sudutSubuh: -19.8, sudutIsya: -17.8, ihtiyath: 2 };
export const OPSI_SUDUT_SUBUH = [-19.0, -19.8, -20.0, -20.5];
export const OPSI_SUDUT_ISYA = [-17.0, -17.8, -18.0, -18.5];
export const OPSI_IHTIYATH = [2, 3, 4, 5];

export type NamaWaktu = 'imsak' | 'subuh' | 'terbit' | 'dhuha' | 'dhuhur' | 'ashar' | 'maghrib' | 'isya';

export const LABEL_WAKTU: Record<NamaWaktu, string> = {
  imsak: 'Imsak',
  subuh: 'Subuh',
  terbit: 'Terbit',
  dhuha: 'Dhuha',
  dhuhur: 'Dhuhur',
  ashar: 'Ashar',
  maghrib: 'Maghrib',
  isya: "Isya'",
};

/** Waktu-waktu satu hari, dalam epoch milidetik. */
export type JadwalHari = Record<NamaWaktu, number>;

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const IMSAK_MENIT = 10;
const TINGGI_DHUHA = 4.5;

function julianDay(y: number, m: number, d: number, jam: number) {
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + jam / 24 + B - 1524.5;
}

/** Deklinasi (derajat) dan perata waktu (menit). */
export function posisiMatahari(jd: number) {
  const T = (jd - 2451545.0) / 36525.0;
  const L0 = (280.46646 + 36000.76983 * T + 0.0003032 * T * T) % 360;
  const M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) % 360;
  const Mr = rad(M);
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mr) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * Mr) +
    0.000289 * Math.sin(3 * Mr);
  const omega = 125.04 - 1934.136 * T;
  const appLong = L0 + C - 0.00569 - 0.00478 * Math.sin(rad(omega));
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
  const eps = eps0 + 0.00256 * Math.cos(rad(omega));
  const dekl = deg(Math.asin(Math.sin(rad(eps)) * Math.sin(rad(appLong))));
  const e = 0.016708634 - 0.000042037 * T - 0.0000001267 * T * T;
  const y = Math.tan(rad(eps / 2)) ** 2;
  const L0r = rad(L0);
  const eot =
    y * Math.sin(2 * L0r) -
    2 * e * Math.sin(Mr) +
    4 * e * y * Math.sin(Mr) * Math.cos(2 * L0r) -
    0.5 * y * y * Math.sin(4 * L0r) -
    1.25 * e * e * Math.sin(2 * Mr);
  return { dekl, eot: deg(eot) * 4 };
}

function sudutJam(lat: number, dekl: number, tinggi: number) {
  let c = (Math.sin(rad(tinggi)) - Math.sin(rad(lat)) * Math.sin(rad(dekl))) / (Math.cos(rad(lat)) * Math.cos(rad(dekl)));
  c = Math.max(-1, Math.min(1, c));
  return deg(Math.acos(c));
}

/** Tanggal (tahun, bulan 1–12, hari) menurut waktu daerah lokasi pada saat t. */
export function tanggalDaerah(t: number, zona: number) {
  const d = new Date(t + zona * 3_600_000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
}

/** Jadwal shalat untuk tanggal daerah (y, m, d). */
export function jadwalTanggal(y: number, m: number, d: number, lok: Lokasi, set: SetelanShalat = SETELAN_SHALAT_AWAL): JadwalHari {
  // data matahari pukul 12.00 waktu daerah
  const { dekl, eot } = posisiMatahari(julianDay(y, m, d, 12 - lok.zona));
  const offsetJam = eot / 60 + lok.lng / 15 - lok.zona; // Istiwa' − waktu daerah
  const dip = lok.elevasi > 0 ? 0.0347 * Math.sqrt(lok.elevasi) : 0;

  const bayang = Math.abs(Math.tan(rad(lok.lat) - rad(dekl)));
  const tinggiAshar = deg(Math.atan(1 / (bayang + 1)));
  const hMaghrib = sudutJam(lok.lat, dekl, -0.833 - dip);
  const subuh = 12 - sudutJam(lok.lat, dekl, set.sudutSubuh) / 15;
  const istiwa: JadwalHari = {
    imsak: subuh - IMSAK_MENIT / 60,
    subuh,
    terbit: 12 - hMaghrib / 15,
    dhuha: 12 - sudutJam(lok.lat, dekl, TINGGI_DHUHA) / 15,
    dhuhur: 12,
    ashar: 12 + sudutJam(lok.lat, dekl, tinggiAshar) / 15,
    maghrib: 12 + hMaghrib / 15,
    isya: 12 + sudutJam(lok.lat, dekl, set.sudutIsya) / 15,
  };
  const tengahMalamUtc = Date.UTC(y, m - 1, d) - lok.zona * 3_600_000;
  const hasil = {} as JadwalHari;
  for (const k of Object.keys(istiwa) as NamaWaktu[]) {
    const ihtiyath = k === 'terbit' ? -set.ihtiyath : set.ihtiyath;
    const jamDaerah = istiwa[k] - offsetJam + ihtiyath / 60;
    // dibulatkan ke menit seperti jadwal cetak
    hasil[k] = tengahMalamUtc + Math.round(jamDaerah * 60) * 60_000;
  }
  return hasil;
}

/** Jadwal shalat untuk hari (waktu daerah) yang memuat saat t. */
export function jadwalPada(t: number, lok: Lokasi, set?: SetelanShalat): JadwalHari {
  const { y, m, d } = tanggalDaerah(t, lok.zona);
  return jadwalTanggal(y, m, d, lok, set);
}

export type Fardhu = 'subuh' | 'dhuhur' | 'ashar' | 'maghrib' | 'isya';
export const FARDHU: Fardhu[] = ['subuh', 'dhuhur', 'ashar', 'maghrib', 'isya'];
export const RAKAAT: Record<Fardhu, number> = { subuh: 2, dhuhur: 4, ashar: 4, maghrib: 3, isya: 4 };

export interface WaktuFardhu {
  nama: Fardhu;
  mulai: number;
  akhir: number;
}

/**
 * Waktu shalat fardhu yang sedang berjalan pada saat t
 * (Subuh s.d. Terbit, Dhuhur s.d. Ashar, Ashar s.d. Maghrib, Maghrib s.d. Isya, Isya s.d. Subuh berikutnya).
 * Antara Terbit dan Dhuhur tidak ada waktu fardhu: mengembalikan null.
 */
export function waktuFardhuPada(t: number, lok: Lokasi, set?: SetelanShalat): WaktuFardhu | null {
  const j = jadwalPada(t, lok, set);
  const kemarin = jadwalPada(t - 86_400_000, lok, set);
  const besok = jadwalPada(t + 86_400_000, lok, set);
  const daftar: WaktuFardhu[] = [
    { nama: 'isya', mulai: kemarin.isya, akhir: j.subuh },
    { nama: 'subuh', mulai: j.subuh, akhir: j.terbit },
    { nama: 'dhuhur', mulai: j.dhuhur, akhir: j.ashar },
    { nama: 'ashar', mulai: j.ashar, akhir: j.maghrib },
    { nama: 'maghrib', mulai: j.maghrib, akhir: j.isya },
    { nama: 'isya', mulai: j.isya, akhir: besok.subuh },
  ];
  return daftar.find((w) => t >= w.mulai && t < w.akhir) ?? null;
}

/** Waktu fardhu sebelumnya yang bisa dijamak dengan `nama` (Dhuhur–Ashar, Maghrib–Isya). */
export const JAMAK_SEBELUM: Partial<Record<Fardhu, Fardhu>> = { ashar: 'dhuhur', isya: 'maghrib' };

/** Jam "hh.mm" menurut waktu daerah lokasi. */
export function jamDaerah(t: number, zona: number) {
  const d = new Date(t + zona * 3_600_000);
  return `${String(d.getUTCHours()).padStart(2, '0')}.${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

export const NAMA_ZONA: Record<number, string> = { 7: 'WIB', 8: 'WITA', 9: 'WIT' };
export const namaZona = (z: number) => NAMA_ZONA[z] ?? `UTC${z >= 0 ? '+' : ''}${z}`;
