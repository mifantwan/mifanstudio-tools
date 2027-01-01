const limit = 5;

// Re-encode a still image for the session preview, without the original file metadata.
async function photoPreview(file) {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') throw new Error();
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    let size = Math.min(1200, Math.max(image.naturalWidth, image.naturalHeight));
    for (;;) {
      const scale = size / Math.max(image.naturalWidth, image.naturalHeight);
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/jpeg', 0.8);
      if (!data.startsWith('data:image/jpeg;base64,')) throw new Error();
      if (data.length < 150000 || size <= 320) return data;
      size = Math.round(size * 0.75);
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function bindReviewPhotos(form, saved) {
  const photos = [...(saved?.photos || [])];
  const host = form.querySelector('.tc-review-photos');
  const list = host.querySelector('ul');
  const picker = host.querySelector('input');
  const add = host.querySelector('button');
  const message = host.querySelector('[role=status]');
  const submit = form.querySelector('[type=submit]');
  function render() {
    host.querySelector('span').textContent = photos.length + ' / ' + limit;
    add.disabled = photos.length === limit;
    list.hidden = photos.length === 0;
    list.replaceChildren(
      ...photos.map((src, index) => {
        const item = document.createElement('li');
        const img = new Image();
        img.src = src;
        img.alt = 'Foto ' + (index + 1);
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'tc-close';
        remove.setAttribute('aria-label', 'Hapus foto ' + (index + 1));
        remove.onclick = () => {
          photos.splice(index, 1);
          render();
          message.textContent = 'Foto dihapus.';
          (list.children[index]?.querySelector('button') || add).focus();
        };
        item.append(img, remove);
        return item;
      }),
    );
  }
  render();
  add.onclick = () => picker.click();
  picker.onchange = async () => {
    const files = Array.from(picker.files);
    picker.value = '';
    if (!files.length) return;
    const room = limit - photos.length;
    submit.disabled = true;
    add.disabled = true;
    list.inert = true;
    message.textContent = 'Menyiapkan foto…';
    let failed = 0;
    for (const file of files) {
      if (photos.length === limit || !form.isConnected) break;
      try {
        photos.push(await photoPreview(file));
      } catch {
        failed++;
      }
    }
    render();
    list.inert = false;
    submit.disabled = false;
    message.textContent = [
      files.length - failed > room ? 'Maksimal 5 foto. Hapus satu untuk menggantinya.' : '',
      failed ? 'Ada foto yang tidak bisa dibuka. Coba JPG, PNG, atau WebP.' : '',
    ]
      .filter(Boolean)
      .join(' ');
    if (add.disabled) list.lastElementChild?.querySelector('button').focus({ preventScroll: true });
  };
  return photos;
}
