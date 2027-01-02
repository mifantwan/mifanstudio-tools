import { focusActivityDestination } from '../components/activity-destination.js';
import { showPopup } from '../components/dashboard-popup.js';
import { icon } from '../../ssr/workspace.mjs';
import { escapeHtml as esc } from '../../ssr/format.mjs';
import { clearClientSession, serviceReady } from '../components/client-session.js';
import { resolveAssetsPrefix } from '../components/asset-icon.js';
import { bindPayments } from './admin-payments.js';
import { bindSearchSelect } from '../components/search-select.js';
import { bindDashboardFocus } from '../sections/admin-focus.js';
import { bindReviews, renderReviewsSection } from '../sections/work-review.js';
import { bindOverview } from './admin-overview.js';
import { bindInspectionSwitch } from './inspection-switch.js';
import { activeConnection, connectionLabel } from '../components/regional-connections.js';
import { activeRole, currentRole } from '../components/account-view.js';
import {
  demoLogin,
  identity,
  owner,
  permittedRoles,
  rememberWork,
} from '../components/role-applications.js';
import { bindPartnerMenu } from '../sections/partner-menu.js';
import { mountWorkDeletionPanel } from '../components/deletion-widget.js';
import { latestDeletionRequest } from '../components/account-deletion.js';
import { bindWorkSwitcher } from '../sections/work-switcher.js';
import { clusterId, directPartner } from '../components/regional-directory.js';
import { updateWorkspace, workspace } from '../components/regional-work.js';
import { buildRegionalLedgerCsv } from '../components/regional-operations.js';
import { bindVerification } from './payment-verification.js';
import { totals } from './regional/dom.js';
import { overviewView } from './regional/overview.js';
import { regionsView, updateRegionConsequence } from './regional/regions-view.js';
import { teamView } from './regional/team-view.js';
import {
  filterRegionalOrders,
  formatOrderCountStatus,
  ordersView,
  renderOrderCards,
} from './regional/orders-view.js';
import { paymentsView } from './regional/payments-view.js';
import { notificationsView } from './regional/notifications-view.js';
import { bindPartnerSecurity, profileView } from './regional/profile-view.js';

// Open/Closed declarative Partner workspace view registry.
const viewRegistry = Object.freeze({
  index: (work, _query, assetsPrefix) => (work.tab ? '' : overviewView(work, assetsPrefix)),
  regions: (work, _query, assetsPrefix) => regionsView(work, assetsPrefix),
  team: work => teamView(work),
  orders: (work, query, assetsPrefix) => ordersView(work, query, assetsPrefix),
  payments: (work, _query, assetsPrefix) => paymentsView(work, assetsPrefix),
  notifications: (work, _query, assetsPrefix) => notificationsView(work, assetsPrefix),
  profile: work => profileView(work),
});

const mounted = new WeakSet();

const PARTNER_EXTRA_FILES = Object.freeze({
  brand: '../administrator/mitra-store.html',
  account: '../administrator/mitra-profile.html',
  security: '../administrator/mitra-security.html',
});

function renderPartnerQuickTabs(shell, key) {
  if (key === 'index') return '';
  const section = shell.querySelector(`.tc-admin-shortcuts [data-section="${key}"]`);
  if (!section || section.children.length < 2) return '';
  const moduleLabel =
    shell.querySelector(`.tc-admin-sidebar [data-item="${key}"]`)?.dataset.heading || 'Menu';
  const links = Array.from(section.children)
    .map(btn => {
      const viewKey = btn.dataset.view || '0';
      const current = btn.getAttribute('aria-pressed') === 'true';
      const text = btn.querySelector('span')?.textContent || btn.title || '';
      const imgSrc = btn.querySelector('img')?.getAttribute('src') || '';
      const href =
        key === 'buyer'
          ? './' +
            (['buyer', 'expenses', 'wishlist', 'compare', 'addresses'][Number(viewKey)] ||
              'buyer') +
            '.html'
          : PARTNER_EXTRA_FILES[viewKey] ||
            './' +
              key +
              '.html' +
              (btn.hasAttribute('data-overview') || viewKey === '0' ? '' : '?view=' + viewKey);
      return `<a href="${esc(href)}"${current ? ' aria-current="page"' : ''}>${imgSrc ? `<img class="tc-icon" width="18" height="18" alt="" src="${esc(imgSrc)}">` : ''}<span>${esc(text)}</span></a>`;
    })
    .join('');
  return `<nav class="tc-agen-quicktabs" aria-label="${esc('Menu cepat ' + moduleLabel)}">${links}</nav>`;
}

