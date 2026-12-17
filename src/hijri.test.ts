import { describe, expect, it } from 'vitest';
import { KalenderHijri } from './hijri';

const k = new KalenderHijri({ sistem: 'mabims', koreksi: {} });
const tgl = (y: number, m: number, d: number) => new Date(y, m - 1, d).getTime();

describe('hisab MABIMS sesuai penetapan Kemenag', () => {
  it.each([
    [2024, 3, 12, 1445, 9],   // 1 Ramadan 1445
    [2024, 4, 10, 1445, 10],  // 1 Syawal 1445
    [2025, 3, 1, 1446, 9],    // 1 Ramadan 1446
    [2025, 3, 31, 1446, 10],  // 1 Syawal 1446
    [2025, 5, 29, 1446, 12],  // 1 Zulhijah 1446 (Idul Adha 6 Juni)
    [2026, 2, 19, 1447, 9],   // 1 Ramadan 1447
  ])('%i-%i-%i = 1/%i/%i', (y, m, d, th, bl) => {
    expect(k.tanggal(tgl(y, m, d))).toEqual({ hari: 1, bulan: bl, tahun: th });
  });
  it('koreksi menggeser awal bulan', () => {
    const k2 = new KalenderHijri({ sistem: 'mabims', koreksi: { '1447-9': 1 } });
    expect(k2.tanggal(tgl(2026, 2, 19)).bulan).toBe(8);
    expect(k2.tanggal(tgl(2026, 2, 20))).toEqual({ hari: 1, bulan: 9, tahun: 1447 });
  });
  it('Ummul Qura', () => {
    const u = new KalenderHijri({ sistem: 'ummulqura', koreksi: {} });
    expect(u.tanggal(tgl(2026, 2, 18))).toEqual({ hari: 1, bulan: 9, tahun: 1447 });
  });
});

describe('hutang puasa Ramadan', () => {
  const r = (a: number, b: number, hukum: 'haid' | 'nifas' | 'istihadhah' = 'haid') =>
    ({ mulai: a, akhir: b, hukum, darah: true, alasan: '' });
  const jam = (y: number, m: number, d: number, h: number) => new Date(y, m - 1, d, h).getTime();

  it('menghitung hari Ramadan yang siangnya terkena haid', () => {
    // 1 Ramadan 1447 = 19 Feb 2026 (MABIMS)
    const h = k.hutangPuasa([r(jam(2026, 2, 25, 8), jam(2026, 3, 3, 3))]);
    expect(h[1447]).toHaveLength(6); // 25–28 Feb, 1–2 Mar; 3 Mar berakhir sebelum fajar
  });
  it('istihadhah dan darah di luar Ramadan tidak dihitung', () => {
    expect(k.hutangPuasa([r(jam(2026, 2, 25, 8), jam(2026, 2, 27, 8), 'istihadhah')])).toEqual({});
    expect(k.hutangPuasa([r(jam(2026, 1, 5, 8), jam(2026, 1, 10, 8))])).toEqual({});
  });
  it('haid yang mulai sesudah maghrib tidak membatalkan puasa hari itu', () => {
    const h = k.hutangPuasa([r(jam(2026, 2, 25, 19), jam(2026, 2, 26, 3))]);
    expect(h).toEqual({});
  });
  it('memakai jadwal Subuh–Maghrib bila diberikan', () => {
    // siang dibuat sempit 12.00–13.00: haid 06.00–11.00 tidak mengenai siang
    const siang = (t: number) => [new Date(t).setHours(12, 0, 0, 0), new Date(t).setHours(13, 0, 0, 0)] as [number, number];
    expect(k.hutangPuasa([r(jam(2026, 2, 25, 6), jam(2026, 2, 25, 11))], siang)).toEqual({});
  });
});
