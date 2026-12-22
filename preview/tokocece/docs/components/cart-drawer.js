const cartDrawer = document.getElementById('cart-drawer');
const cartTrigger = document.querySelector('[aria-controls="cart-drawer"]');

cartTrigger.addEventListener('click', () => {
  cartDrawer.showModal();
  cartTrigger.setAttribute('aria-expanded', 'true');
});

cartDrawer.addEventListener('click', event => {
  const outside = event.target === cartDrawer && event.clientX < cartDrawer.getBoundingClientRect().left;
  if (outside || event.target.closest('[data-cart-close]')) cartDrawer.close();
});

cartDrawer.addEventListener('close', () => {
  cartTrigger.setAttribute('aria-expanded', 'false');
});
