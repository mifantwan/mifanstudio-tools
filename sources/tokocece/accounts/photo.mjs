export const avatar = '<span class="tc-avatar" data-avatar aria-hidden="true">AP</span>';

export const photoField = `<section class="tc-profile-photo" aria-labelledby="photo-heading">
 ${avatar}
 <div><h2 id="photo-heading">Foto profil</h2><small>Untuk semua peran</small></div>
 <button type="button" class="tc-button tc-button--outline" aria-haspopup="dialog" aria-controls="photo-editor" aria-expanded="false">Ganti foto</button>
</section>`;

export const photoEditor = `<dialog class="tc-dialog tc-photo-editor" id="photo-editor" aria-labelledby="photo-title">
 <div class="tc-dialog-top"><h2 id="photo-title">Ganti foto profil</h2>
 <button type="button" class="tc-close" data-dialog-close aria-label="Tutup pengaturan foto">×</button></div>
 <div class="tc-photo-body">
   <span class="tc-avatar" data-photo-preview aria-label="Pratinjau foto profil" role="img">AP</span>
   <div class="tc-photo-picker">
     <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Pilih foto" aria-describedby="photo-guide" hidden>
     <button type="button" class="tc-button tc-button--outline" data-photo-pick>Pilih foto</button>
     <button type="button" data-photo-remove hidden>Hapus foto</button>
   </div>
   <small id="photo-guide">JPG, PNG, atau WebP hingga 5 MB. Foto dipotong menjadi lingkaran dari bagian tengah.</small>
   <div class="tc-photo-progress" hidden>
     <progress aria-label="Progres unggahan foto" max="100" value="0"></progress><span></span>
   </div>
   <p role="status"></p><p role="alert"></p>
   <div class="tc-photo-actions">
    <button type="button" class="tc-button tc-button--outline" data-dialog-close>Batal</button>
    <button type="button" class="tc-button tc-button--primary" data-photo-save disabled>Simpan foto</button>
   </div>
 </div>
</dialog>`;
