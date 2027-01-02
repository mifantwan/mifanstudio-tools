import { showPopup } from './dashboard-popup.js';
import { cancelRegionRequest, latestRegion, locationText, requestRegion } from './agent-regions.js';
import { appendSecurityLog, stampWib } from './agent-settings.js';
import { operatorRole as currentRole, directPartner, regionalStore } from './regional-directory.js';
import { assetIcon } from './asset-icon.js';
import { profilePhoto } from './avatar.js';
import {
  application,
  approvedApplication,
  demoLogin,
  owner,
  profiles,
} from './role-applications.js';
import { createJsonStorage } from './storage.js';

const storage = (email = owner()) => createJsonStorage('tc.profile.v1.' + email, () => ({}));
const verifyStorage = (email = owner()) =>
  createJsonStorage('tokocece.agen.profile-verify.v1.' + email, () => null, 'sessionStorage');

const sample = () => owner() === 'ayu@example.com' || Boolean(demoLogin.read());
const malang = {
  city: 'Kota Malang',
  province: 'Jawa Timur',
  district: 'Lowokwaru',
  postal: '65141',
  street: 'Jl. Melati 12',
};

export function contact() {
  const email = owner();
  const fallback = sample() ? 'Ayu Pratiwi' : '';
  return {
    'full-name': profiles.read()[email] || fallback,
    'account-email': email,
    mobile: sample() ? '0812 0000 0012' : '',
    ...storage().read().contact,
  };
}

export function workPhone() {
  if (directPartner()) return regionalStore(directPartner()).read().profile.phone;
  return (
    storage().read().workPhone ||
    application('agen')?.data.find(a => a[2] === 'work-phone')?.[1] ||
    application('mitra')?.data.find(a => a[2] === 'work-phone')?.[1] ||
    (sample() ? '0812 0000 0013' : '')
  );
}

export function pendingProfileUpdate(email = owner()) {
  const data = verifyStorage(email).read();
  return data && typeof data === 'object' && typeof data.token === 'string' ? data : null;
}

function makeVerifyToken() {
  const bytes = new Uint8Array(12);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = (Date.now() + i * 29) & 255;
  return (
    'pv-' +
    Array.from(bytes, b => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 16)
  );
}

export function stageProfileUpdate(patch, channel = 'email', email = owner()) {
  const currentContact = contact();
  const currentWork = workPhone();
  const existing = pendingProfileUpdate(email);
  const mergedPatch = {
    contact: patch.contact ?? existing?.patch?.contact ?? currentContact,
    workPhone: patch.workPhone ?? existing?.patch?.workPhone ?? currentWork,
    hasPhoto: Object.hasOwn(patch, 'photo') ? true : Boolean(existing?.patch?.hasPhoto),
    photo: Object.hasOwn(patch, 'photo') ? patch.photo : (existing?.patch?.photo ?? ''),
  };

  const changes = [];
  const labels = [
    ['full-name', 'Nama lengkap'],
    ['account-email', 'Email kontak'],
    ['mobile', 'Nomor ponsel'],
  ];
  for (const [key, label] of labels) {
    const before = currentContact[key] || '–';
    const after = mergedPatch.contact[key] || '–';
    if (before !== after) changes.push([label, before, after]);
  }
  if ((currentWork || '–') !== (mergedPatch.workPhone || '–')) {
    changes.push(['WhatsApp kerja', currentWork || '–', mergedPatch.workPhone || '–']);
  }
  if (mergedPatch.hasPhoto && mergedPatch.photo !== profilePhoto.read()) {
    changes.push([
      'Foto profil',
      profilePhoto.read() ? 'Foto tersimpan' : 'Inisial',
      mergedPatch.photo ? 'Foto baru' : 'Hapus foto (inisial)',
    ]);
  }
  if (!changes.length) return { unchanged: true };

  const selectedChannel = channel === 'whatsapp' ? 'whatsapp' : 'email';
  // Anti-account-theft guard: send approval links to the CURRENT verified owner contact,
  // never solely to an unverified newly typed email/WhatsApp address.
  const emailTarget = currentContact['account-email'] || email;
  const waTarget = currentWork || currentContact.mobile || '0812 0000 0013';
  const sensitiveChanged =
    (currentContact['account-email'] || email) !==
      (mergedPatch.contact['account-email'] || email) ||
    (currentContact.mobile || '') !== (mergedPatch.contact.mobile || '') ||
    (currentWork || '') !== (mergedPatch.workPhone || '');

  const record = {
    token: makeVerifyToken(),
    createdAt: stampWib(),
    channel: selectedChannel,
    emailTarget,
    waTarget,
    sensitiveChanged,
    changes,
    patch: mergedPatch,
  };
  const ok = verifyStorage(email).write(record);
  if (ok) {
    appendSecurityLog(
      'Permintaan ubah profil',
      `Tautan dikirim ke ${selectedChannel === 'whatsapp' ? 'WhatsApp' : 'Email'} pemilik terdaftar`,
      sensitiveChanged ? 'warning' : 'info',
      email,
    );
  }
  return ok ? { record } : { error: 'Gagal menyiapkan tautan verifikasi di sesi ini.' };
}

