import { bindCalendar } from '../components/calendar.js';
import { bindTime } from '../components/time-field.js';
import { bindSearchSelect } from '../components/search-select.js';
import { cartStore, directStore } from '../components/cart-state.js';
import { readOrders } from '../components/order-store.js';
import { currentRole } from '../components/account-view.js';
import { identity } from '../components/role-applications.js';
import { hasRegionalPartner, routeFor } from '../components/regional-directory.js';
import { guestContact } from '../components/guest.js';
import { appointmentLabel, jakartaNow } from '../../administrator/booking.mjs';
import { allocate, availableStores, categories, candidates } from '../../services/dispatch.mjs';
import { requestFee, videoFee } from '../../services/fees.mjs';
import { amount, bindAmounts, formatAmount, formatRupiah } from '../components/amount.js';
import { bindValidation, feedback, focusInvalid } from '../components/feedback.js';
import bindBuilder from './builder.js';

const mounted = new WeakSet();

function coverageRequest(form, area) {
  let link = form.querySelector('[data-coverage-request]');
  const role = currentRole();
  const path = {
    user: 'accounts/user/index',
    agen: 'administrator/index',
    mitra: 'administrator/index',
    partner: 'partner/index',
  }[role];
  if (!area || hasRegionalPartner(area) || !path) {
    link?.remove();
    form.querySelector('[data-request-error]').textContent = '';
    return;
  }
  if (!link) {
    link = document.createElement('a');
    link.className = 'tc-button tc-button--outline';
    link.dataset.coverageRequest = '';
    link.textContent = 'Ajukan layanan ke Administrator';
    form.querySelector('[data-request-error]').before(link);
  }
  link.href =
    '../' +
    path +
    '.html?' +
    new URLSearchParams({ coverage: area, service: form.dataset.service });
}

