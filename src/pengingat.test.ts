import { describe, expect, it } from 'vitest';
import { hitung } from './engine/hitung';
import { HARI, type Catatan } from './engine/types';
import { rencanaPengingat } from './pengingat';
import type { Lokasi } from './shalat/waktu';

const T = Date.UTC(2026, 11, 17, 2); // 09.00 WIB
const jakarta: Lokasi = { nama: 'Jakarta', lat: -6.2, lng: 106.85, elevasi: 0, zona: 7 };

describe('rencana pengingat', () => {
  it('darah masih keluar + lokasi: pengingat di setiap waktu fardhu', () => {
    const catatan: Catatan[] = [{ id: 'a', t: T - HARI, jenis: 'darah', warna: 'merah' }];
    const r = rencanaPengingat({ catatan, hasil: hitung(catatan, {}, T), sekarang: T, lokasi: jakarta });
    const hariIni = r.filter((p) => p.at < Date.UTC(2026, 11, 17, 17) /* tengah malam WIB */);
    expect(hariIni.map((p) => p.judul)).toEqual([
      'Masuk waktu Dhuhur', 'Masuk waktu Ashar', 'Masuk waktu Maghrib', "Masuk waktu Isya'",
    ]);
    expect(r.every((p) => p.at > T)).toBe(true);
    expect(new Set(r.map((p) => p.id)).size).toBe(r.length);
  });
  it('darah masih keluar tanpa lokasi: tiap 24 jam sejak catatan atau jawaban terakhir', () => {
    const catatan: Catatan[] = [{ id: 'a', t: T - 2 * HARI, jenis: 'darah', warna: 'merah' }];
    const r = rencanaPengingat({ catatan, hasil: hitung(catatan, {}, T), sekarang: T, cekDarah: T - 3_600_000 });
    expect(r.map((p) => p.at)).toEqual([1, 2, 3].map((i) => T - 3_600_000 + i * HARI));
  });
  it('sudah berhenti: tidak ada pengingat cek darah, ada perkiraan haid berikutnya', () => {
    const catatan: Catatan[] = [
      { id: 'a', t: T - 10 * HARI, jenis: 'darah', warna: 'merah' },
      { id: 'b', t: T - 4 * HARI, jenis: 'berhenti' },
    ];
    const r = rencanaPengingat({ catatan, hasil: hitung(catatan, { adahAwal: { haidHari: 6, suciHari: 24 } }, T), sekarang: T, lokasi: jakarta });
    expect(r).toHaveLength(1);
    expect(r[0].judul).toBe('Perkiraan haid besok');
    expect(new Date(r[0].at).getHours()).toBe(7);
  });
});
