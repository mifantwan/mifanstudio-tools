import { pageWindow } from '../components/page-window.js';

// The preview uses local HTML entries. A CMS can render the same links server-side.
function pagination(nav, current, total, filters) {
  nav.hidden = total < 2;
  nav.replaceChildren();
  if (nav.hidden) return;

  function link(number, label, description) {
    const el = document.createElement('a');
    const params = new URLSearchParams();
    if (number > 1) params.set('page', number);
    if (filters.query) params.set('q', filters.query);
    if (filters.category) params.set('kategori', filters.category);
    const basePath = location.pathname.split('/').pop() || './';
    el.href = basePath + (params.size ? '?' + params : '');
    el.textContent = label;
    if (label === '‹' || label === '›') el.rel = number < current ? 'prev' : 'next';
    el.setAttribute('aria-label', description);
    if (number === current) el.setAttribute('aria-current', 'page');
    nav.append(el);
  }
  if (current > 1) link(current - 1, '‹', 'Halaman sebelumnya');
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || Math.abs(i - current) <= 1) link(i, String(i), 'Halaman ' + i);
    else if (i === current - 2 || i === current + 2) nav.append('…');
  }
  if (current < total) link(current + 1, '›', 'Halaman berikutnya');
}

const mounted = new WeakSet();

export default function initJournal(root = document) {
  const page = root.querySelector('.tc-journal');
  if (!page || mounted.has(page)) return () => {};
  mounted.add(page);
  const doc = root.ownerDocument || root;
  const controller = new AbortController();
  const { signal } = controller;
  const find = selector => page.querySelector(selector);
  const search = find('input[type=search]');
  const category = find('select');
  const picks = find('.tc-journal-picks');
  const featured = new Set(
    [...page.querySelectorAll('.tc-journal-picks [data-story]')].map(node => node.dataset.story),
  );
  const heading = find('#journal-title').textContent;
  const reset = find('[data-reset]');
  const size = Number(find('[data-page-size]').dataset.pageSize);
  const stories = [...find('.tc-journal-list').children].map(node => ({
    node,
    topic: node.querySelector('.tc-story-category').textContent,
    title: node.querySelector('h3').textContent.toLowerCase(),
  }));

  function render(number) {
    const selected = category?.value || '';
    const query = search.value.trim().toLowerCase();
    const active = Boolean(query || selected);
    const matches = stories.filter(
      ({ title, topic, node }) =>
        (active || !featured.has(node.dataset.story)) &&
        (!selected || topic === selected) &&
        (title.includes(query) || topic.toLowerCase().includes(query)),
    );
    const count = matches.length;
    const { page: current, pages: total, start, end } = pageWindow(count, number, size);
    // The preview uses one file per archive. Rust can emit this URL in the head.
    const canonical = doc.querySelector('link[rel="canonical"]');
    const social = doc.querySelector('meta[property="og:url"]');
    if (canonical) {
      const url = new URL(canonical.href);
      url.search = current > 1 && !active ? '?page=' + current : '';
      canonical.href = url.href;
      if (social) social.content = url.href;
    }
    const visible = new Set(matches.slice(start, end));
    for (const story of stories) story.node.hidden = !visible.has(story);
    find('output').textContent =
      total > 1 ? start + 1 + '–' + (start + visible.size) + ' dari ' + count : count + ' artikel';
    find('#journal-title').textContent = active ? 'Hasil' : heading;
    const link = find('[data-category-link]');
    if (link) {
      link.hidden = !selected;
      if (selected) link.href = category.selectedOptions[0].dataset.route;
    }
    reset.hidden = !active;
    if (picks) picks.hidden = active || current > 1;
    find('[data-empty]').hidden = count !== 0;
    const supportBlock = find('.tc-journal-support');
    if (supportBlock) supportBlock.hidden = count === 0;
    pagination(find('.tc-pagination'), current, total, {
      query: search.value,
      category: category?.value || '',
    });
  }

  function update() {
    history.replaceState(
      {
        ...history.state,
        journal: { query: search.value, category: category?.value || '', page: 1 },
      },
      '',
    );
    render(1);
    const top = page.getBoundingClientRect().top;
    const header = root.querySelector('.tc-header')?.getBoundingClientRect().bottom ?? 0;
    if (top < header) window.scrollBy({ top: top - header, behavior: 'instant' });
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    const state = history.state?.journal;
    search.value = state?.query ?? params.get('q') ?? '';
    if (category) category.value = state?.category ?? params.get('kategori') ?? '';
    if (category?.selectedIndex < 0) category.selectedIndex = 0;
    render(state?.page || parseInt(params.get('page'), 10) || 1);
  }

  search.addEventListener('input', update, { signal });
  category?.addEventListener('change', update, { signal });
  reset.addEventListener(
    'click',
    () => {
      search.value = '';
      if (category) category.value = '';
      update();
      search.focus({ preventScroll: true });
    },
    { signal },
  );
  window.addEventListener('pageshow', restore, { signal });
  restore();
  return () => {
    controller.abort();
    mounted.delete(page);
  };
}
