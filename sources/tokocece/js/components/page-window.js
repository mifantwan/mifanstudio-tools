// Calculate the visible slice after filtering and sorting.
export function pageWindow(count, requested, size) {
  const pages = Math.max(1, Math.ceil(count / size));
  const page = Number.isInteger(requested) ? Math.min(pages, Math.max(1, requested)) : 1;
  const start = (page - 1) * size;
  return { page, pages, start, end: Math.min(count, start + size) };
}
