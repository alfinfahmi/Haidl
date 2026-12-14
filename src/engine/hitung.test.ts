/**
 * Uji mesin dengan contoh-contoh dari kitab al-Ibanah wal-Ifadah.
 * Satuan dalam uji: hari (boleh pecahan), dihitung dari T0.
 */
import { describe, expect, it } from 'vitest';
import { hitung } from './hitung';
import { Catatan, HARI, Hukum, Profil, Warna } from './types';

const T0 = Date.UTC(2026, 0, 1);
const SEKARANG = T0 + 400 * HARI;

type Langkah = [hari: number, warna: Warna | 'stop' | 'lahir'];

function catatan(langkah: Langkah[]): Catatan[] {
  return langkah.map(([h, w], i) => ({
    id: String(i),
    t: T0 + h * HARI,
    jenis: w === 'stop' ? 'berhenti' : w === 'lahir' ? 'melahirkan' : 'darah',
    warna: w === 'stop' || w === 'lahir' ? undefined : w,
  }));
}

/** Ringkas hasil: [mulai, akhir, hukum] dalam hari, hanya bagian yang berdarah, digabung jika sama. */
function ringkas(langkah: Langkah[], profil: Profil = {}, sekarang = SEKARANG) {
  const h = hitung(catatan(langkah), profil, sekarang);
  const r: [number, number, Hukum][] = [];
  for (const x of h.rentang) {
    const a = +((x.mulai - T0) / HARI).toFixed(3);
    const b = +((x.akhir - T0) / HARI).toFixed(3);
    const p = r[r.length - 1];
    if (p && p[2] === x.hukum && p[1] === a) p[1] = b;
    else if (x.darah || x.hukum !== 'suci') r.push([a, b, x.hukum]);
  }
  return { r, h };
}

describe('Haid biasa dan qaul as-sahb (hlm. 26–29)', () => {
  it('contoh 1: 3 hari darah, berhenti, darah lagi hari ke-10 → seluruh 10 hari haid', () => {
    const { r } = ringkas([[0, 'merah'], [3, 'stop'], [9, 'merah'], [10, 'stop']]);
    expect(r).toEqual([[0, 10, 'haid']]);
  });

  it('contoh 2: 6 jam lalu 10 jam di hari ke-5 → semuanya darah fasad', () => {
    const { r } = ringkas([[0, 'merah'], [0.25, 'stop'], [4, 'merah'], [4 + 10 / 24, 'stop']]);
    expect(r.map((x) => x[2])).toEqual(['istihadhah', 'istihadhah']);
  });

  it('contoh 3: 7 hari darah, lalu hari ke-16 dan 17 → yang akhir bukan haid', () => {
    const { r } = ringkas([[0, 'merah'], [7, 'stop'], [15, 'merah'], [17, 'stop']]);
    expect(r).toEqual([
      [0, 7, 'haid'],
      [15, 17, 'istihadhah'],
    ]);
  });

  it('contoh 4: 10 hari darah, bersih 8 hari, darah 12 hari → 7 hari pertama menyempurnakan suci, 5 hari haid baru', () => {
    const { r } = ringkas([[0, 'merah'], [10, 'stop'], [18, 'merah'], [30, 'stop']]);
    expect(r).toEqual([
      [0, 10, 'haid'],
      [18, 25, 'istihadhah'],
      [25, 30, 'haid'],
    ]);
  });

  it('hlm. 62 contoh 2: 3 hari, bersih 14 hari, 4 hari darah → 1 hari fasad, 3 hari haid baru', () => {
    const { r } = ringkas([[0, 'merah'], [3, 'stop'], [17, 'merah'], [21, 'stop']]);
    expect(r).toEqual([
      [0, 3, 'haid'],
      [17, 18, 'istihadhah'],
      [18, 21, 'haid'],
    ]);
  });

  it('kebiasaan tercatat dari satu kali haid (hlm. 77)', () => {
    const { h } = ringkas([[0, 'merah'], [6, 'stop'], [30, 'merah'], [37, 'stop']]);
    expect(h.adah).toEqual({ haid: 7 * HARI, suci: 24 * HARI });
  });
});

