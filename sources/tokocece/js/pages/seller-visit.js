import { orderStore, now } from './admin-order-state.js';
import { lookupPass } from '../components/visit-pass.js';
import { readAdminOrderPatch } from '../components/seller-link.js';
import { copyText } from '../components/clipboard.js';

export default function initSellerVisit(root = document) {
  const page = root.querySelector('[data-seller-visit]');
  if (!page) return;
  const find = s => page.querySelector(s);
  const controller = new AbortController();
  const { signal } = controller;
  let timeout;
  function refresh() {
    clearTimeout(timeout);
    const pass = lookupPass(location.hash.slice(1));
    const state = pass && readAdminOrderPatch(pass.orderId);
    const valid =
      pass &&
      (!pass.sellerDelivery || state.events?.length >= 1) &&
      !state.ticket?.open &&
      !state.report &&
      (!state.slot || pass.slot === state.slot) &&
      (!state.agentCode || pass.agent.code === state.agentCode);
    find('[data-pass-content]').hidden = !valid;
    find('[data-visit-missing]').hidden = !!valid;
    if (!valid) return;
    for (const [key, value] of Object.entries({
      heading: pass.serviceLabel,
      'agent-name': pass.agent.name,
      'agent-code': pass.agent.code + ' · ' + pass.agent.role,
      'agent-area': pass.agent.area,
      'order-id': pass.orderId,
      schedule: pass.scheduleText,
      location: pass.location,
      device: pass.device,
      code: pass.code,
      status: pass.sellerDelivery
        ? state.events.length >= 3
          ? 'Inspeksi berlangsung'
          : state.events.length >= 2
            ? 'Jadwal terkonfirmasi'
            : 'Undangan toko'
        : 'Jadwal kunjungan',
    }))
      find('[data-visit-' + key + ']').textContent = value;
    find('[data-visit-seller]').closest('div').hidden = true;
    find('[data-seller-response]').hidden = !pass.sellerDelivery;
    if (pass.sellerDelivery) {
      find('[data-visit-intro]').textContent =
        'Bawa perangkat ke toko Mitra yang tercantum. Cocokkan kode kunjungan di toko. Jangan berikan PIN, OTP, atau uang kepada petugas.';
      const locked = state.events.length >= 2;
      find('[data-response-status]').textContent = locked
        ? 'Kunjungan sudah dikonfirmasi oleh Mitra.'
        : {
            confirmed: 'Kehadiranmu sudah dikonfirmasi. Mitra menerima balasanmu.',
            contact:
              'Mitra sudah menerima permintaan untuk menghubungimu. Setelah sepakat, konfirmasikan kehadiranmu di sini.',
          }[state.sellerReply] || 'Apakah kamu bisa membawa perangkat ke toko sesuai jadwal ini?';
      for (const button of page.querySelectorAll('[data-reply]'))
        button.disabled = locked || button.dataset.reply === state.sellerReply;
    }
    find('[data-visit-support]').href = '../../support/contact.html';
    timeout = setTimeout(refresh, Math.min(2147483647, pass.expires - Date.now() + 1));
  }
  for (const button of page.querySelectorAll('[data-reply]')) {
    button.addEventListener(
      'click',
      () => {
        refresh();
        const pass = lookupPass(location.hash.slice(1));
        if (!pass?.sellerDelivery || find('[data-pass-content]').hidden || button.disabled) return;
        const store = orderStore({ id: pass.orderId }, 4);
        const state = store.read();
        if (state.events.length !== 1 || state.ticket?.open || state.report) return;
        const sellerReply = button.dataset.reply;
        const log = state.log || [['Tugas diterima', state.events[0], 'Mitra']];
        const message =
          sellerReply === 'confirmed' ? 'Penjual menyetujui jadwal' : 'Penjual minta dihubungi';
        if (!store.write({ ...state, sellerReply, log: [...log, [message, now(), 'Penjual']] })) {
          find('[data-response-status]').textContent = 'Balasan gagal disimpan. Coba lagi.';
          return;
        }
        refresh();
      },
      { signal },
    );
  }
  for (const type of ['pageshow', 'hashchange', 'focus'])
    window.addEventListener(type, refresh, { signal });
  find('[data-copy-visit]').addEventListener(
    'click',
    async () => {
      refresh();
      if (find('[data-pass-content]').hidden) return;
      const copied = await copyText(
        ['agent-name', 'agent-code', 'schedule', 'location']
          .map(key => find('[data-visit-' + key + ']').textContent)
          .join(' · '),
      );
      find('[data-visit-feedback]').textContent = copied
        ? 'Jadwal disalin.'
        : 'Tidak dapat menyalin.';
    },
    { signal },
  );
  refresh();
  return () => {
    controller.abort();
    clearTimeout(timeout);
  };
}
