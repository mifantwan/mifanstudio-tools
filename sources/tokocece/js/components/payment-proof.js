import { currentRole } from './account-view.js';
import { owner } from './role-applications.js';
import { createJsonStorage } from './storage.js';

export const proofs = createJsonStorage(
  'tc.payment-proofs.v1',
  () => [],
  'sessionStorage',
  Array.isArray,
);
export const proofFor = key => proofs.read().find(item => item.key === key);
export const proofLabels = {
  waiting: 'Menunggu verifikasi',
  revise: 'Bukti perlu diganti',
  verified: 'Pembayaran terverifikasi',
};
export const registrationKey = (email, role) => 'join/' + email + '/' + role;
export const payoutKey = (role, id) => 'income/' + role + '/' + id;
const time = value =>
  new Date(value).toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  }) + ' WIB';

export function proofHistory(item) {
  const log = document.createElement('ol');
  log.className = 'tc-proof-log';
  for (const event of item.history) {
    const li = document.createElement('li');
    const label = document.createElement('strong');
    const date = document.createElement('small');
    label.textContent = event.status === 'waiting' ? 'Bukti dikirim' : proofLabels[event.status];
    date.textContent = time(event.at);
    li.append(label, date);
    if (event.note) {
      const note = document.createElement('p');
      note.textContent = event.note;
      li.append(note);
    }
    log.append(li);
  }
  return log;
}
export function proofFile(item) {
  const box = document.createElement('div');
  const link = document.createElement('a');
  link.textContent = 'Unduh bukti · ' + item.name;
  link.download = item.name;
  link.href = item.file;
  if (item.file.startsWith('data:image/')) {
    const image = document.createElement('img');
    image.src = item.file;
    image.alt = 'Bukti pembayaran';
    box.append(image);
  }
  box.append(link);
  return box;
}
async function readFile(file) {
  if (!file || !file.size || file.size > 1024 * 1024)
    throw Error('Pilih satu berkas berukuran maksimal 1 MB.');
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const head = String.fromCharCode(...bytes);
  const valid = {
    'image/png': head.startsWith('\x89PNG\r\n\x1a\n'),
    'image/jpeg': head.startsWith('\xff\xd8\xff'),
    'image/webp': head.startsWith('RIFF') && head.endsWith('WEBP'),
    'application/pdf': head.startsWith('%PDF-'),
  };
  if (!valid[file.type]) throw Error('Gunakan gambar JPG, PNG, WebP atau PDF yang valid.');
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(Error('Berkas tidak dapat dibaca.'));
    reader.readAsDataURL(file);
  });
}

// One submission per transaction. Keep the audit trail when replacing a rejected file.
export function mountProof(
  host,
  transaction,
  { readOnly = false, block = [], onSubmit = () => location.reload() } = {},
) {
  const item = proofFor(transaction.key);
  if (!item && readOnly) return;
  const panel = document.createElement('section');
  panel.className = 'tc-proof';
  panel.innerHTML = `<strong data-proof-status></strong>`;
  panel.querySelector('strong').textContent = item
    ? proofLabels[item.status]
    : 'Unggah bukti pembayaran';
  if (item) {
    panel.append(proofHistory(item));
    if (!readOnly) panel.append(proofFile(item));
    for (const el of block) if (el) el.hidden = true;
  }
  host.append(panel);
  if (readOnly || (item && item.status !== 'revise')) return;
  const upload = document.createElement('div');
  if (!item && block.length) {
    const reset = document.createElement('button');
    reset.className = 'tc-button tc-button--ghost';
    reset.type = 'button';
    reset.textContent = 'Batalkan pilihan berkas';
    reset.hidden = true;
    reset.addEventListener('click', () => location.reload());
    panel.append(reset);
    upload.addEventListener('change', () => {
      reset.hidden = false;
    });
  }
  upload.innerHTML = `<small>JPG, PNG, WebP atau PDF · Maks. 1 MB. Gunakan bukti contoh tanpa data pribadi. Disimpan di sesi tab ini saja.</small>
 <label class="tc-button tc-button--outline"><span>${item ? 'Ganti bukti' : 'Pilih gambar atau PDF'}</span><input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" data-proof-file></label>
 <div data-preview></div><button type="button" class="tc-button tc-button--primary" data-send-proof disabled>Kirim untuk verifikasi</button>
 <small role="alert"></small>`;
  panel.append(upload);
  const input = upload.querySelector('input'),
    button = upload.querySelector('button'),
    error = upload.querySelector('[role=alert]'),
    preview = upload.querySelector('[data-preview]');
  let draft;
  input.addEventListener('change', async () => {
    draft = null;
    button.disabled = true;
    error.textContent = '';
    preview.replaceChildren();
    const file = input.files[0];
    if (!file) return;
    try {
      const data = await readFile(file);
      if (input.files[0] !== file) return;
      for (const element of block) if (element) element.hidden = true;
      draft = { name: file.name, file: data };
      preview.append(proofFile(draft));
      button.disabled = false;
    } catch (e) {
      error.textContent = e.message;
    }
  });
  button.addEventListener('click', () => {
    if (!draft || button.disabled) return;
    const tx = typeof transaction.current === 'function' ? transaction.current() : transaction;
    const latest = proofFor(transaction.key);
    if (!tx || latest?.status !== item?.status) {
      location.reload();
      return;
    }
    const next = {
      ...tx,
      ...draft,
      status: 'waiting',
      history: [
        ...(item?.history || []),
        { status: 'waiting', actor: currentRole() ? owner() : 'Tamu', at: Date.now() },
      ],
    };
    if (!proofs.write([next, ...proofs.read().filter(p => p.key !== next.key)])) {
      error.textContent = 'Penyimpanan tab penuh. Coba berkas yang lebih kecil.';
      return;
    }
    button.disabled = true;
    onSubmit();
  });
}