describe('Mustahadhah dalam haid (hlm. 61–87)', () => {
  it("mubtada'ah ghairu mumayyizah: haid sehari semalam, suci 29 hari", () => {
    const { r } = ringkas([[0, 'merah'], [40, 'stop']]);
    expect(r).toEqual([
      [0, 1, 'haid'],
      [1, 30, 'istihadhah'],
      [30, 31, 'haid'],
      [31, 40, 'istihadhah'],
    ]);
  });

  it("mubtada'ah mumayyizah: 5 hitam lalu merah terus-menerus → haid 5 hari hitam", () => {
    const { r } = ringkas([[0, 'hitam'], [5, 'merah'], [40, 'stop']]);
    expect(r).toEqual([
      [0, 5, 'haid'],
      [5, 40, 'istihadhah'],
    ]);
  });

  it('hlm. 71 no. 1: 8 hitam, 8 merah, 8 hitam → haid hitam pertama saja (sepakat)', () => {
    const { r } = ringkas([[0, 'hitam'], [8, 'merah'], [16, 'hitam'], [24, 'stop']]);
    expect(r).toEqual([
      [0, 8, 'haid'],
      [8, 24, 'istihadhah'],
    ]);
  });

  it('hlm. 71 no. 2: 7 hitam, 7 merah, 7 hitam → haid hitam pertama (pendapat Ibnu Hajar)', () => {
    const { r } = ringkas([[0, 'hitam'], [7, 'merah'], [14, 'hitam'], [21, 'stop']]);
    expect(r[0]).toEqual([0, 7, 'haid']);
  });

  it('hlm. 72 no. 3: hitam-merah berselang 10 hari, lalu hitam, lalu merah terus → hitam pertama s.d. terakhir haid', () => {
    const l: Langkah[] = [];
    for (let d = 0; d < 10; d++) l.push([d, d % 2 === 0 ? 'hitam' : 'merah']);
    l.push([10, 'hitam'], [11, 'merah'], [40, 'stop']);
    const { r } = ringkas(l);
    expect(r).toEqual([
      [0, 11, 'haid'],
      [11, 40, 'istihadhah'],
    ]);
  });

  it('syarat 4 (hlm. 65): hitam & merah berselang terus → bukan mumayyizah', () => {
    const l: Langkah[] = [];
    for (let d = 0; d < 30; d++) l.push([d, d % 2 === 0 ? 'hitam' : 'merah']);
    l.push([30, 'stop']);
    const { r } = ringkas(l);
    expect(r[0]).toEqual([0, 1, 'haid']); // kembali ke mubtada'ah ghairu mumayyizah
  });

  it('syarat 2: hitam 16 hari lalu merah → bukan mumayyizah', () => {
    const { r } = ringkas([[0, 'hitam'], [16, 'merah'], [40, 'stop']]);
    expect(r[0]).toEqual([0, 1, 'haid']);
  });

  it('hlm. 70: 10 hitam, 6 merah, lalu kuning → haid hitam saja (gabungan melebihi 15)', () => {
    const { r } = ringkas([[0, 'hitam'], [10, 'merah'], [16, 'kuning'], [40, 'stop']]);
    expect(r[0]).toEqual([0, 10, 'haid']);
  });

  it('hlm. 70: 5 hitam, 5 asyqar, lalu kuning → haid 10 hari (yang lebih kuat ikut)', () => {
    const { r } = ringkas([[0, 'hitam'], [5, 'asyqar'], [10, 'kuning'], [40, 'stop']]);
    expect(r[0]).toEqual([0, 10, 'haid']);
  });

  it("hlm. 75: mu'tadah 6 hari, lalu 8 hitam + 10 merah lalu berhenti → haid 8 hari hitam (tamyiz didahulukan)", () => {
    const { r } = ringkas([
      [0, 'merah'], [6, 'stop'],
      [30, 'hitam'], [38, 'merah'], [48, 'stop'],
    ]);
    expect(r).toEqual([
      [0, 6, 'haid'],
      [30, 38, 'haid'],
      [38, 48, 'istihadhah'],
    ]);
  });

  it("mu'tadah ghairu mumayyizah: kembali ke kebiasaan (haid 6, suci 24)", () => {
    const { r } = ringkas([
      [0, 'merah'], [6, 'stop'],
      [30, 'merah'], [70, 'stop'],
    ]);
    expect(r).toEqual([
      [0, 6, 'haid'],
      [30, 36, 'haid'],
      [36, 60, 'istihadhah'],
      [60, 66, 'haid'],
      [66, 70, 'istihadhah'],
    ]);
  });

  it("hlm. 73: mubtada'ah 15 merah lalu hitam 5 lalu merah → haid hitamnya", () => {
    const { r } = ringkas([[0, 'merah'], [15, 'hitam'], [20, 'merah'], [50, 'stop']]);
    expect(r).toEqual([
      [0, 15, 'istihadhah'],
      [15, 20, 'haid'],
      [20, 50, 'istihadhah'],
    ]);
  });

  it('mutahayyirah: lupa kebiasaan → ihtiyath', () => {
    const { r } = ringkas([[0, 'merah'], [40, 'stop']], { mutahayyirah: true });
    expect(r).toEqual([[0, 40, 'mutahayyirah']]);
  });
});