function bindInspection(form, signal) {
  const video = form.elements.video;
  const fee = form.querySelector('output');
  function update() {
    fee.value = formatRupiah(requestFee('inspeksi', video.checked));
  }
  video.addEventListener('change', update, { signal });
  window.addEventListener('pageshow', update, { signal });
  update();
  const day = form.elements.day;
  const today = () => jakartaNow().slice(0, 10);
  day.min = today();
  const root = form.closest('main');
  bindCalendar(root, { single: day, today }, signal);
  bindTime(root, signal);
  const fields = form.elements;
  bindSearchSelect(fields.category, signal);
  const choices = form.querySelector('[data-stores]');
  const coverage = form.querySelector('[data-coverage]');
  function updateVenue() {
    const store = fields.venue.value === 'store';
    const area = fields.area.value;
    form.querySelector('[data-product-label]').textContent = store
      ? 'Merek dan model perangkat *'
      : 'Model laptop *';
    if (!store && fields.category.value !== 'laptop') {
      fields.product.value = fields.specs.value = fields.notes.value = '';
      fields.category.value = 'laptop';
      fields.category.dispatchEvent(new Event('change'));
    }
    const sellerDelivery = store && fields.bringer.value === 'seller';
    form.querySelector('[data-delivery]').hidden = !store;
    form.querySelector('[data-store-seller]').hidden = !sellerDelivery;
    for (const el of form.querySelectorAll('[data-seller-contact]')) {
      el.hidden = store && !sellerDelivery;
      el.querySelectorAll('input').forEach(input => (input.disabled = el.hidden));
    }
    for (const el of form.querySelectorAll('[data-cod]')) {
      el.hidden = store;
      el.querySelectorAll('input,textarea').forEach(input => (input.disabled = store));
    }
    form.querySelector('[data-store-only]').hidden = !store;
    const selected = fields.store?.value;
    choices.querySelectorAll('label').forEach(el => el.remove());
    const matches = availableStores(area, identity.read());
    choices.hidden = !store || !matches.length;
    if (store)
      for (const branch of matches) {
        const label = document.createElement('label');
        const choice = document.createElement('input');
        choice.type = 'radio';
        choice.name = 'store';
        choice.value = branch.code;
        choice.checked = branch.code === selected || matches.length === 1;
        const caption = document.createElement('span'),
          address = document.createElement('small');
        address.textContent = branch.address;
        caption.append(branch.name, address);
        if (/^data:image\/(webp|png|jpeg);base64,/.test(branch.photo || '')) {
          const brand = document.createElement('img');
          brand.className = 'tc-store-brand-image';
          brand.width = brand.height = 32;
          brand.alt = '';
          brand.src = branch.photo;
          caption.prepend(brand);
        }
        label.append(choice, caption);
        choices.append(label);
      }
    coverageRequest(form, area);
    const clusterReady = !area || hasRegionalPartner(area);
    const available = !clusterReady
      ? 0
      : store
        ? matches.length
        : candidates({ area, venue: 'seller', category: 'laptop', requester: identity.read() })
            .length;
    coverage.textContent = !area
      ? 'Coba cari Kota Malang untuk melihat pilihan contoh.'
      : !clusterReady
        ? 'Belum ada klaster Partner Wilayah aktif di ' +
          area +
          '. Administrator server utama menangani wilayah ini. Ajukan layanan dari akun Anda.'
        : !available
          ? 'Belum ada ' +
            (store ? 'Mitra' : 'Agen') +
            ' di wilayah ini. Pilih wilayah atau layanan lain.'
          : store
            ? matches.length + ' toko di ' + area + '. Pilih toko dan jadwal kunjungan.'
            : 'Agen tersedia di ' + area + ' untuk pemeriksaan laptop.';
    form.querySelector('[data-request-error]').textContent = '';
    form.querySelector('button[type=submit]').disabled = !!area && !available;
  }
  for (const el of [fields.area, ...fields.venue, ...fields.bringer])
    el.addEventListener('change', updateVenue, { signal });
  window.addEventListener('pageshow', updateVenue, { signal });
  updateVenue();
  return data => {
    const error = form.querySelector('[data-request-error]');
    const fail = (message, field) => {
      if (field?.dataset?.error) {
        feedback(field, message);
        focusInvalid(field);
      } else {
        error.textContent = message;
        field?.focus();
      }
      return null;
    };
    const inStore = data.venue === 'store';
    const branch = availableStores(data.area, identity.read()).find(s => s.code === data.store);
    if (inStore && !branch)
      return fail(
        'Pilih toko Mitra di wilayah ini.',
        choices.querySelector('input') || form.querySelector('#request-area-query'),
      );
    if (!inStore && data.category !== 'laptop')
      return fail(
        'Agen hanya memeriksa laptop. Pilih Mitra untuk perangkat lain.',
        fields.venue[1],
      );
    const slot = data.day + 'T' + data.timing;
    if (!data.day || data.day < today())
      return fail('Pilih tanggal pertemuan.', form.querySelector('#visit-date-trigger'));
    if (!data.timing || slot <= jakartaNow())
      return fail(
        'Pilih jam pertemuan yang belum lewat.',
        form.querySelector('[data-time-trigger]'),
      );
    if (!hasRegionalPartner(data.area))
      return fail(
        'Wilayah ini belum terhubung ke klaster Partner Wilayah aktif.',
        form.querySelector('#request-area-query'),
      );
    const contact = guestContact(data.phone);
    if (!contact) return fail('Isi email atau WhatsApp pembeli yang valid.', form.elements.phone);
    const sellerDelivery = inStore && data.bringer === 'seller';
    const needsSeller = !inStore || sellerDelivery;
    if (needsSeller && !data.seller) return fail('Isi nama penjual.', form.elements.seller);
    const phone = guestContact(data.sellerPhone);
    if (needsSeller && (phone?.channel !== 'SMS' || phone.value === contact.value))
      return fail(
        'Isi nomor WhatsApp penjual yang valid dan berbeda dari nomor pembeli.',
        form.elements.sellerPhone,
      );
    const booking = {
      slot,
      venue: data.venue,
      store: branch?.code,
      category: inStore ? data.category : 'laptop',
      area: data.area,
      sellerDelivery,
      seller: needsSeller ? data.seller : undefined,
      sellerPhone: needsSeller ? phone?.value : undefined,
      buyer: contact.value,
      requester: identity.read(),
    };
    const person = allocate(booking, readOrders());
    if (!person)
      return fail(
        'Semua petugas di wilayah ini sudah memiliki tugas pada jam tersebut. Sepakati waktu lain.',
        form.querySelector('[data-time-trigger]'),
      );
    booking.agentCode = person.code;
    error.textContent = '';
    return {
      booking,
      name: inStore ? 'Inspeksi toko · ' + branch.name : 'Inspeksi COD',
      rows: [
        ['Perangkat', data.product],
        ['Jenis', categories[booking.category]],
        ['Wilayah', data.area],
        inStore
          ? ['Toko Mitra', branch.name + ' · ' + branch.address]
          : ['Lokasi COD', data.address],
        ['Jadwal', appointmentLabel(slot)],
        ['Pengantar', inStore ? (sellerDelivery ? 'Penjual' : 'Pembeli') : ''],
        ['Penjual', data.seller],
        ['Pembeli', data.customer],
        ['Petugas', person.role + ' · ' + person.area],
        ['Spesifikasi', data.specs],
        ['Catatan', data.notes],
        ['Panggilan video', video.checked ? 'Ya' : 'Tidak'],
      ].filter(([, value]) => value),
      price: requestFee('inspeksi', video.checked),
      amount: ['Biaya inspeksi', fee.value],
      next: 'Konfirmasi petugas setelah pembayaran jasa.',
    };
  };
}

