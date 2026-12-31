import { issuePass, revokePass } from './visit-pass.js';
import { shippingNote } from '../../services/dispatch.mjs';
import { copyText } from './clipboard.js';
import { createJsonStorage } from './storage.js';
import {
  hasExternalSellerService,
  isExternalSellerRecord,
  sellerShareMessage,
  sellerVisitFromRecord,
  sellerWhatsAppUrl,
  sessionOrderToAdminRecord,
  sessionOrderWorkflowSteps,
} from '../../services/seller-visit.mjs';

const WHATSAPP_PATH =
  'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967c-.273-.099-.471-.148-.67.15c-.197.297-.767.966-.94 1.164c-.173.199-.347.223-.644.075c-.297-.15-1.255-.463-2.39-1.475c-.883-.788-1.48-1.761-1.653-2.059c-.173-.297-.018-.458.13-.606c.134-.133.298-.347.446-.52s.198-.298.298-.497c.099-.198.05-.371-.025-.52s-.669-1.612-.916-2.207c-.242-.579-.487-.5-.669-.51a13 13 0 0 0-.57-.01c-.198 0-.52.074-.792.372c-.272.297-1.04 1.016-1.04 2.479c0 1.462 1.065 2.875 1.213 3.074s2.096 3.2 5.077 4.487c.709.306 1.262.489 1.694.625c.712.227 1.36.195 1.871.118c.571-.085 1.758-.719 2.006-1.413s.248-1.289.173-1.413c-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214l-3.741.982l.998-3.648l-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884c2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.409 0 0 5.409 0 12.05c0 2.124.556 4.197 1.612 6.01L0 24l6.102-1.605a11.838 11.838 0 0 0 5.946 1.614H12.05c6.641 0 12.05-5.409 12.05-12.05a11.85 11.85 0 0 0-3.464-8.384z';

function createWhatsAppIcon() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'tc-whatsapp-icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '20');
  svg.setAttribute('height', '20');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('fill', 'currentColor');
  path.setAttribute('d', WHATSAPP_PATH);
  svg.append(path);
  return svg;
}

function createSummaryTile(label, codeTag, primaryText, subText) {
  const tile = document.createElement('div');
  tile.className = 'tc-seller-tile';
  const top = document.createElement('div');
  top.className = 'tc-seller-tile-top';
  const labelEl = document.createElement('span');
  labelEl.textContent = label;
  top.append(labelEl);
  if (codeTag) {
    const code = document.createElement('code');
    code.textContent = codeTag;
    top.append(code);
  }
  const main = document.createElement('strong');
  main.textContent = primaryText;
  const sub = document.createElement('small');
  sub.textContent = subText;
  tile.append(top, main, sub);
  return tile;
}

export function readAdminOrderPatch(id) {
  if (!id) return {};
  return createJsonStorage(
    'tokocece.admin.order.' + id + '.v1',
    () => ({ events: [], note: '' }),
    'sessionStorage',
    v => Boolean(v && typeof v === 'object'),
  ).read();
}

export function resolveVisitForSessionOrder(order) {
  if (!hasExternalSellerService(order) || order.status !== 'paid') return null;
  const record = sessionOrderToAdminRecord(order);
  if (!record) return null;
  record.workflowSteps = sessionOrderWorkflowSteps(record.type, Boolean(record.paid), record.venue);
  const state = readAdminOrderPatch(record.id);
  return sellerVisitFromRecord(record, state);
}

export function resolveVisitForAdminRecord(record, state, workflowSteps = []) {
  if (!isExternalSellerRecord(record)) return null;
  return sellerVisitFromRecord({ ...record, workflowSteps }, state);
}

