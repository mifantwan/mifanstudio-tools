import {
  bindCancellationFlow,
  bindCartFlow,
  bindCheckoutFlow,
  bindGiftCardFlow,
  bindPaymentOutcomeFlow,
  bindTrackingFlow,
} from './shopping/flows.js';

const mounted = new WeakSet();

const flowHandlers = {
  cart: bindCartFlow,
  checkout: bindCheckoutFlow,
  payment: bindPaymentOutcomeFlow,
  'cancel-order': bindCancellationFlow,
  'order-cancelled': bindPaymentOutcomeFlow,
  'payment-pending': bindPaymentOutcomeFlow,
  'payment-failed': bindPaymentOutcomeFlow,
  'thank-you': bindPaymentOutcomeFlow,
  tracking: bindTrackingFlow,
  'gift-card': bindGiftCardFlow,
};

export default function initShopping(root = document) {
  const page = root.querySelector('[data-flow]');
  if (!page || mounted.has(page)) return () => {};
  const mountFlow = flowHandlers[page.dataset.flow];
  if (!mountFlow) return () => {};
  mounted.add(page);

  const doc = root.ownerDocument || root;
  const controller = new AbortController();
  const { signal } = controller;
  const on = (element, name, handler) => element.addEventListener(name, handler, { signal });
  const progress = root.querySelector('#cart-discount');
  const resync = mountFlow({ page, root, doc, progress, on, signal });

  if (resync) {
    on(window, 'pageshow', event => {
      if (event.persisted) resync();
    });
  }

  return () => {
    controller.abort();
    mounted.delete(page);
  };
}
