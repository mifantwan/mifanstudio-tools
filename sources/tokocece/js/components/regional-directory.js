import {createJsonStorage} from './storage.js';
import {owner,approvedApplication} from './role-applications.js';
import {registration,serviceArea} from '../../regional/policy.mjs';

const demo='PW-01';
const directory=createJsonStorage('tokocece.regional.directory.v1',()=>[
 {area:'Kota Malang',cluster:demo},{area:'Kota Batu',cluster:demo}
]);
export const clusterId=()=>approvedApplication('partner')?.id ||
 (['ayu@example.com','partner@contoh.com'].includes(owner())?demo:'');
export const assignments=()=>directory.read();
export function register(area){
 const rows=assignments(),cluster=clusterId();
 const error=registration(rows.filter(r=>r.cluster===cluster).map(r=>r.area),area,rows.map(r=>r.area));
 if(!cluster||error)throw Error(error||'Akses ditolak.');
 directory.write([...rows,{area,cluster}],{throwOnError:true});
}
export const routeFor=order=>assignments().find(row=>row.area===serviceArea(order));
export const regionalStore=cluster=>createJsonStorage('tokocece.regional.'+cluster+'.v1',()=>({
 profile:{name:cluster===demo?'Ayu Pratiwi':'',phone:'',email:'',direct:false},
 paused:[],jobs:{},alerts:[],history:[]
}));
export function onDuty(area,code){
 const row=assignments().find(r=>r.area===area);
 return !row||!regionalStore(row.cluster).read().paused.includes(area+'/'+code);
}