export function renderSellerLinkCard(
  host,
  visit,
  { pagesPrefix = './', signal, operator = false, invite } = {},
) {
  if (!host) return;
  if (!visit) {
    host.hidden = true;
    host.replaceChildren();
    return;
  }
  host.hidden = false;
  host.className = 'tc-seller-handoff';
  host.replaceChildren();
  const title = document.createElement('h3');
  const note = document.createElement('p');
  const info = document.createElement('small');
  info.textContent = visit.inStore
    ? visit.sellerDelivery
      ? 'Penjual membawa perangkat ke toko Mitra sesuai jadwal yang disepakati.'
      : 'Bawa perangkat dan kelengkapannya ke toko Mitra pilihanmu.'
    : shippingNote;
  title.textContent = visit.blocked ? 'Koordinasi ditunda' : visit.statusLabel;
  note.textContent = visit.scheduleText + ' · ' + visit.location;
  if (!visit.paid || visit.blocked || !visit.accepted || !visit.slot || visit.done || !operator) {
    host.append(title);
    if (visit.paid && !visit.blocked) {
      host.append(note);
      if (visit.accepted)
        host.append(
          createSummaryTile('Petugas', visit.agent.code, visit.agent.name, visit.agent.area),
        );
      if (visit.report) {
        const report = document.createElement('details');
        const label = document.createElement('summary');
        label.textContent = 'Baca laporan inspeksi';
        const text = document.createElement('p');
        text.style.whiteSpace = 'pre-wrap';
        text.textContent = visit.report.text;
        report.append(label, text);
        host.append(report);
      }
      host.append(info);
    }
    return;
  }
  const pass = issuePass(visit);
  if (!pass) {
    note.textContent = 'Undangan tidak tersedia. Periksa waktu pertemuan dan penyimpanan sesi.';
    host.append(note);
    return;
  }
  const relativeHref = pagesPrefix + visit.pagePath + '#' + pass.token;
  const absoluteUrl = new URL(relativeHref, location.href).href;
  const message = sellerShareMessage(visit, absoluteUrl);
  const waHref = sellerWhatsAppUrl(visit, absoluteUrl);

  host.className = 'tc-seller-handoff';
  host.replaceChildren();

  const head = document.createElement('div');
  head.className = 'tc-seller-handoff-head';
  const titleWrap = document.createElement('div');
  const eyebrow = document.createElement('span');
  eyebrow.className = 'tc-seller-handoff-eyebrow';
  eyebrow.textContent = `Penjual di luar platform · ${visit.serviceLabel} · ${visit.orderId}`;
  const heading = document.createElement('h3');
  heading.textContent = visit.sellerDelivery
    ? 'Koordinasi dengan penjual'
    : 'Kirim info agen & jadwal ke penjual';
  const subtitle = document.createElement('p');
  subtitle.textContent =
    'Halaman khusus ini dibuka tanpa akun Toko Cece agar penjual dapat mencocokkan identitas agen dan waktu pertemuan.';
  titleWrap.append(eyebrow, heading, subtitle);

  const badge = document.createElement('span');
  badge.className = 'tc-badge tc-badge--' + visit.statusTone;
  badge.textContent = visit.statusLabel;
  head.append(titleWrap, badge);

  const grid = document.createElement('div');
  grid.className = 'tc-seller-handoff-grid';
  grid.append(
    createSummaryTile(
      visit.sellerDelivery ? 'Toko Mitra' : 'Agen pemeriksa',
      visit.agent.code,
      visit.agent.name,
      `${visit.agent.role} · ${visit.agent.area}`,
    ),
    createSummaryTile(
      visit.sellerDelivery ? 'Jadwal & alamat toko' : 'Jadwal & titik temu',
      'WIB',
      visit.scheduleText,
      [visit.sellerName, visit.location].filter(Boolean).join(' · '),
    ),
  );

  const linkBar = document.createElement('div');
  linkBar.className = 'tc-seller-handoff-linkbar';
  const linkMeta = document.createElement('div');
  const linkCaption = document.createElement('small');
  linkCaption.textContent = 'Halaman penjual terpisah';
  const linkCode = document.createElement('code');
  linkCode.textContent = 'Kode kunjungan ' + pass.code + ' · Tunjukkan saat bertemu';
  linkMeta.append(linkCaption, linkCode);

  const openLink = document.createElement('a');
  openLink.className = 'tc-seller-open-link';
  openLink.href = relativeHref;
  openLink.dataset.sellerPageLink = '';
  openLink.textContent = 'Buka halaman penjual →';
  linkBar.append(linkMeta, openLink);

  const actions = document.createElement('div');
  actions.className = 'tc-seller-handoff-actions';

  const waLink = document.createElement('a');
  waLink.className = 'tc-button tc-button--whatsapp';
  waLink.href = waHref;
  waLink.target = '_blank';
  waLink.rel = 'noopener noreferrer';
  waLink.dataset.sellerWhatsapp = '';
  const waLabel = document.createElement('span');
  waLabel.textContent = 'Siapkan WhatsApp penjual';
  waLink.append(createWhatsAppIcon(), waLabel);
  if (visit.sellerPhone) {
    waLink.title = `Kirim melalui WhatsApp ke ${visit.sellerPhone}`;
  }

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'tc-button tc-button--outline';
  copyBtn.dataset.sellerCopy = '';
  copyBtn.textContent = 'Salin pesan & tautan';

  actions.append(waLink);
  if (visit.sellerDelivery && !visit.sellerReply && invite) {
    const sent = document.createElement('button');
    sent.type = 'button';
    sent.className = 'tc-button tc-button--outline';
    sent.dataset.inviteSeller = '';
    sent.textContent = 'Tandai sudah dikirim (simulasi)';
    sent.addEventListener('click', invite, { signal });
    actions.append(sent);
  }
  actions.append(copyBtn);
  if (navigator.share) {
    const shareBtn = document.createElement('button');
    shareBtn.type = 'button';
    shareBtn.className = 'tc-button tc-button--outline';
    shareBtn.dataset.sellerShare = '';
    shareBtn.textContent = 'Bagikan';
    shareBtn.addEventListener(
      'click',
      async () => {
        try {
          await navigator.share({
            title: `${visit.serviceLabel} · ${visit.orderId} · Toko Cece`,
            text: message,
            url: absoluteUrl,
          });
          status.textContent = 'Tautan penjual siap dikirim melalui aplikasi pesan.';
        } catch (err) {
          status.textContent =
            err?.name === 'AbortError'
              ? 'Berbagi dibatalkan.'
              : 'Tidak dapat membuka menu berbagi. Gunakan tombol salin pesan & tautan.';
        }
      },
      signal ? { signal } : undefined,
    );
    actions.append(shareBtn);
  }

  const status = document.createElement('output');
  status.setAttribute('role', 'status');
  status.dataset.sellerFeedback = '';

  copyBtn.addEventListener(
    'click',
    async () => {
      const ok = await copyText(message);
      status.textContent = ok
        ? 'Pesan WhatsApp beserta tautan kunjungan berhasil disalin.'
        : 'Gagal menyalin otomatis. Buka halaman penjual lalu salin alamatnya.';
    },
    signal ? { signal } : undefined,
  );

  const rotate = document.createElement('button');
  rotate.type = 'button';
  rotate.className = 'tc-button tc-button--ghost';
  rotate.dataset.sellerRotate = '';
  rotate.textContent = 'Ganti tautan';
  let confirmRotate = false;
  rotate.addEventListener(
    'click',
    () => {
      if (!confirmRotate) {
        confirmRotate = true;
        rotate.textContent = 'Konfirmasi ganti tautan?';
        status.textContent =
          'Tautan lama yang sudah dikirim ke penjual tidak akan berlaku lagi. Klik sekali lagi untuk mengganti.';
        return;
      }
      if (!revokePass(visit.orderId)) return;
      renderSellerLinkCard(host, visit, { pagesPrefix, signal, operator, invite });
      const nextOutput = host.querySelector('output');
      if (nextOutput) nextOutput.textContent = 'Tautan lama dibatalkan. Gunakan tautan baru.';
      host.querySelector('[data-seller-rotate]')?.focus({ preventScroll: true });
    },
    signal ? { signal } : undefined,
  );
  actions.append(rotate);
  subtitle.textContent =
    'Simulasi privat · Tautan hanya berfungsi di tab ini hingga 4 jam setelah jadwal. Hubungi penjual dan sepakati pertemuan sebelum melanjutkan.';
  if (visit.sellerDelivery) {
    subtitle.textContent =
      'WhatsApp membuka draf untuk penjual. Tautan simulasi hanya berfungsi di tab ini. Buka halaman penjual untuk mencoba membalas.';
    info.textContent = 'Undangan berlaku hingga 4 jam setelah jadwal atau sampai inspeksi selesai.';
  }
  host.append(head, grid, linkBar, actions, status, info);
}
