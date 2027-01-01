import {renderBreadcrumbs} from '../ssr/format.mjs';
export const modules=[
 ['index','Ringkasan','grid'],['regions','Wilayah','pin'],['team','Tim','shield'],['orders','Pesanan','box'],['payments','Pembayaran','payment'],['notifications','Notifikasi','bell'],['profile','Profil','user']
].map(([key,label,icon])=>({key,label,icon,title:label+' · Partner Wilayah'}));
export function regionalMain(item){
 return `<div class="tc-member-overview tc-work-home" data-regional="${item.key}">
 ${renderBreadcrumbs([['Partner Wilayah','index.html'],[item.label]])}
 <div data-regional-view></div>
 <p role="status" class="tc-regional-status"></p>
 </div>`;
}
