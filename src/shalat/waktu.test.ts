import { describe, expect, it } from 'vitest';
import { Body, Observer, SearchAltitude, SearchRiseSet } from 'astronomy-engine';
import { hitungQadha } from './qadha';
import { jadwalTanggal, waktuFardhuPada, type Lokasi } from './waktu';
import type { Rentang } from '../engine/types';

const KEDIRI: Lokasi = { nama: 'Mojoroto, Kediri', lat: -7.81667, lng: 111.99389, elevasi: 70, zona: 7 };
const JAKARTA: Lokasi = { nama: 'Gambir, Jakarta', lat: -6.17611, lng: 106.82694, elevasi: 0, zona: 7 };
const MENIT = 60_000;

describe('jadwal shalat (port AFLAK)', () => {
  for (const [lok, y, m, d] of [
    [KEDIRI, 2026, 12, 17],
    [JAKARTA, 2026, 6, 21],
    [JAKARTA, 2027, 3, 20],
  ] as const) {
    it(`${lok.nama} ${y}-${m}-${d}: Maghrib, Subuh & Isya cocok dengan astronomy-engine (± 3 menit setelah ihtiyath)`, () => {
      const j = jadwalTanggal(y, m, d, lok);
      const obs = new Observer(lok.lat, lok.lng, 0);
      const awal = new Date(Date.UTC(y, m - 1, d) - lok.zona * 3_600_000);
      const terbenam = SearchRiseSet(Body.Sun, obs, -1, awal, 1)!.date.getTime();
      const fajar = SearchAltitude(Body.Sun, obs, +1, awal, 1, -19.8)!.date.getTime();
      const isya = SearchAltitude(Body.Sun, obs, -1, awal, 1, -17.8)!.date.getTime();
      expect(Math.abs(j.maghrib - 2 * MENIT - terbenam)).toBeLessThan(3 * MENIT);
      expect(Math.abs(j.subuh - 2 * MENIT - fajar)).toBeLessThan(3 * MENIT);
      expect(Math.abs(j.isya - 2 * MENIT - isya)).toBeLessThan(3 * MENIT);
      expect(j.imsak).toBe(j.subuh - 10 * MENIT);
      expect(j.subuh < j.terbit && j.terbit < j.dhuhur && j.dhuhur < j.ashar && j.ashar < j.maghrib && j.maghrib < j.isya).toBe(true);
    });
  }

  it('waktu fardhu yang sedang berjalan', () => {
    const j = jadwalTanggal(2026, 12, 17, KEDIRI);
    expect(waktuFardhuPada(j.ashar + 10 * MENIT, KEDIRI)?.nama).toBe('ashar');
    expect(waktuFardhuPada(j.terbit + 10 * MENIT, KEDIRI)).toBeNull();
    expect(waktuFardhuPada(j.subuh - 10 * MENIT, KEDIRI)?.nama).toBe('isya');
  });
});

describe('qadha shalat (hlm. 44–46)', () => {
  const j = jadwalTanggal(2026, 12, 17, KEDIRI);
  const r = (mulai: number, akhir: number, sementara = false): Rentang => ({
    mulai, akhir, hukum: 'haid', darah: true, alasan: '', sementara: sementara || undefined,
  });

  it("haid datang 30 menit setelah masuk Dhuhur → qadha Dhuhur (thuru' al-mani')", () => {
    const q = hitungQadha([r(j.dhuhur + 30 * MENIT, j.dhuhur + 6 * 86_400_000)], KEDIRI);
    expect(q[0]).toMatchObject({ jenis: 'datang', shalat: ['dhuhur'] });
  });

  it('haid datang 2 menit setelah masuk Ashar → tidak sempat 4 rakaat, tidak wajib qadha', () => {
    const q = hitungQadha([r(j.ashar + 2 * MENIT, j.ashar + 6 * 86_400_000, true)], KEDIRI);
    expect(q).toEqual([]);
  });

  it("haid berhenti 5 menit sebelum Maghrib → wajib Ashar & Dhuhur (zawal al-mani')", () => {
    const q = hitungQadha([r(j.dhuhur - 5 * 86_400_000, j.maghrib - 5 * MENIT)], KEDIRI);
    expect(q.find((x) => x.jenis === 'berhenti')?.shalat).toEqual(['dhuhur', 'ashar']);
  });

  it('haid berhenti setelah Terbit sebelum Dhuhur → tidak ada qadha', () => {
    const q = hitungQadha([r(j.terbit - 5 * 86_400_000 + 60 * MENIT, j.terbit + 30 * MENIT)], KEDIRI);
    expect(q.filter((x) => x.jenis === 'berhenti')).toEqual([]);
  });

  it('haid berhenti di waktu Subuh → wajib Subuh saja', () => {
    const q = hitungQadha([r(j.dhuhur - 5 * 86_400_000, j.subuh + 10 * MENIT)], KEDIRI);
    expect(q.find((x) => x.jenis === 'berhenti')?.shalat).toEqual(['subuh']);
  });
});
