import { relatedCategories } from './product-fixtures.mjs';

export function relatedProducts(item, products) {
  const categories = [item.category, ...(relatedCategories[item.category] || [])];
  function rank(product) {
    const index = categories.indexOf(product.category);
    return index < 0 ? categories.length : index;
  }
  return products
    .filter(product => product.slug !== item.slug)
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 6);
}
