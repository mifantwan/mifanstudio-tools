const months = 'Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des'.split(' ');
const clock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const dayClock = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' });
export const jakartaNow = () => clock.format(Date.now()).replace(' ', 'T');
export function jakartaDay(time) {
  if (typeof time === 'number') return dayClock.format(time);
  const [d, m, y] = String(time).replace(',', '').split(' ');
  return [y, String(months.indexOf(m) + 1).padStart(2, '0'), String(d).padStart(2, '0')].join('-');
}
export function fromAppointment(text) {
  if (!text) return '';
  const [d, m, y, , time] = text.split(' ');
  return (
    y +
    '-' +
    String(months.indexOf(m) + 1).padStart(2, '0') +
    '-' +
    d.padStart(2, '0') +
    'T' +
    time.replace('.', ':')
  );
}
export function appointmentLabel(value) {
  if (!value) return '';
  const [y, m, d] = value.slice(0, 10).split('-');
  return (
    Number(d) +
    ' ' +
    months[Number(m) - 1] +
    ' ' +
    y +
    ' · ' +
    value.slice(11).replace(':', '.') +
    ' WIB'
  );
}

export function bookingState(order, now) {
  const inspectionBooked =
    order.type === 'inspection' && order.status === 'Terjadwal' && !order.held;
  const sourcingBooked =
    order.type === 'sourcing' && Boolean(order.paid) && !order.done && !order.held;
  const slot = inspectionBooked || sourcingBooked ? order.slot || '' : '';
  const unscheduled =
    !order.held &&
    ((order.type === 'inspection' &&
      (order.next === 'Konfirmasi jadwal' || (order.status === 'Terjadwal' && !slot))) ||
      (sourcingBooked && !slot));
  return {
    unscheduled,
    today: Boolean(slot) && slot.slice(0, 10) === now.slice(0, 10),
    late: Boolean(slot) && slot < now,
    upcoming: Boolean(slot) && slot >= now,
  };
}
