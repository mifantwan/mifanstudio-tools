export const limits = {Low:5,Medium:4,High:3,Exclusive:2};
export const tiers = {
 'Kota Malang':'Medium','Kota Batu':'Low','Kabupaten Malang':'High','Kota Surabaya':'Exclusive',
 'Kabupaten Sidoarjo':'Medium','Kota Blitar':'Low','Kota Kediri':'Low','Kota Pasuruan':'Low',
};
export const capacity = areas => Math.min(5,...areas.map(area=>limits[tiers[area]] ?? 2));
export function registration(areas,area,claimed){
 const limit=capacity([...areas,area]);
 if(!Object.hasOwn(tiers,area)||claimed.includes(area)) return 'Wilayah tidak tersedia.';
 if(areas.length>=limit)return 'Melebihi batas '+limit+' wilayah.';
 return '';
}
export function serviceArea(order){
 const lines=order?.items?.filter(line=>line.booking || line.service || line.prepaidService) || [];
 const areas=new Set(lines.map(line=>line.booking?.area || line.area || order.address?.city));
 return areas.size===1 ? [...areas][0] || '' : '';
}
export const notices = {orders:'Pesanan layanan',payments:'Pembayaran',team:'Wilayah dan tim'};
export const channels=['Email','WhatsApp'];
