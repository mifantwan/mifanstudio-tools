import { jakartaDay } from '../../administrator/booking.mjs';
import { monthlyReport } from '../../administrator/monthly-report.mjs';
import { purchases, earnings, receiptStore, sharePercent } from './payment-ledger.js';
import { formatRupiah as money } from '../components/amount.js';

const monthName = new Intl.DateTimeFormat('id-ID', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const compact = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 });
const label = key => monthName.format(new Date(key + '-01T00:00:00Z'));
const shift = (key, step) => {
  const [year, month] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1 + step, 1)).toISOString().slice(0, 7);
};

function platformEntries(orders, sessionOrders) {
  const paid = new Map(sessionOrders.filter(o => o.status === 'paid').map(o => [o.id, o]));
  const prices = new Map(orders.map(o => [o.id, o.price]));
  const entries = [];
  for (const order of orders) {
    if (!order.paid) continue;
    const purchase = paid.get(order.id);
    const time =
      purchase?.history?.findLast(e => e.status === 'paid')?.at || purchase?.created || order.paid;
    entries.push({
      flow: 'income',
      date: jakartaDay(time),
      amount: purchase?.due ?? order.price + order.fee,
    });
  }
  for (const role of ['agen', 'mitra', 'partner']) {
    for (const [id, receipt] of Object.entries(receiptStore(role).read())) {
      const amount = receipt.amount ?? Math.round((prices.get(id) * sharePercent(role)) / 100);
      entries.push({ flow: 'expense', date: receipt.date, amount });
    }
  }
  return entries;
}

function download(month, role, report) {
  const rows = [
    ['Bulan', 'Tanggal', 'Uang masuk (IDR)', 'Uang keluar (IDR)', 'Selisih (IDR)'],
    ...report.weeks.map(w => [month, w.label, w.income, w.expense, w.income - w.expense]),
    [month, 'Total', report.income, report.expense, report.net],
  ];
  const file = new Blob(['\uFEFF' + rows.map(row => row.join(',')).join('\r\n')], {
    type: 'text/csv;charset=utf-8',
  });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'laporan-' + role + '-' + month + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function bindMonthly(root, role, signal) {
  const { work, personal } = JSON.parse(root.dataset.monthly);
  const platform = role === 'administrator';
  const find = key => root.querySelector('[data-' + key + ']');
  const plot = find('plot'),
    summary = find('week-summary');
  let latest = jakartaDay(Date.now()).slice(0, 7);
  let month = latest,
    entries = [],
    report;
  find('month-note').textContent = platform
    ? 'Pembayaran pesanan dan pencairan tercatat untuk Agen, Mitra, dan Partner.'
    : 'Penghasilan yang sudah diterima dan belanja pribadi yang sudah lunas.';
  function select(index) {
    for (const button of plot.querySelectorAll('button'))
      button.setAttribute('aria-pressed', String(Number(button.dataset.week) === index));
    const w = report.weeks[index];
    summary.textContent =
      w.label +
      ' ' +
      label(month) +
      ' · Masuk ' +
      money(w.income) +
      ' · Keluar ' +
      money(w.expense);
  }
  function draw() {
    report = monthlyReport(month, entries);
    const { weeks, income, expense, net } = report;
    find('month-label').textContent = label(month);
    find('month-next').disabled = month >= latest;
    find('in').textContent = money(income);
    find('out').textContent = money(expense);
    find('net').textContent = (net < 0 ? '−' : '') + money(Math.abs(net));
    const peak = Math.max(...weeks.flatMap(w => [w.income, w.expense]));
    plot.hidden = summary.hidden = find('month-export').disabled = !peak;
    find('empty-month').hidden = !!peak;
    plot.replaceChildren();
    if (!peak) return;
    const unit = 10 ** Math.floor(Math.log10(peak));
    const max = Math.ceil(peak / unit) * unit;
    const axis = document.createElement('div');
    axis.className = 'tc-month-axis';
    axis.setAttribute('aria-hidden', 'true');
    for (const amount of [max, max / 2, 0]) {
      const mark = document.createElement('span');
      mark.textContent = compact.format(amount);
      axis.append(mark);
    }
    plot.append(axis);
    weeks.forEach((w, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.week = i;
      button.setAttribute(
        'aria-label',
        w.label +
          ' ' +
          label(month) +
          ', masuk ' +
          money(w.income) +
          ', keluar ' +
          money(w.expense),
      );
      const bars = document.createElement('span');
      bars.className = 'tc-month-bars';
      for (const amount of [w.income, w.expense]) {
        const bar = document.createElement('i');
        bar.style.height = (amount / max) * 100 + '%';
        if (amount) bar.style.minHeight = '2px';
        bars.append(bar);
      }
      const caption = document.createElement('span');
      caption.textContent = w.label;
      button.append(bars, caption);
      plot.append(button);
    });
    select(weeks.findLastIndex(w => w.income || w.expense));
  }
  plot.addEventListener(
    'click',
    event => {
      const button = event.target.closest('button[data-week]');
      if (button) select(Number(button.dataset.week));
    },
    { signal },
  );
  for (const [key, step] of [
    ['month-prev', -1],
    ['month-next', 1],
  ]) {
    find(key).addEventListener(
      'click',
      () => {
        month = shift(month, step);
        draw();
      },
      { signal },
    );
  }
  find('month-export').addEventListener('click', () => download(month, role, report), { signal });
  return (orders, sessionOrders) => {
    latest = jakartaDay(Date.now()).slice(0, 7);
    entries = platform
      ? platformEntries(orders, sessionOrders)
      : [
          ...earnings(work, role, receiptStore(role).read(), sessionOrders)
            .filter(row => row.received)
            .map(row => ({ date: row.date, amount: row.amount, flow: 'income' })),
          ...purchases(personal, sessionOrders).map(row => ({
            date: row.date,
            amount: row.amount,
            flow: 'expense',
          })),
        ];
    draw();
  };
}
