import { HARI, type Rentang } from './engine/types';

const fmtHijri = new Intl.DateTimeFormat('id-u-ca-islamic-umalqura', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const fmtAngka = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
});

export function tanggalHijri(d: Date) {
  return fmtHijri.format(d).replace(/\s?H$/, '') + ' H';
}

export function hijriAngka(d: Date) {
  const p = fmtAngka.formatToParts(d);
  const ambil = (t: string) => Number(p.find((x) => x.type === t)?.value ?? 0);
  return { hari: ambil('day'), bulan: ambil('month'), tahun: parseInt(p.find((x) => x.type === 'year')?.value ?? '0') };
}

/**
 * Hari Ramadan yang puasanya batal karena haid/nifas (perkiraan: haid/nifas
 * beririsan dengan siang hari pukul 04.00–18.00 waktu setempat).
 */
export function hutangPuasa(rentang: Rentang[]) {
  const per: Record<number, string[]> = {};
  const hh = rentang.filter((r) => r.hukum === 'haid' || r.hukum === 'nifas');
  if (!hh.length) return per;
  const awal = new Date(hh[0].mulai);
  awal.setHours(0, 0, 0, 0);
  const akhir = hh[hh.length - 1].akhir;
  for (let t = awal.getTime(); t < akhir; t += HARI) {
    const d = new Date(t);
    const h = hijriAngka(d);
    if (h.bulan !== 9) continue;
    const fajar = new Date(d).setHours(4, 0, 0, 0);
    const maghrib = new Date(d).setHours(18, 0, 0, 0);
    if (hh.some((r) => r.mulai < maghrib && r.akhir > fajar)) {
      (per[h.tahun] ??= []).push(d.toISOString().slice(0, 10));
    }
  }
  return per;
}
