import { routeFor, regionalStore } from './regional-directory.js';
import { samples } from '../../accounts/order-samples.mjs';
import { workflows } from '../../administrator/order-actions.mjs';
import { workState } from '../../administrator/order-work.mjs';
import { findOperator } from '../../services/dispatch.mjs';
import { sessionOrderWorkflowSteps } from '../../services/seller-visit.mjs';
import { orderStore } from './order-store.js';

// A payment alone never establishes that a buyer experienced the service.
export function fulfillment(order) {
  if (!order || order.demo || ['cancelled', 'failed'].includes(order.status)) return null;
  const route = routeFor(order);
  const job = route && regionalStore(route.cluster).read().jobs[order.id];
  if (
    job?.done &&
    order.status === 'paid' &&
    !order.items.some(line => !line.service || line.requiresShipping)
  )
    return {
      label: 'Layanan selesai',
      name: order.items.map(item => item.name).join(', '),
      operatorCode: job.worker,
    };
  const sample = sampleOrder(order.id);
  const items = order.items || [];
  const service = items.find(item => ['inspeksi', 'titip-cari'].includes(item.service));
  const type =
    sample?.sourcing || service?.service === 'titip-cari'
      ? 'sourcing'
      : sample?.service || service
        ? 'inspection'
        : 'product';
  const paid = sample?.paid || order.status === 'paid';
  const steps = sample ? workflows[order.id] : sessionOrderWorkflowSteps(type, paid);
  if (!steps?.length) return null;
  const state = orderStore(order, steps.length).read();
  const record = { id: order.id, type, paid, status: sample?.progress[sample.step][0] };
  const work = workState(record, state, steps);
  const delivered = type === 'product' && work.status === 'Paket diterima';
  if (!work.paid || (!delivered && !work.done)) return null;
  return {
    label: delivered ? 'Paket diterima' : work.status,
    name: sample?.name || items.map(item => item.name).join(', '),
    operatorCode:
      type === 'product'
        ? null
        : state.agentCode || service?.booking?.agentCode || sample?.agentCode,
  };
}

export function reviewTargets(order) {
  const result = fulfillment(order);
  if (!result) return [];
  const targets = [
    {
      key: 'order',
      label: 'Pesanan',
      name: result.name,
    },
  ];
  // Only use a documented assignment, never a suggested provider based on location.
  if (result.operatorCode) {
    const operator = findOperator(result.operatorCode);
    if (operator)
      targets.push({
        key: operator.code,
        label: operator.operator === 'mitra' ? 'Mitra' : 'Agen',
        name: operator.name,
      });
  }
  return targets;
}

export function sampleOrder(id) {
  return samples.find(order => order.id === id);
}
