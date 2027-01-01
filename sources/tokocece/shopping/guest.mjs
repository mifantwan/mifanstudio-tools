import { regionField } from '../ssr/region-field.mjs';
export const contactField = `<label>Email atau nomor ponsel<input name="contact" type="text" required maxlength="120" autocapitalize="none" placeholder="Email atau 08…"></label>`;
export const addressFields = `<div class="tc-flow-fields">
${regionField()}
<label>Provinsi<input name="province" required autocomplete="address-level1" placeholder="Jawa Timur"></label>
<label>Kecamatan<input name="district" required autocomplete="address-level3" placeholder="Lowokwaru"></label>
<label>Kode pos<input name="postal" inputmode="numeric" required maxlength="5" autocomplete="postal-code" placeholder="65141"></label>
</div><label>Alamat lengkap<textarea name="street" rows="3" required maxlength="180" autocomplete="street-address" placeholder="Jalan, nomor rumah, RT/RW"></textarea></label>`;