function syncBreadcrumbs(page, key, tab, label) {
  const list = page.querySelector('.tc-crumbs ol');
  if (!list) return;
  if (key === 'index' && tab) {
    list.innerHTML = `<li><a href="index.html">Dasbor</a></li><li><a href="index.html">Ringkasan</a></li><li aria-current="page">${esc(label)}</li>`;
  } else if (key === 'index') {
    list.innerHTML =
      '<li><a href="index.html">Dasbor</a></li><li aria-current="page">Ringkasan Partner Wilayah</li>';
  } else if (tab) {
    const parentLabel = list.children[1]?.dataset.rootLabel || list.children[1]?.textContent || '';
    list.innerHTML = `<li><a href="index.html">Dasbor</a></li><li data-root-label="${esc(parentLabel)}"><a href="${esc(key)}.html">${esc(parentLabel)}</a></li><li aria-current="page">${esc(label)}</li>`;
  }
}

function requestInlineConfirmation(formEl, submitter, promptText) {
  if (formEl.dataset.confirmedAction === promptText) {
    delete formEl.dataset.confirmedAction;
    return true;
  }
  formEl.querySelector('[data-inline-confirm]')?.remove();
  const box = document.createElement('div');
  box.dataset.inlineConfirm = '';
  box.className = 'tc-regional-confirm';
  box.setAttribute('role', 'alert');
  box.innerHTML = `<strong>${esc(promptText)}</strong>
    <div class="tc-regional-actions">
      <button type="button" class="tc-button tc-button--primary" data-confirm-proceed>Ya, lanjutkan</button>
      <button type="button" class="tc-button tc-button--outline" data-confirm-cancel>Batal</button>
    </div>`;
  formEl.append(box);
  const proceedBtn = box.querySelector('[data-confirm-proceed]');
  const cancelBtn = box.querySelector('[data-confirm-cancel]');
  proceedBtn.addEventListener(
    'click',
    () => {
      formEl.dataset.confirmedAction = promptText;
      box.remove();
      if (submitter && formEl.contains(submitter)) formEl.requestSubmit(submitter);
      else formEl.requestSubmit();
    },
    { once: true },
  );
  cancelBtn.addEventListener(
    'click',
    () => {
      delete formEl.dataset.confirmedAction;
      box.remove();
      submitter?.focus();
    },
    { once: true },
  );
  proceedBtn.focus();
  return false;
}