describe('Nifas (hlm. 36–42, 88–98)', () => {
  it('nifas biasa 40 hari', () => {
    const { r, h } = ringkas([[0, 'lahir'], [0, 'merah'], [40, 'stop']]);
    expect(r).toEqual([[0, 40, 'nifas']]);
    expect(h.adahNifas).toBe(40 * HARI);
  });

  it('darah datang lebih dari 15 hari setelah melahirkan → bukan nifas tetapi haid', () => {
    const { r } = ringkas([[0, 'lahir'], [16, 'merah'], [22, 'stop']]);
    expect(r).toEqual([[16, 22, 'haid']]);
  });

  it('hlm. 40 contoh 1: 20 hari darah, bersih 10, darah 1 hari → semuanya nifas (31 hari)', () => {
    const { r } = ringkas([[0, 'lahir'], [0, 'merah'], [20, 'stop'], [30, 'merah'], [31, 'stop']]);
    expect(r).toEqual([[0, 31, 'nifas']]);
  });

  it('hlm. 41 contoh 2: 30 hari, bersih 20, darah 6 hari → darah akhir haid', () => {
    const { r } = ringkas([[0, 'lahir'], [0, 'merah'], [30, 'stop'], [50, 'merah'], [56, 'stop']]);
    expect(r).toEqual([
      [0, 30, 'nifas'],
      [50, 56, 'haid'],
    ]);
  });

  it('hlm. 35/41: nifas berhenti hari ke-50, darah lagi hari ke-61 → haid walau suci < 15 hari', () => {
    const { r } = ringkas([[0, 'lahir'], [0, 'merah'], [50, 'stop'], [61, 'merah'], [67, 'stop']]);
    expect(r).toEqual([
      [0, 50, 'nifas'],
      [61, 67, 'haid'],
    ]);
  });

  it('hlm. 89 contoh 1: 20 hitam lalu 50 merah → nifas 20 hari hitam', () => {
    const { r } = ringkas([[0, 'lahir'], [0, 'hitam'], [20, 'merah'], [70, 'stop']]);
    expect(r[0]).toEqual([0, 20, 'nifas']);
    expect(r[1][2]).toBe('istihadhah');
  });

  it('hlm. 90 contoh 3: 20 asyqar, 40 hitam, 20 merah → asyqar & hitam nifas (60 hari)', () => {
    const { r } = ringkas([[0, 'lahir'], [0, 'asyqar'], [20, 'hitam'], [60, 'merah'], [80, 'stop']]);
    expect(r[0]).toEqual([0, 60, 'nifas']);
  });

  it('hlm. 92 contoh 6: 10 merah, 30 hitam, 30 kuning → nifas 30 hitam saja', () => {
    const { r } = ringkas([[0, 'lahir'], [0, 'merah'], [10, 'hitam'], [40, 'kuning'], [70, 'stop']]);
    expect(r).toEqual([
      [0, 10, 'istihadhah'],
      [10, 40, 'nifas'],
      [40, 70, 'istihadhah'],
    ]);
  });

  it("hlm. 93 contoh 1: mubtada'ah 70 hari darah merah → nifas sekejap, suci 29, haid 1 hari", () => {
    const { r } = ringkas([[0, 'lahir'], [0, 'merah'], [70, 'stop']]);
    expect(r[0][2]).toBe('nifas');
    expect(r[0][1]).toBeLessThan(0.01);
    const haid = r.find((x) => x[2] === 'haid')!;
    expect(haid[0]).toBeCloseTo(29, 1);
    expect(haid[1] - haid[0]).toBeCloseTo(1, 2);
  });

  it("hlm. 97: kebiasaan nifas 30 hari, lalu 70 hari darah merah → nifas 30 hari", () => {
    const { r } = ringkas([[0, 'lahir'], [0, 'merah'], [70, 'stop']], { adahNifasHari: 30 });
    expect(r[0]).toEqual([0, 30, 'nifas']);
  });
});

describe('Status sementara', () => {
  it('darah baru keluar 10 jam → dihukumi haid sementara', () => {
    const { h } = ringkas([[0, 'merah']], {}, T0 + 10 * 3_600_000);
    expect(h.rentang[0].hukum).toBe('haid');
    expect(h.rentang[0].sementara).toBe(true);
  });
});