export function resendProfileVerification(channel, email = owner()) {
  const existing = pendingProfileUpdate(email);
  if (!existing) return null;
  const updated = {
    ...existing,
    channel: channel === 'whatsapp' ? 'whatsapp' : 'email',
    sentAt: stampWib(),
  };
  return verifyStorage(email).write(updated) ? updated : null;
}

export function cancelProfileUpdate(email = owner()) {
  return verifyStorage(email).write(null);
}

export function confirmProfileUpdateToken(token, via = 'email', email = owner()) {
  const pending = pendingProfileUpdate(email);
  if (!pending || !token || pending.token !== token) {
    return { ok: false, error: 'Tautan verifikasi tidak valid atau sudah digunakan.' };
  }
  const store = storage(email);
  const current = store.read();
  const nextState = {
    ...current,
    contact: pending.patch.contact,
    workPhone: pending.patch.workPhone,
  };
  if (!store.write(nextState)) {
    return { ok: false, error: 'Perubahan belum tersimpan di sesi peramban.' };
  }
  if (pending.patch.contact?.['full-name']) {
    profiles.write({
      ...profiles.read(),
      [email]: pending.patch.contact['full-name'],
    });
  }
  if (pending.patch.hasPhoto) {
    profilePhoto.write(pending.patch.photo || '');
  }
  verifyStorage(email).write(null);
  const channelLabel = via === 'whatsapp' ? 'WhatsApp' : 'Email';
  appendSecurityLog(
    'Perubahan profil terverifikasi',
    `Dikonfirmasi melalui tautan ${channelLabel}`,
    'success',
    email,
  );
  return {
    ok: true,
    channelLabel,
  };
}

export function region() {
  if (directPartner()) {
    const profile = regionalStore(directPartner()).read().profile;
    return { city: profile.storeArea, street: profile.storeAddress };
  }
  const role = currentRole() === 'mitra' ? 'mitra' : 'agen';
  const entry = application(role);
  const data = Object.fromEntries((entry?.data || []).map(([, value, id]) => [id, value]));
  return (
    latestRegion(owner(), true, role)?.proposed || {
      ...(sample() ? { ...malang, street: 'Jl. Soekarno Hatta 18' } : {}),
      street: data['store-location'] || (sample() ? 'Jl. Soekarno Hatta 18' : ''),
      city: data['work-area'] || (sample() ? malang.city : ''),
    }
  );
}

export function addresses() {
  return (
    storage().read().addresses ??
    (sample()
      ? [{ id: 'home', recipient: 'Ayu Pratiwi', mobile: '0812 0000 0012', ...malang }]
      : [])
  );
}

const line = a => [a.street, a.district, a.city, a.province, a.postal].join(', ');

function drawBook(book, signal) {
  const prefix = book.dataset.prefix;
  const list = book.querySelector('[data-address-list]');
  const rows = addresses();
  list.replaceChildren();
  const search = book.querySelector('input[type=search]');
  search.parentElement.hidden = rows.length < 3;
  search.value = '';
  if (!search.dataset.boundSearch) {
    search.dataset.boundSearch = '1';
    search.addEventListener(
      'input',
      () => {
        const query = search.value.trim().toLowerCase();
        for (const card of list.children)
          card.hidden = !card.textContent.toLowerCase().includes(query);
        book.querySelector('[role=status]').textContent = list.querySelector(
          'article:not([hidden])',
        )
          ? ''
          : 'Alamat tidak ditemukan.';
      },
      signal ? { signal } : undefined,
    );
  }
  if (!rows.length)
    list.textContent =
      'Belum ada alamat tersimpan. Tambahkan alamat pertama untuk mempercepat checkout.';
  rows.forEach((a, index) => {
    const card = document.createElement('article');
    card.innerHTML = `<div class="tc-account-between"><strong></strong>${index === 0 ? '<small class="tc-badge tc-badge--info">Utama</small>' : ''}</div>
 <span></span><p></p><div class="tc-address-actions">
 ${index ? '<button type="button">Jadikan utama</button>' : ''}
 <a>Ubah</a><a>Hapus</a></div>`;
    card.querySelector('strong').textContent = a.recipient;
    card.querySelector('span').textContent = a.mobile;
    card.querySelector('p').textContent = line(a);
    const [edit, remove] = card.querySelectorAll('a');
    edit.setAttribute('aria-label', 'Ubah alamat ' + a.recipient + ' di ' + a.street);
    remove.setAttribute('aria-label', 'Hapus alamat ' + a.recipient + ' di ' + a.street);
    const suffix = '-address.html?id=' + encodeURIComponent(a.id);
    edit.href = prefix + 'edit' + suffix;
    remove.href = prefix + 'remove' + suffix;
    card.querySelector('button')?.addEventListener(
      'click',
      () => {
        const store = storage();
        const ok = store.write({
          ...store.read(),
          addresses: [a, ...rows.filter(row => row.id !== a.id)],
        });
        if (ok) drawBook(book, signal);
        const statusNode = book.querySelector('[role=status]');
        if (statusNode) {
          statusNode.textContent = ok
            ? 'Alamat utama diperbarui.'
            : 'Alamat belum tersimpan. Coba lagi.';
          showPopup(statusNode, { signal });
        }
      },
      signal ? { signal } : undefined,
    );
    list.append(card);
  });
}

