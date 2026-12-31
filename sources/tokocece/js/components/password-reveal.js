export function resetPasswordReveals(scope) {
  for (const button of scope.querySelectorAll('[data-reveal]')) {
    const input = button.previousElementSibling;
    if (!input) continue;
    input.type = 'password';
    input.removeAttribute('data-reveal-active');
    button.textContent = 'Lihat';
    button.setAttribute('aria-label', 'Tampilkan kata sandi');
    button.setAttribute('aria-pressed', 'false');
  }
}

export function bindPasswordReveals(scope, signal) {
  for (const button of scope.querySelectorAll('[data-reveal]')) {
    const input = button.previousElementSibling;
    if (!input) continue;
    button.hidden = false;
    button.addEventListener(
      'click',
      () => {
        const reveal = input.type === 'password';
        input.type = reveal ? 'text' : 'password';
        if (reveal) input.setAttribute('data-reveal-active', '');
        else input.removeAttribute('data-reveal-active');
        button.textContent = reveal ? 'Tutup' : 'Lihat';
        button.setAttribute(
          'aria-label',
          reveal ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi',
        );
        button.setAttribute('aria-pressed', String(reveal));
      },
      { signal },
    );
  }
}