function bindSourcing(form, signal) {
  const product = form.elements.product;
  const checkArea = () => coverageRequest(form, form.elements.area.value);
  form.elements.area.addEventListener('change', checkArea, { signal });
  checkArea();
  for (const button of form.querySelectorAll('.tc-suggestions button')) {
    button.addEventListener(
      'click',
      () => {
        product.value = button.textContent;
        form.elements.deviceKind.value = product.value.startsWith('Laptop') ? 'laptop' : 'other';
        form.elements.deviceKind.dispatchEvent(new Event('change', { bubbles: true }));
        product.dispatchEvent(new Event('input', { bubbles: true }));
        product.focus();
      },
      { signal },
    );
  }
  return data => {
    const errorEl = form.querySelector('[data-request-error]');
    if (!hasRegionalPartner(data.area)) {
      if (errorEl) {
        errorEl.textContent =
          'Belum ada klaster Partner Wilayah aktif di ' +
          (data.area || 'wilayah ini') +
          '. Administrator server utama menangani wilayah ini. Ajukan layanan dari akun Anda.';
      }
      form.querySelector('#request-area-query')?.focus();
      return null;
    }
    const existingService = cartStore
      .read()
      .find(item => item.service || item.booking || item.prepaidService);
    if (existingService) {
      const existingRoute = routeFor({ items: [existingService] });
      const nextRoute = routeFor({ items: [{ service: 'titip-cari', area: data.area }] });
      if (existingRoute?.area && existingRoute.area !== nextRoute?.area) {
        if (errorEl) {
          errorEl.textContent =
            'Keranjang sudah berisi layanan untuk ' +
            existingRoute.area +
            '. Selesaikan per wilayah terlebih dahulu.';
        }
        return null;
      }
    }
    if (errorEl) errorEl.textContent = '';
    return {
      area: data.area,
      category: data.deviceKind,
      rows: [
        ['Wilayah', data.area],
        ['Perangkat', data.product],
        ['Nama', data.customer],
        ['Target pencarian', data.timing],
        ['Anggaran maksimal', 'Rp ' + data.budget],
        ['Spesifikasi', data.specs],
        ['Penjual', data.seller],
        ['Telepon penjual', data.sellerPhone],
        ['Lokasi penjual', data.address],
        ['Catatan', data.notes],
      ],
      price: requestFee('titip-cari'),
      amount: ['Biaya Titip Cari', formatRupiah(requestFee('titip-cari'))],
      next: 'Pencarian dimulai setelah pembayaran jasa terverifikasi. Tautan info agen dan jadwal siap dikirim ke penjual kandidat di luar platform.',
    };
  };
}