export function profilePage(root, signal) {
  const book = root.querySelector('[data-address-book]');
  if (book) drawBook(book, signal);
  const params = new URLSearchParams(location.search);
  if (params.get('saved') === '1' && !root.querySelector('[data-profile-saved]')) {
    const status = document.createElement('p');
    status.className = 'tc-saved-banner';
    status.dataset.profileSaved = '';
    status.setAttribute('role', 'status');
    status.textContent = 'Perubahan tersimpan.';
    root.querySelector('.tc-profile-card, .tc-member-overview, .tc-account-panel')?.prepend(status);
    if (status.isConnected) showPopup(status, { signal });
  }
  const form = root.querySelector('[data-account-form]');
  if (!form) return;
  const shared = root.querySelector('[data-work-settings]')?.dataset.workSettings;
  const path = shared?.split('/')[1] || location.pathname.split('/').pop().replace('.html', '');
  const key =
    form.dataset.profileForm ||
    ((shared?.startsWith('user/') || location.pathname.includes('/accounts/user/')) &&
      (path === 'profile-address' ? 'profile' : path));
  if (!['profile', 'region', 'add-address', 'edit-address', 'remove-address'].includes(key)) return;
  form.dataset.profileForm = key;
  const rows = addresses();
  const id = params.get('id') ?? rows[0]?.id;
  const row = rows.find(a => a.id === id);
  if (['edit-address', 'remove-address'].includes(key)) {
    if (!row) {
      location.replace(form.action);
      return;
    }
    form.dataset.addressId = id;
    if (key === 'remove-address') {
      form.querySelector('[data-remove-info]').textContent = row.recipient + ' · ' + line(row);
      return;
    }
  }
  const current = region();
  const change = latestRegion(owner(), false, currentRole() === 'mitra' ? 'mitra' : 'agen');
  if (key === 'region') {
    const host = root.querySelector('[data-area-status]');
    host.innerHTML = '<strong>Wilayah aktif</strong><p></p><span role="status"></span>';
    host.querySelector('p').textContent = locationText(current);
    const status = host.querySelector('span');
    if (!change)
      status.textContent =
        'Perubahan harus disetujui Partner Wilayah. Alamat pengiriman tetap terpisah.';
    if (change?.status === 'pending') {
      const proposed = document.createElement('div');
      proposed.className = 'tc-proposed-area';
      const label = document.createElement('strong');
      label.textContent = 'Wilayah usulan';
      const address = document.createElement('p');
      address.textContent = locationText(change.proposed);
      proposed.append(label, address);
      status.before(proposed);
      status.textContent =
        'Menunggu persetujuan Partner Wilayah. Penugasan masih mengikuti wilayah aktif.';
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'tc-button tc-button--outline';
      cancelBtn.dataset.cancelRegion = '';
      cancelBtn.textContent = 'Batalkan usulan wilayah';
      cancelBtn.addEventListener(
        'click',
        () => {
          if (cancelRegionRequest(owner(), currentRole() === 'mitra' ? 'mitra' : 'agen'))
            location.reload();
        },
        signal ? { signal } : undefined,
      );
      host.append(cancelBtn);
      form.closest('details').hidden = true;
      form.hidden = true;
      return;
    }
    if (change?.status === 'approved') status.textContent = 'Perubahan wilayah disetujui.';
    if (change?.status === 'rejected') {
      status.textContent = 'Permintaan ditolak · ' + change.note;
      form.closest('details').open = true;
    }
    const preview = document.createElement('section');
    preview.className = 'tc-area-state';
    preview.hidden = true;
    form.after(preview);
    form.addEventListener('input', () => (preview.hidden = true), signal ? { signal } : undefined);
  }
  const pendingProf =
    key === 'profile' && form.closest('[data-agent-profile]') ? pendingProfileUpdate() : null;
  const values =
    key === 'profile'
      ? {
          ...(pendingProf?.patch?.contact || contact()),
          'work-phone': pendingProf?.patch?.workPhone || workPhone(),
        }
      : key === 'region'
        ? change?.status === 'rejected'
          ? change.proposed
          : current
        : key === 'edit-address'
          ? row
          : {};
  for (const [name, value] of Object.entries(values)) {
    const field = form.elements.namedItem(name);
    if (field) field.value = value;
  }
  if (form.elements.primary) {
    form.elements.primary.checked =
      rows.length === 0 || (key === 'edit-address' && id === rows[0]?.id);
    form.elements.primary.disabled = form.elements.primary.checked;
  }
}

