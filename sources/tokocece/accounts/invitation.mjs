import { account } from './components.mjs';

const messages = {
  wishlist: [
    'Temukan lagi favoritmu',
    'Kelola favorit, perbandingan, dan pesananmu di satu tempat.',
    'favorite',
  ],
  compare: [
    'Masih memilih perangkat?',
    'Buka kembali pilihanmu dari menu Bandingkan saat siap membeli.',
    'compare',
  ],
  orders: [
    'Pantau pesanan dari akunmu',
    'Temukan nomor pesanan, jadwal layanan, dan bantuan retur di satu tempat.',
    'box',
  ],
};

export function invitation(target) {
  const [title, copy, icon] = messages[target];
  return `<aside class="tc-join" data-join="${target}" hidden>
    <img class="tc-icon" src="../../assets/images/icons/${icon}.svg" alt="">
    <div><strong>${title}</strong><p>${copy}</p></div>
    <div class="tc-join-actions"><a class="tc-button tc-button--primary" href="${account('signup')}?next=${target}">Buat akun</a>
    <a href="${account('login')}?next=${target}">Masuk</a></div>
  </aside>`;
}
export function savedPrompt() {
  return `<p class="tc-join-inline" data-join="wishlist" hidden>Temukan lagi produk ini di akunmu. <a href="${account('signup')}?next=wishlist">Buat akun →</a></p>`;
}
