import { describe, expect, it } from 'vitest';
import { categoryLabels, formatCredits, formatDateTime, formatNumber, formatTokens, transactionLabels } from './format';

describe('format', () => {
  it('formats credits as whole numbers with French grouping', () => {
    expect(formatCredits(5000).replace(/\s/g, ' ')).toBe('5 000 crédits');
    expect(formatCredits(1_250_000).replace(/\s/g, ' ')).toBe('1 250 000 crédits');
    expect(formatNumber(120000).replace(/\s/g, ' ')).toBe('120 000');
  });

  it('uses the singular for zero and one credit', () => {
    expect(formatCredits(0)).toBe('0 crédit');
    expect(formatCredits(1)).toBe('1 crédit');
    expect(formatCredits(2)).toContain('crédits');
  });

  it('formats an ISO UTC date for a French reader', () => {
    const text = formatDateTime('2026-11-20T08:30:00Z');

    expect(text).toContain('2026');
    expect(text).toMatch(/nov/i);
  });

  it('labels every transaction type in French', () => {
    expect(Object.keys(transactionLabels).sort()).toEqual(
      ['adjustment', 'bonus', 'consumption', 'refund', 'reversal', 'topup'],
    );
    expect(transactionLabels.consumption).toBe('Consommation');
  });

  it('formats token counts and labels every model category', () => {
    expect(formatTokens(100_000).replace(/\s/g, ' ')).toBe('100 000 jetons');
    expect(formatTokens(1)).toBe('1 jeton');
    expect(Object.keys(categoryLabels).sort()).toEqual(['chat', 'coding', 'multimodal', 'reasoning']);
  });
});