export function saveProfile(form) {
  const key = form.dataset.profileForm;
  const values = Object.fromEntries(
    [
      ...form.querySelectorAll(
        'input[id]:not([role=combobox],[type=checkbox],[type=radio]),select[id],textarea[id]',
      ),
    ].map(field => [field.id, field.value.trim()]),
  );
  const store = storage(),
    state = store.read();
  if (key === 'profile') {
    const activeOpRole = ['agen', 'mitra'].includes(currentRole())
      ? currentRole()
      : approvedApplication('mitra')
        ? 'mitra'
        : approvedApplication('agen')
          ? 'agen'
          : '';
    if (form.closest('[data-agent-profile]') || activeOpRole) {
      const nextWorkPhone = values['work-phone'] ?? workPhone();
      delete values['work-phone'];
      const channel = form.querySelector('input[name="verify-channel"]:checked')?.value || 'email';
      const staged = stageProfileUpdate({ contact: values, workPhone: nextWorkPhone }, channel);
      const alert = form.querySelector('[role=alert]');
      if (staged.unchanged) {
        if (alert) {
          alert.hidden = false;
          alert.textContent = 'Belum ada perubahan data profil yang perlu diverifikasi.';
        }
        return null;
      }
      if (staged.error) {
        if (alert) {
          alert.hidden = false;
          alert.textContent = staged.error;
        }
        return null;
      }
      const targetUrl = form.closest('[data-agent-profile]')
        ? new URL(form.action)
        : new URL(
            location.pathname.includes('/administrator/')
              ? `./${activeOpRole}-profile.html`
              : `../../administrator/${activeOpRole}-profile.html`,
            location.href,
          );
      targetUrl.searchParams.set('verify-sent', staged.record.channel);
      return targetUrl.href;
    }
    if (values['work-phone']) state.workPhone = values['work-phone'];
    delete values['work-phone'];
    state.contact = values;
  } else if (key === 'region') {
    const preview = form.nextElementSibling;
    if (locationText(region()) !== locationText(values) && preview.hidden) {
      preview.innerHTML = `<h2>Periksa usulan wilayah</h2><small>Wilayah baru</small><p></p><small>Perubahan menunggu persetujuan Partner Wilayah. Alamat pengiriman tetap sama.</small><div class="tc-account-actions"><button type="button" class="tc-button tc-button--outline">Ubah</button><button type="button" class="tc-button tc-button--primary">${assetIcon('pin', form)}<span>Kirim permintaan</span></button></div>`;
      preview.querySelector('p').textContent = locationText(values);
      const [back, send] = preview.querySelectorAll('button');
      form.hidden = true;
      preview.hidden = false;
      back.addEventListener('click', () => {
        form.hidden = false;
        preview.hidden = true;
        form.querySelector('[role=combobox]')?.focus();
      });
      send.addEventListener('click', () => {
        form.hidden = false;
        const path = saveProfile(form);
        if (path) location.assign(path);
        else preview.hidden = true;
      });
      send.focus();
      return null;
    }
    const error = requestRegion(
      owner(),
      region(),
      values,
      currentRole() === 'mitra' ? 'mitra' : 'agen',
    );
    if (!error) return form.action;
    const alert = form.querySelector('[role=alert]');
    alert.hidden = false;
    alert.textContent = error;
    return null;
  } else {
    const rows = addresses();
    const id =
      form.dataset.addressId || Array.from(crypto.getRandomValues(new Uint32Array(3))).join('-');
    const index = rows.findIndex(a => a.id === id);
    if (key !== 'add-address' && index < 0) return form.action;
    if (index >= 0) rows.splice(index, 1);
    if (key !== 'remove-address')
      rows.splice(form.elements.primary.checked ? 0 : index < 0 ? rows.length : index, 0, {
        ...values,
        id,
      });
    state.addresses = rows;
  }
  if (!store.write(state)) {
    const alert = form.querySelector('[role=alert]') || document.createElement('p');
    alert.hidden = false;
    alert.setAttribute('role', 'alert');
    alert.textContent = 'Perubahan belum tersimpan. Periksa penyimpanan sesi.';
    form.append(alert);
    return null;
  }
  if (key === 'profile') {
    const url = new URL(form.action);
    url.searchParams.set('saved', '1');
    return url.href;
  }
  return form.action;
}
