import { describe, expect, it } from 'vitest';
import { bacaCadangan } from './store';

describe('bacaCadangan', () => {
  it('menerima cadangan yang benar dan mengurutkan catatan', () => {
    const d = bacaCadangan(JSON.stringify({ catatan: [
      { id: 'b', t: 2, jenis: 'berhenti' },
      { id: 'a', t: 1, jenis: 'darah', warna: 'merah' },
    ], profil: {} }));
    expect(typeof d).toBe('object');
    expect((d as any).catatan.map((c: any) => c.id)).toEqual(['a', 'b']);
  });
  it('menolak berkas rusak', () => {
    expect(bacaCadangan('bukan json')).toMatch(/JSON/);
    expect(bacaCadangan('{"x":1}')).toMatch(/daftar catatan/);
    expect(bacaCadangan(JSON.stringify({ catatan: [{ id: 'a', t: 'kemarin', jenis: 'darah' }] }))).toMatch(/ke-1/);
    expect(bacaCadangan(JSON.stringify({ catatan: [{ id: 'a', t: 1, jenis: 'darah', warna: 'biru' }] }))).toMatch(/ke-1/);
  });
});
