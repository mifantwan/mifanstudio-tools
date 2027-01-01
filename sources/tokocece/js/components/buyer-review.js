import openDialog from './open-dialog.js';
import { bindReviewPhotos } from './review-photos.js';
import { createJsonStorage } from './storage.js';
import { owner } from './role-applications.js';
import { reviewTargets } from './review-targets.js';
import { assetIcon } from './asset-icon.js';

const ratings = ['Sangat buruk', 'Buruk', 'Cukup', 'Baik', 'Sangat baik'];

function compose(order, target, store, saved, onSave) {
  const dialog = document.createElement('dialog');
  dialog.className = 'tc-dialog tc-review-editor';
  dialog.setAttribute('aria-labelledby', 'review-heading');
  dialog.innerHTML = `<form>
    <header><h2 id="review-heading"></h2><button type="button" class="tc-close" aria-label="Tutup"></button></header>
    <div class="tc-review-subject"><strong></strong><small></small></div>
    <fieldset><legend>Bagaimana pengalamanmu?</legend>
      <div class="tc-review-rating">${ratings
        .map(
          (text, i) => `<label>
        <input type="radio" name="rating" value="${i + 1}" aria-label="${i + 1} bintang · ${text}" required>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3 6.4 7 1-5.1 5 1.2 7L12 18l-6.1 3.4 1.2-7L2 9.4l7-1Z"/></svg>
      </label>`,
        )
        .join('')}</div>
      <output></output>
    </fieldset>
    <label class="tc-review-comment">Ceritakan pengalamanmu (opsional)
      <textarea name="comment" maxlength="800" rows="3"></textarea>
    </label>
    <div class="tc-review-photos">
      <button type="button" class="tc-button tc-button--outline">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 6h3l2-3h6l2 3h3q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2Z"/><circle cx="12" cy="13" r="4"/>
        </svg>
        Tambah foto <span></span>
      </button>
      <input hidden type="file" multiple accept="image/*" aria-label="Pilih hingga 5 foto">
      <ul aria-label="Foto ulasan" hidden></ul>
      <small role="status"></small>
    </div>
    <small>Pratinjau · Ulasan hanya disimpan di sesi ini dan tidak dipublikasikan.</small>
    <div role="alert" hidden></div>
    <button type="submit" class="tc-button tc-button--primary"></button>
  </form>`;
  const form = dialog.querySelector('form');
  const title = target.label.toLowerCase();
  form.querySelector('h2').textContent = (saved ? 'Edit ulasan ' : 'Ulas ') + title;
  form.querySelector('strong').textContent = target.name;
  form.querySelector('.tc-review-subject small').textContent = order.id;
  const comment = form.elements.comment;
  comment.placeholder =
    target.key === 'order'
      ? 'Apa yang sesuai atau berbeda dari harapanmu?'
      : 'Bagaimana komunikasi dan pelayanannya?';
  comment.value = saved?.comment || '';
  form.querySelector('[type=submit]').textContent = saved ? 'Simpan perubahan' : 'Simpan ulasan';
  const photos = bindReviewPhotos(form, saved);
  const group = form.elements.rating;
  if (saved) group.value = String(saved.score);
  function paint() {
    form.querySelector('output').textContent =
      ratings[Number(group.value) - 1] || 'Pilih 1–5 bintang';
    for (const radio of group)
      radio.parentElement.classList.toggle('is-rated', +radio.value <= +group.value);
  }
  paint();
  form.addEventListener('change', paint);
  form.querySelector('.tc-close').onclick = () => dialog.close();
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  form.onsubmit = event => {
    event.preventDefault();
    if (form.querySelector('[type=submit]').disabled) return;
    const value = { score: Number(group.value), comment: comment.value.trim(), photos };
    const error = form.querySelector('[role=alert]');
    if (!reviewTargets(order).some(item => item.key === target.key)) {
      error.textContent = 'Status pesanan berubah. Buka kembali pesanan ini.';
    } else if (!store.write(value)) {
      error.textContent = 'Ulasan belum tersimpan. Kurangi foto atau periksa penyimpanan browser.';
    } else {
      dialog.close();
      onSave(value);
      return;
    }
    error.hidden = false;
  };
  document.body.append(dialog);
  openDialog(dialog);
}

export function mountBuyerReviews(host, order) {
  host.querySelector('.tc-buyer-reviews')?.remove();
  const targets = reviewTargets(order);
  if (!targets.length) return;
  const actions = document.createElement('div');
  actions.className = 'tc-buyer-reviews';
  const feedback = document.createElement('span');
  feedback.setAttribute('role', 'status');
  for (const target of targets) {
    const key = JSON.stringify([order.created || order.owner || owner(), order.id, target.key]);
    const store = createJsonStorage(
      'tc.review.v1.' + key,
      () => null,
      'sessionStorage',
      v =>
        Number.isInteger(v?.score) &&
        v.score >= 1 &&
        v.score <= 5 &&
        typeof v.comment === 'string' &&
        (!v.photos ||
          (Array.isArray(v.photos) &&
            v.photos.length <= 5 &&
            v.photos.every(
              src => typeof src === 'string' && src.startsWith('data:image/jpeg;base64,'),
            ))),
    );
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tc-button tc-button--outline';
    button.innerHTML = assetIcon('star', host) + '<span></span>';
    button.setAttribute('aria-haspopup', 'dialog');
    function update(value) {
      const text = value
        ? value.score + '/5 · Edit ulasan ' + target.label.toLowerCase()
        : target.key === 'order'
          ? targets.length > 1
            ? 'Ulas pesanan'
            : 'Tulis ulasan'
          : 'Nilai ' + target.label;
      button.querySelector('span').textContent = text;
      button.setAttribute('aria-label', text + ' · ' + target.name + ' · ' + order.id);
    }
    update(store.read());
    button.onclick = () =>
      compose(order, target, store, store.read(), value => {
        update(value);
        feedback.textContent = 'Ulasan ' + target.label.toLowerCase() + ' tersimpan.';
        button.focus({ preventScroll: true });
      });
    actions.append(button);
  }
  actions.append(feedback);
  const anchor = host.querySelector('.tc-order-tabs, [data-receipt]');
  if (anchor) anchor.after(actions);
  else host.append(actions);
}
