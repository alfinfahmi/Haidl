import { describe, expect, it } from 'vitest';
import { buatKunci, cocok, pinSah } from './kunci';

describe('kunci PIN', () => {
  it('hanya menyimpan hash dan mencocokkan PIN', async () => {
    const k = await buatKunci('2468', false);
    expect(JSON.stringify(k)).not.toContain('2468');
    expect(await cocok(k, '2468')).toBe(true);
    expect(await cocok(k, '1357')).toBe(false);
  });
  it('garam berbeda tiap kali', async () => {
    const a = await buatKunci('2468', false);
    const b = await buatKunci('2468', false);
    expect(a.hash).not.toBe(b.hash);
  });
  it('PIN 4–6 angka', () => {
    expect(pinSah('123')).toBe(false);
    expect(pinSah('1234')).toBe(true);
    expect(pinSah('123456')).toBe(true);
    expect(pinSah('12a4')).toBe(false);
  });
});
