import { operatorRole as currentRole } from '../components/regional-directory.js';
import { profilePhoto, refreshAvatars, showAvatar } from '../components/avatar.js';
import { storeCode } from '../components/preview-staff.js';
import { approvedApplication } from '../components/role-applications.js';
import { storeBrand } from '../components/store-brand.js';
import { stageProfileUpdate } from '../components/shared-profile.js';

const mounted = new WeakSet();

// Only retain the square thumbnail in this tab, never the original file.
async function thumbnail(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const size = Math.min(image.naturalWidth, image.naturalHeight);
  const context = canvas.getContext('2d');
  context.drawImage(
    image,
    (image.naturalWidth - size) / 2,
    (image.naturalHeight - size) / 2,
    size,
    size,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return canvas.toDataURL('image/webp', 0.9);
}

export default function initProfilePhoto(root = document) {
  const dialog = root.querySelector('.tc-photo-editor');
  if (!dialog || mounted.has(dialog)) return () => {};
  mounted.add(dialog);
  const store = dialog.hasAttribute('data-store-photo-editor') ? storeBrand(storeCode()) : null;
  const readPhoto = () => (store ? store.read().photo || '' : profilePhoto.read());
  const find = selector => dialog.querySelector(selector);
  const input = find('input');
  const preview = find('[data-photo-preview]');
  const pick = find('[data-photo-pick]');
  const remove = find('[data-photo-remove]');
  const save = find('[data-photo-save]');
  const error = find('[role="alert"]');
  const status = find('[role="status"]');
  const bar = find('progress');
  const controller = new AbortController();
  const on = (el, type, handler) =>
    el.addEventListener(type, handler, { signal: controller.signal });
  let reader, draft;
  function stop() {
    reader?.abort();
    reader = null;
    input.value = '';
    bar.parentElement.hidden = true;
    status.textContent = error.textContent = '';
    save.disabled = true;
  }
  function display(src) {
    draft = src;
    showAvatar(preview, draft, store?.read().name);
    remove.hidden = !draft;
    save.disabled = draft === readPhoto();
    save.textContent = draft || save.disabled ? 'Simpan foto' : 'Simpan perubahan';
  }
  function reset() {
    stop();
    display(readPhoto());
  }
  function fail(text) {
    reset();
    error.textContent = text;
  }
  function update(value) {
    bar.parentElement.hidden = false;
    bar.value = value;
    bar.nextElementSibling.textContent = value + '%';
  }
  on(pick, 'click', () => input.click());
  on(input, 'change', () => {
    const file = input.files[0];
    if (!file) return;
    stop();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
      return fail('Pilih file JPG, PNG, atau WebP.');
    if (file.size > 5 * 1024 * 1024) return fail('Pilih foto berukuran maksimal 5 MB.');
    const task = new FileReader();
    reader = task;
    status.textContent = 'Menyiapkan foto…';
    update(0);
    task.onprogress = e => {
      if (reader === task && e.lengthComputable) update(Math.round((e.loaded / e.total) * 90));
    };
    task.onerror = () => {
      if (reader === task) fail('Foto tidak bisa dibaca. Pilih file lain.');
    };
    task.onload = async () => {
      try {
        const src = await thumbnail(task.result);
        if (reader !== task || !dialog.open) return;
        display(src);
        reader = null;
        update(100);
        status.textContent = 'Foto siap disimpan.';
      } catch {
        if (reader === task) fail('Foto tidak bisa dibuka. Pilih file lain.');
      }
    };
    task.readAsDataURL(file);
  });
  on(remove, 'click', () => {
    stop();
    display('');
    if (!save.disabled) status.textContent = 'Simpan untuk kembali menggunakan inisial.';
  });
  on(save, 'click', () => {
    if (store) {
      if (!store.write({ ...store.read(), photo: draft })) {
        error.textContent = 'Foto belum tersimpan. Periksa izin penyimpanan browser.';
        return;
      }
      dialog.closest('[data-store-profile]')?.dispatchEvent(new Event('tc-store-photo'));
      dialog.close();
      return;
    }
    const activeOpRole = ['agen', 'mitra'].includes(currentRole())
      ? currentRole()
      : approvedApplication('mitra')
        ? 'mitra'
        : approvedApplication('agen')
          ? 'agen'
          : '';
    if (root.querySelector('[data-agent-profile]') || activeOpRole) {
      const staged = stageProfileUpdate({ photo: draft }, 'email');
      if (staged.error) {
        error.textContent = staged.error;
        return;
      }
      dialog.close();
      if (!staged.unchanged) {
        const url = root.querySelector('[data-agent-profile]')
          ? new URL(location.href)
          : new URL(
              location.pathname.includes('/administrator/')
                ? `./${activeOpRole}-profile.html`
                : `../../administrator/${activeOpRole}-profile.html`,
              location.href,
            );
        url.search = '?verify-sent=email';
        location.assign(url.href);
      }
      return;
    }
    if (!profilePhoto.write(draft)) {
      error.textContent = 'Foto belum tersimpan. Periksa izin penyimpanan browser.';
      return;
    }
    refreshAvatars(root);
    dialog.close();
  });
  on(dialog, 'close', reset);
  on(window, 'pageshow', reset);
  reset();
  return () => {
    stop();
    controller.abort();
    mounted.delete(dialog);
  };
}
