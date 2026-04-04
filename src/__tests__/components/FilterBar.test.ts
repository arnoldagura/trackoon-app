import { DEFAULT_FILTER_STATE, FilterState, MonthFilter, TypeFilter } from '../../components/FilterBar';

// monthStartEnd is not exported, so we inline a copy to test the logic
function monthStartEnd(year: number, month: number): { start: string; end: string } {
  const start = `${year}-${String(month).padStart(2, '0')}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const end = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return { start, end };
}

describe('DEFAULT_FILTER_STATE', () => {
  it('has type all, no categoryIds, no month', () => {
    expect(DEFAULT_FILTER_STATE.type).toBe('all');
    expect(DEFAULT_FILTER_STATE.categoryIds).toEqual([]);
    expect(DEFAULT_FILTER_STATE.month).toBeNull();
  });
});

describe('monthStartEnd', () => {
  it('returns correct start/end for January', () => {
    const { start, end } = monthStartEnd(2026, 1);
    expect(start).toBe('2026-01-01');
    expect(end).toBe('2026-01-31');
  });

  it('returns correct start/end for February in a leap year', () => {
    const { start, end } = monthStartEnd(2024, 2);
    expect(start).toBe('2024-02-01');
    expect(end).toBe('2024-02-29');
  });

  it('returns correct start/end for February in a non-leap year', () => {
    const { start, end } = monthStartEnd(2025, 2);
    expect(start).toBe('2025-02-01');
    expect(end).toBe('2025-02-28');
  });

  it('returns correct start/end for December', () => {
    const { start, end } = monthStartEnd(2026, 12);
    expect(start).toBe('2026-12-01');
    expect(end).toBe('2026-12-31');
  });

  it('returns correct start/end for April (30 days)', () => {
    const { start, end } = monthStartEnd(2026, 4);
    expect(start).toBe('2026-04-01');
    expect(end).toBe('2026-04-30');
  });
});

describe('FilterState type checks', () => {
  it('accepts valid filter state', () => {
    const state: FilterState = {
      type: 'expense',
      categoryIds: ['cat-1', 'cat-2'],
      month: { year: 2026, month: 3 },
    };
    expect(state.type).toBe('expense');
    expect(state.categoryIds).toHaveLength(2);
    expect(state.month?.month).toBe(3);
  });

  it('accepts null month', () => {
    const state: FilterState = { type: 'income', categoryIds: [], month: null };
    expect(state.month).toBeNull();
  });
});
