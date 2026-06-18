import { describe, it, expect, beforeEach, vi } from 'vitest';
import { processUserIntent } from './prompt';

describe('Local Fallback Classifier', () => {
  beforeEach(() => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Mocked network error for fallback testing'));
  });
  it('should categorize expense logging queries as finance RecordLogger', async () => {
    const res = await processUserIntent('log expense of 10.50 for lunch');
    expect(res.explanation).toContain('finance');
    expect(res.cards).toHaveLength(1);
    expect(res.cards[0].primitive).toBe('RecordLogger');
    expect(res.cards[0].props.category).toBe('finance');
  });

  it('should categorize finance keyword queries as finance dashboard cards', async () => {
    const res = await processUserIntent('show my money and budget');
    expect(res.explanation).toContain('finance');
    expect(res.cards.map(c => c.primitive)).toEqual(['MetricCard', 'CanvasChart', 'DataGrid']);
    expect(res.cards.every(c => c.props.category === 'finance')).toBe(true);
  });

  it('should categorize time tracking queries as time RecordLogger', async () => {
    const res = await processUserIntent('track hours for coding');
    expect(res.cards[0].primitive).toBe('RecordLogger');
    expect(res.cards[0].props.category).toBe('time');
  });

  it('should categorize time summary queries as time dashboard cards', async () => {
    const res = await processUserIntent('show my work hours summary');
    expect(res.cards.map(c => c.primitive)).toEqual(['MetricCard', 'CanvasChart', 'DataGrid']);
    expect(res.cards.every(c => c.props.category === 'time')).toBe(true);
  });

  it('should fallback to journal card for default inputs', async () => {
    const res = await processUserIntent('some generic query about writing');
    expect(res.cards[0].primitive).toBe('RecordLogger');
    expect(res.cards[0].props.category).toBe('journal');
    expect(res.cards[1].primitive).toBe('DataGrid');
    expect(res.cards[1].props.category).toBe('journal');
  });
});
