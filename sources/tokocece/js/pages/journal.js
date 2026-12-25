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
    el.href = 'index.html' + (params.size ? '?' + params : '');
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

export default function initJournal(root = document) {
  const page = root.querySelector('.tc-journal');
  if (!page) return;
  const controller = new AbortController();
  const { signal } = controller;
  const find = selector => page.querySelector(selector);
  const search = find('input[type=search]');
  const category = find('select');
  const reset = find('[data-reset]');
  const size = Number(find('[data-page-size]').dataset.pageSize);
  const stories = [...find('.tc-journal-list').children].map(node => ({
    node,
    topic: node.querySelector('.tc-story-category').textContent,
    title: node.querySelector('h3').textContent.toLowerCase(),
  }));

  function render(number) {
    const query = search.value.trim().toLowerCase();
    const active = Boolean(query || category.value);
    const matches = stories.filter(
      ({ title, topic }) =>
        (!category.value || topic === category.value) &&
        (title.includes(query) || topic.toLowerCase().includes(query)),
    );
    const count = matches.length;
    const total = Math.ceil(count / size);
    const current = Math.max(1, Math.min(number, total));
    const start = (current - 1) * size;
    const visible = new Set(matches.slice(start, start + size));
    for (const story of stories) story.node.hidden = !visible.has(story);
    find('output').textContent =
      total > 1 ? start + 1 + '–' + (start + visible.size) + ' dari ' + count : count + ' artikel';
    find('#journal-title').textContent = active ? 'Hasil' : 'Semua artikel';
    reset.hidden = !active;
    find('.tc-journal-picks').hidden = active || current > 1;
    find('[data-empty]').hidden = count !== 0;
    find('.tc-journal-support').hidden = count === 0;
    pagination(find('.tc-pagination'), current, total, {
      query: search.value,
      category: category.value,
    });
  }

  function update() {
    history.replaceState(
      { ...history.state, journal: { query: search.value, category: category.value, page: 1 } },
      '',
    );
    render(1);
    const top = page.getBoundingClientRect().top;
    const header = root.querySelector('.tc-header').getBoundingClientRect().bottom;
    if (top < header) window.scrollBy({ top: top - header, behavior: 'instant' });
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    const state = history.state?.journal;
    search.value = state?.query ?? params.get('q') ?? '';
    category.value = state?.category ?? params.get('kategori') ?? '';
    if (category.selectedIndex < 0) category.selectedIndex = 0;
    render(state?.page || parseInt(params.get('page'), 10) || 1);
  }

  search.addEventListener('input', update, { signal });
  category.addEventListener('change', update, { signal });
  reset.addEventListener(
    'click',
    () => {
      search.value = category.value = '';
      update();
      search.focus({ preventScroll: true });
    },
    { signal },
  );
  window.addEventListener('pageshow', restore, { signal });
  restore();
  return () => controller.abort();
}
