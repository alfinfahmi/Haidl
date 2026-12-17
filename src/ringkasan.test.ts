import { describe, expect, it } from 'vitest';
import { hitung } from './engine/hitung';
import { HARI, type Catatan } from './engine/types';
import { KalenderHijri } from './hijri';
import { buatRingkasan } from './ringkasan';

describe('ringkasan riwayat', () => {
  it('memuat catatan, hukum dan alasannya', () => {
    const T = Date.UTC(2026, 10, 1, 5);
    const catatan: Catatan[] = [
      { id: 'a', t: T, jenis: 'darah', warna: 'hitam', kental: true },
      { id: 'b', t: T + 6 * HARI, jenis: 'berhenti' },
    ];
    const s = buatRingkasan({ catatan, hasil: hitung(catatan, {}, T + 30 * HARI), kal: new KalenderHijri() });
    expect(s).toContain('darah hitam (kental)');
    expect(s).toContain('darah berhenti');
    expect(s).toMatch(/- Haid: .* \(6 hari\)/);
    expect(s).toContain('hlm.');
  });
});
