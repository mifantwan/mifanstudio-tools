for (const footer of document.querySelectorAll('.tc-footer')) {
  const groups = footer.querySelectorAll('h2 button');
  footer.classList.add('tc-footer-ready');
  for (const button of groups) {
    button.addEventListener('click', () => {
      const expand = button.getAttribute('aria-expanded') !== 'true';
      for (const group of groups) {
        group.setAttribute('aria-expanded', String(group === button && expand));
      }
    });
  }
}
