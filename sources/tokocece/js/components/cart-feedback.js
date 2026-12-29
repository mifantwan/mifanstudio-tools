// Preview latency. Replace the first timer with the cart request in the CMS.
const waitMs = 650;
const confirmationMs = 400;

export default function bindCartFeedback(signal) {
  let pending = false;
  return function submit(button, commit, reveal) {
    if (pending) return;
    pending = true;
    const form = button.form;
    const controls = form
      ? form.querySelectorAll('[data-add-product], [data-buy-now], button[type="submit"]')
      : [button];
    const status = document.createElement('span');
    status.className = 'tc-cart-status';
    status.setAttribute('role', 'status');
    (form || button.parentElement).append(status);
    for (const control of controls) control.setAttribute('aria-disabled', 'true');
    button.setAttribute('aria-busy', 'true');
    button.dataset.cartState = 'pending';
    status.textContent = 'Menambahkan ke keranjang…';

    function reset() {
      clearTimeout(timer);
      window.removeEventListener('pagehide', reset);
      signal.removeEventListener('abort', reset);
      for (const control of controls) control.removeAttribute('aria-disabled');
      button.removeAttribute('aria-busy');
      delete button.dataset.cartState;
      status.remove();
      pending = false;
    }

    let timer = setTimeout(() => {
      if (!button.isConnected) return reset();
      try {
        commit();
      } catch (error) {
        reset();
        throw error;
      }
      button.removeAttribute('aria-busy');
      button.dataset.cartState = 'success';
      status.textContent = 'Berhasil ditambahkan ke keranjang.';
      timer = setTimeout(() => {
        reset();
        reveal();
      }, confirmationMs);
    }, waitMs);
    window.addEventListener('pagehide', reset);
    signal.addEventListener('abort', reset, { once: true });
  };
}
