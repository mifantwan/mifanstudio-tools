import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monthlyReport } from './monthly-report.mjs';
import { jakartaDay } from './booking.mjs';

test('Monthly totals use Jakarta dates and separate the two flows', () => {
  const entries = [
    { date: jakartaDay(Date.parse('2026-12-31T16:59:59Z')), flow: 'income', amount: 100 },
    { date: jakartaDay(Date.parse('2026-12-31T17:00:00Z')), flow: 'income', amount: 500 },
    { date: '2026-12-07', flow: 'expense', amount: 120 },
    { date: '2026-12-08', flow: 'expense', amount: 60 },
  ];
  const report = monthlyReport('2026-12', entries);
  assert.equal(report.income, 100);
  assert.equal(report.expense, 180);
  assert.equal(report.net, -80);
  assert.equal(report.weeks[0].expense, 120);
  assert.equal(report.weeks[1].expense, 60);
  assert.equal(monthlyReport('2027-01', entries).net, 500);
});

test('February and partial weeks respect the last day of the month', () => {
  assert.equal(monthlyReport('2026-02', []).weeks.length, 4);
  assert.equal(
    monthlyReport('2028-02', [{ date: '2028-02-29', flow: 'income', amount: 500 }]).weeks[4].income,
    500,
  );
  assert.equal(
    monthlyReport('2026-04', [{ date: '2026-04-31', flow: 'expense', amount: 10 }]).net,
    0,
  );
  assert.equal(monthlyReport('2026-04', []).weeks.at(-1).label, '29–30');
});
