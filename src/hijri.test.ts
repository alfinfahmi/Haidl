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
