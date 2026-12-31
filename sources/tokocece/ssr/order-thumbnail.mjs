export function orderThumbnail(order, assets = '../../assets/') {
  if (!order.service) return '<span class="tc-product-placeholder" aria-hidden="true"></span>';
  return `<img class="tc-icon" src="${assets}images/icons/${order.icon}.svg" alt="">`;
}

// Work orders use the same media slot as the buyer's order history.
export function workThumbnail(order) {
  const icon =
    { inspection: 'shield', sourcing: 'search', purchase: 'cart' }[order.type] ||
    (order.assembly ? 'desktop' : '');
  return orderThumbnail({ service: Boolean(icon), icon }, '../../../assets/');
}
