import { describe, expect, it } from 'vitest';
import { creditsForAmount } from './credits';

describe('creditsForAmount', () => {
  it('gives one credit per FCFA by default', () => {
    expect(creditsForAmount(5000, 1_000_000)).toBe(5000);
    expect(creditsForAmount(1, 1_000_000)).toBe(1);
  });

  it('follows the value of a credit and rounds down, like the server', () => {
    expect(creditsForAmount(5001, 2_000_000)).toBe(2500);
    expect(creditsForAmount(5000, 500_000)).toBe(10000);
    expect(creditsForAmount(1, 2_000_000)).toBe(0);
  });

  it('refuses nonsense instead of guessing', () => {
    for (const bad of [0, -5, 10.5, Number.NaN]) {
      expect(creditsForAmount(bad, 1_000_000)).toBe(0);
    }
    expect(creditsForAmount(5000, 0)).toBe(0);
    expect(creditsForAmount(5000, -1)).toBe(0);
  });

  it('stays exact for the largest allowed top-up', () => {
    expect(creditsForAmount(100_000_000, 1_000_000)).toBe(100_000_000);
  });
});