// Each request handler returns all cart lines for a single submission.
function serviceLine(bind) {
  return (form, signal) => {
    const summarize = bind(form, signal);
    const name =
      form.ownerDocument.querySelector('#request-heading')?.textContent || form.dataset.service;
    return values => {
      const line = summarize(values);
      return line ? [{ name, service: form.dataset.service, quantity: 1, ...line }] : [];
    };
  };
}

const handlers = {
  inspeksi: serviceLine(bindInspection),
  'titip-cari': serviceLine(bindSourcing),
  'rakit-pc': bindBuilder,
};

const requiredMessages = {
  inspeksi: {
    product: 'Masukkan merek atau model perangkat.',
    customer: 'Isi nama panggilan.',
    address: 'Masukkan alamat dan kota tempat COD.',
    phone: 'Isi email atau WhatsApp pembeli yang valid.',
    seller: 'Isi nama penjual.',
    sellerPhone: 'Isi nomor WhatsApp penjual yang valid.',
  },
  'titip-cari': {
    product: 'Sebutkan perangkat yang kamu cari.',
    customer: 'Isi nama panggilan.',
    budget: 'Masukkan anggaran maksimal.',
  },
};

export default function initRequest(root = document) {
  const form = root.querySelector('form[data-service]');
  if (!form || mounted.has(form)) return () => {};
  const serviceKey = form.dataset.service;
  const bindService = handlers[serviceKey];
  if (!bindService) return () => {};
  mounted.add(form);

  const events = new AbortController();
  const { signal } = events;
  const summarize = bindService(form, signal);
  const budget = form.elements.budget;
  bindAmounts(form, signal);
  const required = requiredMessages[serviceKey] || {};
  const validate = bindValidation(
    form,
    field => {
      if (field.disabled) return '';
      if (field.required && !field.value.trim())
        return required[field.name] || 'Lengkapi bagian ini.';
      if (serviceKey === 'inspeksi' && field.name === 'phone' && field.value.trim()) {
        if (!guestContact(field.value)) return 'Isi email atau WhatsApp pembeli yang valid.';
      }
      if (serviceKey === 'inspeksi' && field.name === 'sellerPhone' && field.value.trim()) {
        const sellerContact = guestContact(field.value);
        const buyerContact = guestContact(form.elements.phone?.value || '');
        if (sellerContact?.channel !== 'SMS') return 'Isi nomor WhatsApp penjual yang valid.';
        if (buyerContact && sellerContact.value === buyerContact.value)
          return 'Gunakan nomor WhatsApp penjual yang berbeda dari pembeli.';
      }
      if (field === budget && field.value.trim()) {
        const value = amount(field.value);
        if (!Number.isFinite(value)) return 'Gunakan angka, misalnya 8.500.000.';
        if (field.required && !value) return 'Isi nominal di atas Rp 0.';
      }
      return '';
    },
    signal,
    { selector: '[data-error]' },
  );
  form.addEventListener(
    'submit',
    event => {
      event.preventDefault();
      if (budget) formatAmount(budget);
      if (!validate()) return;
      const values = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
      const lines = summarize(values);
      if (!lines?.length) return;
      if (serviceKey === 'inspeksi') {
        if (!directStore.write(lines)) {
          form.querySelector('[data-request-error]').textContent =
            'Gagal menyimpan permintaan di sesi ini.';
          return;
        }
        location.assign('../checkout.html?buy=now');
        return;
      }
      const button = event.submitter || form.querySelector('button[type="submit"]');
      button.dispatchEvent(new CustomEvent('tc:add-to-cart', { bubbles: true, detail: lines }));
    },
    { signal },
  );
  return () => {
    events.abort();
    mounted.delete(form);
  };
}
