// Tests for useCashFlowTrend utility helpers (buildMonthSlots logic is inline).
// We test the month aggregation logic by replicating it here.

const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

interface Slot { year: number; month: number; label: string; income: number; expense: number }

function buildMonthSlots(count: number, now = new Date()): Slot[] {
  const slots: Slot[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    slots.push({
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      label: MONTH_ABBR[d.getMonth()],
      income: 0,
      expense: 0,
    });
  }
  return slots;
}

function aggregateTx(
  slots: Slot[],
  txList: { date: string; type: 'income' | 'expense'; amount: number }[]
): Slot[] {
  const fresh = slots.map((s) => ({ ...s }));
  for (const tx of txList) {
    const txYear = parseInt(tx.date.slice(0, 4), 10);
    const txMonth = parseInt(tx.date.slice(5, 7), 10);
    const slot = fresh.find((s) => s.year === txYear && s.month === txMonth);
    if (!slot) continue;
    if (tx.type === 'income') slot.income += tx.amount;
    else slot.expense += tx.amount;
  }
  return fresh;
}

describe('buildMonthSlots', () => {
  it('returns the requested number of slots', () => {
    const slots = buildMonthSlots(6);
    expect(slots).toHaveLength(6);
  });

  it('slots are ordered oldest to newest', () => {
    const now = new Date(2026, 3, 1); // April 2026
    const slots = buildMonthSlots(3, now);
    expect(slots[0]).toMatchObject({ year: 2026, month: 2, label: 'Feb' });
    expect(slots[1]).toMatchObject({ year: 2026, month: 3, label: 'Mar' });
    expect(slots[2]).toMatchObject({ year: 2026, month: 4, label: 'Apr' });
  });

  it('wraps back to previous year correctly', () => {
    const now = new Date(2026, 1, 1); // Feb 2026
    const slots = buildMonthSlots(3, now);
    expect(slots[0]).toMatchObject({ year: 2025, month: 12, label: 'Dec' });
    expect(slots[1]).toMatchObject({ year: 2026, month: 1, label: 'Jan' });
    expect(slots[2]).toMatchObject({ year: 2026, month: 2, label: 'Feb' });
  });

  it('initializes income and expense to zero', () => {
    buildMonthSlots(6).forEach((s) => {
      expect(s.income).toBe(0);
      expect(s.expense).toBe(0);
    });
  });
});

describe('aggregateTx', () => {
  const now = new Date(2026, 3, 1); // April 2026
  const slots = buildMonthSlots(3, now);

  it('aggregates income correctly', () => {
    const result = aggregateTx(slots, [
      { date: '2026-02-15', type: 'income', amount: 500 },
      { date: '2026-02-20', type: 'income', amount: 300 },
    ]);
    expect(result[0].income).toBe(800);
  });

  it('aggregates expense correctly', () => {
    const result = aggregateTx(slots, [
      { date: '2026-04-10', type: 'expense', amount: 200 },
    ]);
    expect(result[2].expense).toBe(200);
  });

  it('ignores transactions outside the slot range', () => {
    const result = aggregateTx(slots, [
      { date: '2025-11-01', type: 'income', amount: 9999 },
    ]);
    result.forEach((s) => expect(s.income).toBe(0));
  });

  it('does not mutate the original slots', () => {
    const original = buildMonthSlots(3, now);
    aggregateTx(original, [{ date: '2026-04-01', type: 'expense', amount: 100 }]);
    expect(original[2].expense).toBe(0);
  });
});
