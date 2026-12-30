// Dates from the ledger are already normalized to Jakarta calendar days.
export function monthlyReport(month, entries) {
  const [year, number] = month.split('-').map(Number);
  const days = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const weeks = Array.from({ length: Math.ceil(days / 7) }, (_, i) => {
    const start = i * 7 + 1;
    const end = Math.min(start + 6, days);
    return { label: start === end ? String(start) : start + '–' + end, income: 0, expense: 0 };
  });
  for (const { date, amount, flow } of entries) {
    if (!date?.startsWith(month + '-') || !Number.isSafeInteger(amount) || amount <= 0) continue;
    const day = Number(date.slice(8));
    if (!Number.isInteger(day) || day < 1 || day > days) continue;
    const week = weeks[Math.floor((day - 1) / 7)];
    if (week && (flow === 'income' || flow === 'expense')) week[flow] += amount;
  }
  const sum = key => weeks.reduce((acc, w) => acc + w[key], 0);
  const income = sum('income'),
    expense = sum('expense');
  return { weeks, income, expense, net: income - expense };
}