export default function initRegional(root = document) {
  const page = root.querySelector('[data-regional]');
  if (!page || mounted.has(page)) return () => {};
  const shell = page.closest('.tc-admin');
  if (!shell) return () => {};

  const currentCluster = clusterId();
  const allowed = permittedRoles();
  if (!currentCluster || allowed?.has('partner') === false) {
    location.replace('../accounts/client-connect.html');
    return () => {};
  }
  if (!serviceReady(currentCluster)) {
    activeRole.write('');
    location.replace('../accounts/client-offline.html');
    return () => {};
  }

  mounted.add(page);
  activeRole.write('partner');
  rememberWork('partner');
  const controller = new AbortController();
  const { signal } = controller;
  const assetsPrefix = resolveAssetsPrefix(shell);

  const key = page.dataset.regional;
  bindWorkSwitcher(shell, 'partner', signal);
  bindDashboardFocus(shell, signal);
  window.addEventListener(
    'pageshow',
    event => {
      if (event.persisted || !serviceReady(currentCluster)) location.reload();
    },
    { signal },
  );

  let { tab, label } = bindPartnerMenu(shell, signal, key);
  const signoutLink = shell.querySelector('[data-admin-signout]');
  if (signoutLink) {
    signoutLink.href = '../accounts/client-connect.html';
    signoutLink.addEventListener(
      'click',
      () => {
        clearClientSession();
        activeRole.write('');
        identity.write('');
        demoLogin.write('');
      },
      { signal },
    );
  }

  if (key === 'buyer') {
    const buyerHeader = page.querySelector('.tc-image-heading');
    const buyerTabs = renderPartnerQuickTabs(shell, 'buyer');
    if (buyerHeader && buyerTabs && !page.querySelector('.tc-agen-quicktabs')) {
      buyerHeader.insertAdjacentHTML('afterend', buyerTabs);
    }
    import(/* webpackChunkName: "tc-activity" */ '../sections/activity.js').then(
      ({ bindActivity }) => bindActivity(shell, 'partner', signal),
    );
    if (directPartner()) {
      shell.dataset.inspectionRole = 'partner';
      bindInspectionSwitch(shell, 'mitra', signal);
    }
    const ledger = page.querySelector('[data-payments]');
    if (ledger) {
      bindPayments(ledger, 'partner', 'personal', signal);
      for (const field of ledger.querySelectorAll('.tc-search-select > select'))
        bindSearchSelect(field, signal);
    }
    return () => {
      controller.abort();
      mounted.delete(page);
    };
  }

  const view = page.querySelector('[data-regional-view]');
  const cluster = clusterId();
  let orderQuery = key === 'orders' ? new URLSearchParams(location.search).get('order') || '' : '';
  let availabilityController = null;
  let searchSelectController = null;
  let orderSearchSelectController = null;

  function syncAvailabilitySwitch() {
    availabilityController?.abort();
    availabilityController = null;
    const toggleBtn = shell.querySelector('[data-inspection-switch]');
    if (!directPartner()) {
      if (toggleBtn) toggleBtn.hidden = true;
      delete shell.dataset.inspectionRole;
      return;
    }
    availabilityController = new AbortController();
    signal.addEventListener('abort', () => availabilityController?.abort(), { once: true });
    shell.dataset.inspectionRole = key === 'index' ? 'mitra' : 'partner';
    bindInspectionSwitch(shell, 'mitra', availabilityController.signal);
  }

  function updateOrderSearchInPlace() {
    const resultsHost = view.querySelector('[data-regional-orders-results]');
    if (!resultsHost) return false;
    orderSearchSelectController?.abort();
    orderSearchSelectController = new AbortController();
    const work = workspace();
    work.tab = tab;
    const { scoped, matching, cleanQuery } = filterRegionalOrders(work, orderQuery);
    resultsHost.innerHTML = renderOrderCards(work, matching, cleanQuery, assetsPrefix);
    for (const select of resultsHost.querySelectorAll('.tc-search-select > select')) {
      bindSearchSelect(select, orderSearchSelectController.signal);
    }
    const countEl = view.querySelector('[data-regional-orders-count]');
    if (countEl) {
      countEl.textContent = formatOrderCountStatus(matching.length, scoped.length, work.cluster);
    }
    const resetBtn = view.querySelector('[data-regional-order-reset]');
    if (resetBtn) resetBtn.hidden = !cleanQuery;
    return true;
  }

  function render() {
    searchSelectController?.abort();
    searchSelectController = new AbortController();

    const work = workspace();
    work.tab = tab;
    if (key === 'index' && tab) label = tab === 1 ? 'Persetujuan' : 'Aktivitas saya';
    syncBreadcrumbs(page, key, tab, label);

    document.title = label + ' · Partner Wilayah · Toko Cece';
    const renderView = viewRegistry[key] || viewRegistry.index;
    const quickTabs = renderPartnerQuickTabs(shell, key);
    view.className = 'tc-work-grid';
    view.innerHTML =
      `<header class="tc-image-heading"><span class="tc-work-identity">Toko Cece <span aria-hidden="true">/</span> <strong>Partner Wilayah</strong></span><h1>${key === 'index' && !tab ? (work.state.profile.direct ? 'Ringkasan Partner & Toko' : 'Ringkasan wilayah') : esc(label)}</h1><p>${esc(work.state.profile.name || 'Koordinator Wilayah')} · ${totals(work.areas)}</p>${key === 'index' && !tab ? '<a class="tc-button tc-button--primary" href="orders.html">Pesanan wilayah ' + icon('arrow', assetsPrefix) + '</a>' : ''}</header>` +
      quickTabs +
      renderView(work, orderQuery, assetsPrefix);

    const currentTab = view.querySelector('.tc-agen-quicktabs [aria-current="page"]');
    if (currentTab) {
      const tabs = currentTab.parentElement;
      if (tabs.scrollWidth > tabs.clientWidth) {
        tabs.scrollLeft =
          currentTab.getBoundingClientRect().left -
          tabs.getBoundingClientRect().left -
          (tabs.clientWidth - currentTab.offsetWidth) / 2;
      }
    }

    if (key === 'index' && !tab && work.state.profile.direct) {
      const panels = shell.querySelector('[data-partner-panels]');
      if (panels) {
        const content = panels.content.cloneNode(true);
        const summary = content.querySelector('#layanan-toko');
        view.querySelector('.tc-work-counts').after(summary, summary.nextElementSibling);
        view.append(content);
        const destination = activeConnection(work.state, 'payment');
        bindOverview(view, 'mitra', searchSelectController.signal, {
          pending: false,
          area: work.state.profile.storeArea || work.store?.area,
          payment: destination && connectionLabel(destination),
        });
        if (location.hash === '#layanan-toko') {
          view.querySelector('#layanan-toko')?.scrollIntoView();
        }
      }
    }

    if (tab && !['team', 'orders'].includes(key)) {
      view.classList.add('tc-regional-detail');
    }
    if (view.querySelector('.tc-setup-fields')) {
      const heading = view.querySelector('.tc-image-heading');
      const tileHeading = view.querySelector('.tc-work-tile h2');
      if (heading && tileHeading) {
        heading.className = 'tc-regional-editor-heading';
        heading.querySelector('p')?.remove();
        heading.querySelector('h1').textContent = tileHeading.textContent;
        view.querySelector('.tc-work-tile .tc-member-heading')?.remove();
      }
    }

    for (const select of view.querySelectorAll('.tc-search-select > select')) {
      bindSearchSelect(select, searchSelectController.signal);
    }

    const verification = view.querySelector('[data-verification]');
    if (verification) bindVerification(verification, searchSelectController.signal);
    const close = view.querySelector('[data-close-partner]');
    if (close) {
      mountWorkDeletionPanel(close, {
        role: 'partner',
        signal: searchSelectController.signal,
      });
    }
    bindPartnerSecurity(view, work, searchSelectController.signal);
    syncAvailabilitySwitch();
    renderReviewsSection(shell, 'partner', searchSelectController.signal, tab);
    if (key === 'index') view.dispatchEvent(new Event('tc-overview-render'));
  }

  render();
  if (['payments', 'team'].includes(key))
    focusActivityDestination(view, '[id^="ledger-"],[id^="proof-"],[id^="transfer-"]');
  bindReviews(shell, 'partner', signal, tab);
  if (key === 'orders') shell.addEventListener('tc-inspection-availability', render, { signal });

  view.addEventListener(
    'input',
    event => {
      if (event.target.matches('[data-regional-order-search]')) {
        orderQuery = event.target.value;
        updateOrderSearchInPlace();
      }
    },
    { signal },
  );

  view.addEventListener(
    'change',
    event => {
      const input = event.target;
      if (input.name === 'direct') {
        const fields = view.querySelector('[data-store-fields]');
        if (fields) fields.hidden = !input.checked;
        return;
      }
      if (input.matches('[data-member-role]')) {
        const addrLabel = input.closest('form')?.querySelector('[data-member-address]');
        if (addrLabel) {
          addrLabel.hidden = input.value !== 'mitra';
          const addrInput = addrLabel.querySelector('input');
          if (addrInput) addrInput.required = input.value === 'mitra';
        }
        return;
      }
      if (input.matches('[data-region-select]')) {
        updateRegionConsequence(input);
      }
    },
    { signal },
  );

  view.addEventListener(
    'click',
    event => {
      const sample = event.target.closest('[data-connection-sample]');
      if (sample) {
        for (const field of sample.form.querySelectorAll('.tc-setup-fields input[name]')) {
          if (!field.value) field.value = field.placeholder;
        }
        sample.form.querySelector('input[name="name"]').focus();
        return;
      }
      if (event.target.closest('[data-regional-order-reset]')) {
        orderQuery = '';
        const searchInput = view.querySelector('[data-regional-order-search]');
        if (searchInput) {
          searchInput.value = '';
          searchInput.focus();
        }
        updateOrderSearchInPlace();
        return;
      }
      if (event.target.closest('[data-export-regional-csv]')) {
        const work = workspace();
        const csv = buildRegionalLedgerCsv(work.orders, work.state.jobs);
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
        const href = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = href;
        a.download = `mutasi-${work.cluster.toLowerCase()}.csv`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(href), 1000);
      }
    },
    { signal },
  );

  view.addEventListener(
    'submit',
    event => {
      event.preventDefault();
      const formEl = event.target;
      const submitter = event.submitter;
      const action = formEl.dataset.action;
      const data = new FormData(formEl, submitter);
      const status = page.querySelector('.tc-regional-status');
      try {
        if (!action) return;
        if (action === 'connection') {
          const kind = data.get('kind');
          const allowed =
            (key === 'payments' && tab === 3 && kind === 'payment') ||
            (key === 'notifications' && tab === 3 && kind === 'WhatsApp') ||
            (key === 'notifications' && tab === 4 && kind === 'Email');
          if (!allowed) throw Error('Buka halaman konfigurasi yang sesuai.');
        }
        if (latestDeletionRequest(owner(), 'partner')?.status === 'pending') {
          throw Error('Penutupan akun sedang ditinjau oleh Administrator.');
        }
        if (currentRole() !== 'partner' || cluster !== clusterId()) {
          throw Error('Sesi peran berubah. Masuk kembali.');
        }
        const confirmPrompt =
          submitter?.dataset?.confirmPrompt ||
          (['release', 'replace'].includes(action)
            ? 'Konfirmasi tindakan pada ' + (data.get('previous') || data.get('key')) + '?'
            : data.get('operation') === 'archive'
              ? 'Arsipkan konfigurasi ini?'
              : '');
        if (confirmPrompt && !requestInlineConfirmation(formEl, submitter, confirmPrompt)) {
          return;
        }
        formEl.querySelector('[data-action-error]')?.remove();
        const previous = workspace().state.profile;
        const message = updateWorkspace(cluster, action, data);
        if (
          action === 'own-mitra' &&
          (previous.direct !== workspace().state.profile.direct ||
            previous.storeArea !== workspace().state.profile.storeArea)
        ) {
          // Rebuild the shared navigation and floating controls for the new mode.
          location.reload();
          return;
        }
        if (data.get('operation') === 'save') {
          const nextUrl = new URL(location.href);
          nextUrl.searchParams.delete('edit');
          nextUrl.searchParams.delete('provider');
          history.replaceState(null, '', nextUrl);
        }
        render();
        if (status && message) {
          status.textContent = message;
          showPopup(status, { signal, trigger: submitter });
        }
      } catch (error) {
        let alert = formEl.querySelector('[data-action-error]');
        if (!alert) {
          alert = document.createElement('p');
          alert.dataset.actionError = '';
          alert.className = 'tc-field-error';
          alert.setAttribute('role', 'alert');
          alert.tabIndex = -1;
          formEl.append(alert);
        }
        alert.textContent = error.message;
        alert.focus();
        return;
      }
    },
    { signal },
  );

  return () => {
    orderSearchSelectController?.abort();
    searchSelectController?.abort();
    availabilityController?.abort();
    controller.abort();
    mounted.delete(page);
  };
}
