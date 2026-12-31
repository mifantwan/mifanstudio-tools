import { formatRupiah } from '../components/amount.js';
import { showDetails } from '../components/details.js';
import bindMobileDisclosures from '../components/mobile-disclosures.js';
import { composeHardwareSpec, formatVariantLabel, productInfo } from '../../product-info.mjs';

const mounted = new WeakSet();

export default function initProduct(root = document) {
  const page = root.querySelector('.tc-detail');
  if (!page || mounted.has(page)) return () => {};
  mounted.add(page);

  const doc = root.ownerDocument || root;
  const find = selector => page.querySelector(selector);
  const controller = new AbortController();
  bindMobileDisclosures(find('.tc-product-overview'), controller.signal);
  const listen = (el, type, fn) => el.addEventListener(type, fn, { signal: controller.signal });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function highlight(element) {
    if (reducedMotion.matches) return;
    element.classList.add('tc-value-change');
    for (const motion of element.getAnimations()) {
      if (motion.animationName === 'tc-value-enter') motion.currentTime = 0;
    }
  }

  listen(page, 'animationend', event => {
    if (event.animationName === 'tc-value-enter') event.target.classList.remove('tc-value-change');
  });

  const item = JSON.parse(find('[data-product-config]').textContent);
  // Preserve bookmarked links from the original single-product preview.
  const legacy = new URLSearchParams(location.search).get('produk');
  if (legacy && item.aliases?.includes(legacy)) {
    location.replace('products/' + legacy + '.html' + location.hash);
    return () => controller.abort();
  }
  const list = find('[data-specs]');
  function renderConfiguration({ spec, description, specs }) {
    find('[data-spec]').textContent = spec;
    find('[data-description]').textContent = description;
    showDetails(list, specs);
  }

  const form = find('form');
  let quantity = 1;
  let selection;
  const delivery = find('.tc-delivery, #delivery');
  const bar = find('.tc-buy-bar');
  const variants = find('.tc-variants');
  const hardware = form.elements.namedItem('options[ram]');
  const allowRecurring = Boolean(delivery);

  function update() {
    const display = find('[data-display]')?.textContent || '';
    if (hardware) {
      const nextHardware = composeHardwareSpec(form, display);
      if (nextHardware && nextHardware.spec !== find('[data-spec]').textContent) {
        renderConfiguration({
          spec: nextHardware.spec,
          ...productInfo({ ...item, ...nextHardware }),
        });
      }
    }
    const recurring = allowRecurring && form.elements.purchase?.value === 'repeat';
    if (delivery) delivery.disabled = delivery.hidden = !recurring;
    const interval = delivery?.querySelector(':checked')?.parentElement?.textContent || '';
    const schedule = recurring ? 'Setiap ' + interval : 'Sekali beli';
    const selected = [...variants.querySelectorAll(':checked')];
    const extrasInputs = [...variants.querySelectorAll('.tc-buy-extras :checked')];
    const extrasCost = extrasInputs.reduce(
      (sum, option) => sum + Number(option.dataset.extra || 0),
      0,
    );
    const extrasSummary = find('[data-extras-summary]');
    if (extrasSummary) {
      extrasSummary.textContent = extrasCost
        ? 'Dipilih · +' + formatRupiah(extrasCost)
        : 'Standar (+Rp 0)';
    }
    const price =
      item.price + selected.reduce((sum, option) => sum + Number(option.dataset.extra || 0), 0);
    const total = formatRupiah(price * quantity);
    find('[data-old]').hidden = price !== item.price;
    const unit = find('[data-price]');
    const formattedUnit = formatRupiah(price);
    if (unit.textContent && unit.textContent !== formattedUnit) highlight(unit);
    unit.textContent = formattedUnit;
    find('.tc-quantity output').textContent = quantity;
    find('[data-delta="-1"]').disabled = quantity === 1;
    find('[data-period]').textContent = recurring ? 'Total per pengiriman' : 'Total';
    const totalNode = find('[data-total]');
    if (totalNode.textContent && totalNode.textContent !== total) {
      highlight(totalNode);
      highlight(find('[data-bar-total]'));
    }
    totalNode.textContent = total;
    const renewal = find('[data-renewal]');
    if (renewal) {
      renewal.textContent = recurring
        ? total + ' ditagih otomatis setiap ' + interval + ' hingga langganan dibatalkan.'
        : '';
    }
    const primaryBtn = find('.tc-detail-actions .tc-button--primary');
    if (primaryBtn) primaryBtn.textContent = recurring ? 'Berlangganan' : 'Beli sekarang';
    find('[data-summary]').textContent = selected
      .map(input => formatVariantLabel(input, { display }))
      .join(' · ');
    selection = {
      name: item.title,
      slug: form.querySelector('[data-list-action="favorite"]')?.dataset.item,
      quantity,
      price,
      plan: schedule,
      recurring,
      requiresShipping: true,
      spec: find('[data-summary]').textContent,
    };
    find('[data-bar-total]').textContent = total;
    find('[data-bar-plan]').textContent = quantity + ' unit · ' + schedule;
  }

  listen(form, 'change', update);
  for (const button of form.querySelectorAll('[data-add-product], [data-buy-now]')) {
    listen(button, 'click', () => {
      const buyNow = button.hasAttribute('data-buy-now');
      button.dispatchEvent(
        new CustomEvent('tc:add-to-cart', {
          bubbles: true,
          detail: buyNow ? { buyNow: true, item: { ...selection } } : { ...selection },
        }),
      );
    });
  }
  page.querySelectorAll('[data-delta]').forEach(btn =>
    listen(btn, 'click', () => {
      quantity = Math.max(1, quantity + Number(btn.dataset.delta));
      update();
    }),
  );
  update();

  const header = root.querySelector('.tc-header');
  const crumbs = page.querySelector('.tc-crumbs');
  const stickyBottom = () =>
    Math.max(
      header?.getBoundingClientRect().bottom ?? 0,
      crumbs?.getBoundingClientRect().bottom ?? 0,
    );
  const submit = find('.tc-detail-actions .tc-button--primary');
  const plan = find('.tc-plan');
  const edit = find('[data-edit]');
  const viewport = window.visualViewport;

  function syncBar() {
    const bounds = submit.getBoundingClientRect();
    const top = viewport?.offsetTop ?? 0;
    const bottom = top + (viewport?.height ?? window.innerHeight);
    const headerBottom = stickyBottom();
    const below = bounds.top >= bottom;
    const above = bounds.bottom <= Math.max(top, headerBottom);
    const visible = below || above;
    if (bar.inert === visible) {
      bar.inert = !visible;
      doc.body?.classList.toggle('tc-bar-visible', visible);
    }
    if (visible) {
      const label = below ? 'Ke pembelian' : 'Ubah pilihan';
      if (edit.textContent !== label) edit.textContent = label;
    }
  }

  listen(edit, 'click', () => {
    const headerBottom = stickyBottom();
    const target =
      submit.getBoundingClientRect().top > headerBottom
        ? plan && !plan.hidden
          ? plan
          : submit
        : variants;
    (target.querySelector?.(':checked') || target).focus({ preventScroll: true });
    target.scrollIntoView({
      block: target === variants ? 'start' : 'center',
      behavior: reducedMotion.matches ? 'instant' : 'smooth',
    });
  });
  for (const source of [window, viewport].filter(Boolean)) {
    listen(source, 'scroll', syncBar);
    listen(source, 'resize', syncBar);
  }
  const observer = new ResizeObserver(() => {
    doc.documentElement?.style.setProperty('--tc-bar-height', bar.offsetHeight + 'px');
    syncBar();
  });
  [bar, header, crumbs, form, submit, page].filter(Boolean).forEach(el => observer.observe(el));
  syncBar();

  const popup = find('dialog');
  const [main, large] = [...page.querySelectorAll('.tc-gallery')].map(gallery => {
    const track = gallery.querySelector('.tc-slides');
    const thumbs = [...gallery.querySelectorAll('[data-photo]')];
    const index = () => Math.round(track.scrollLeft / track.clientWidth);
    function show(n, behavior) {
      const target = (n + thumbs.length) % thumbs.length;
      track.scrollTo({
        left: target * track.clientWidth,
        behavior: behavior || (reducedMotion.matches ? 'instant' : 'smooth'),
      });
    }
    function mark(active) {
      thumbs.forEach((btn, i) => {
        btn.setAttribute('aria-pressed', String(i === active));
        const slide = track.children[i];
        if (slide?.matches('button')) slide.tabIndex = i === active ? 0 : -1;
      });
      gallery.querySelector('output').textContent = active + 1 + ' / ' + thumbs.length;
    }
    listen(track, 'scroll', () => {
      if (track.clientWidth) mark(index());
    });
    function setGroup(group, description) {
      gallery.querySelector('[data-photo-group]').textContent = 'Varian ' + group;
      thumbs.forEach((thumb, i) => {
        const slide = track.children[i];
        const id = item.slug + '-' + group + '-' + (i + 1);
        slide.dataset.imageId = thumb.dataset.imageId = id;
        const label = 'foto ' + (i + 1) + ', ' + description;
        slide.setAttribute('aria-label', (slide.matches('button') ? 'Perbesar ' : '') + label);
        thumb.setAttribute('aria-label', 'Lihat ' + label);
      });
      show(0, 'instant');
      mark(0);
    }
    thumbs.forEach((btn, i) => listen(btn, 'click', () => show(i)));
    gallery
      .querySelectorAll('[data-step]')
      .forEach(btn => listen(btn, 'click', () => show(index() + Number(btn.dataset.step))));
    listen(gallery.closest('dialog') || gallery, 'keydown', event => {
      if (['ArrowRight', 'ArrowLeft'].includes(event.key)) {
        event.preventDefault();
        show(index() + (event.key === 'ArrowRight' ? 1 : -1));
      }
    });
    return { show, setGroup };
  });

  // Number the combinations in form order and materialize only the active slides.
  const groups = [...variants.querySelectorAll('fieldset')].map(field => [
    ...field.querySelectorAll('input'),
  ]);
  function syncPhotos() {
    const selected = groups.map(options => options.find(input => input.checked));
    const offset = groups.reduce(
      (n, options, i) => n * options.length + options.indexOf(selected[i]),
      0,
    );
    const group = String(offset + 1).padStart(3, '0');
    const description = selected.map(input => input.value).join(', ');
    main.setGroup(group, description);
    large.setGroup(group, description);
  }
  syncPhotos();
  listen(variants, 'change', () => {
    syncPhotos();
    highlight(find('.tc-slides'));
  });
  page
    .querySelectorAll('.tc-slides button')
    .forEach((btn, i) =>
      listen(btn, 'click', () => requestAnimationFrame(() => large.show(i, 'instant'))),
    );
  listen(popup, 'close', () => {
    const activeThumb = popup.querySelector('[aria-pressed=true]');
    if (activeThumb) main.show(Number(activeThumb.dataset.photo), 'instant');
  });

  return () => {
    observer.disconnect();
    controller.abort();
    doc.body?.classList.remove('tc-bar-visible');
    doc.documentElement?.style.removeProperty('--tc-bar-height');
    mounted.delete(page);
  };
}
