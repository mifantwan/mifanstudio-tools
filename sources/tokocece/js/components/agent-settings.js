import { directPartner, regionalStore } from './regional-directory.js';
import { destinations } from '../../accounts/agent-sections.mjs';
import { owner } from './role-applications.js';
import { createJsonStorage } from './storage.js';

export const payoutProviders = [
  'Bank Contoh',
  'Bank Nusantara Demo',
  'Bank Jatim Simulasi',
  'DOKU Wallet',
  'Dompet Nusantara Demo',
];

const DEMO_TOTP_SECRET = 'JBSWY3DPEHPK3PXP';
const DEMO_TOTP_FORMATTED = 'JBSW Y3DP EHPK 3PXP';
export const DEMO_TOTP_CODES = ['246810', '123456'];

export const settingsStore = (email = owner()) =>
  createJsonStorage('tc.agent-settings.' + (email || 'ayu@example.com'), () => ({}));

export function stampWib(date = new Date()) {
  return (
    date.toLocaleString('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Jakarta',
    }) + ' WIB'
  );
}

export function securityLogs(email = owner()) {
  const logs = settingsStore(email).read().auditLogs;
  return Array.isArray(logs) ? logs : [];
}

export function appendSecurityLog(action, detail = '', tone = 'info', email = owner()) {
  const store = settingsStore(email);
  const current = store.read();
  const prev = Array.isArray(current.auditLogs) ? current.auditLogs : [];
  const entry = {
    action,
    detail,
    tone,
    at: stampWib(),
  };
  store.write({
    ...current,
    auditLogs: [entry, ...prev].slice(0, 10),
  });
  return entry;
}

function makeRecoveryCodes() {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const bytes = new Uint8Array(64);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = (i * 37 + 19) & 255;
  const codes = [];
  for (let i = 0; i < 8; i++) {
    let part = '';
    for (let j = 0; j < 8; j++) {
      part += alphabet[bytes[i * 8 + j] % alphabet.length];
    }
    codes.push(part.slice(0, 4) + '-' + part.slice(4));
  }
  return codes;
}

export function normalizeRecoveryCode(raw = '') {
  const clean = String(raw)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (clean.length !== 8) return '';
  return clean.slice(0, 4) + '-' + clean.slice(4);
}

export const twoStep = (email = owner()) => Boolean(settingsStore(email).read().twoStep);

export function twoStepInfo(email = owner()) {
  const account = email || 'ayu@example.com';
  const data = settingsStore(account).read();
  const recoveryCodes = Array.isArray(data.recoveryCodes) ? data.recoveryCodes : [];
  const usedCodes = Array.isArray(data.usedRecoveryCodes) ? data.usedRecoveryCodes : [];
  const availableCodes = recoveryCodes.filter(code => !usedCodes.includes(code));
  const uri = `otpauth://totp/Toko%20Cece:${encodeURIComponent(account)}?secret=${DEMO_TOTP_SECRET}&issuer=Toko%20Cece`;
  return {
    enabled: Boolean(data.twoStep),
    activatedAt: data.twoStepActivatedAt || '',
    secret: DEMO_TOTP_SECRET,
    formattedSecret: DEMO_TOTP_FORMATTED,
    sampleCode: DEMO_TOTP_CODES[0],
    uri,
    recoveryCodes,
    usedCodes,
    availableCodes,
  };
}

export function activateTwoStep(email = owner()) {
  const store = settingsStore(email);
  const current = store.read();
  const recoveryCodes = makeRecoveryCodes();
  const activatedAt = stampWib();
  const prev = Array.isArray(current.auditLogs) ? current.auditLogs : [];
  const ok = store.write({
    ...current,
    twoStep: true,
    twoStepActivatedAt: activatedAt,
    recoveryCodes,
    usedRecoveryCodes: [],
    auditLogs: [
      {
        action: '2FA TOTP diaktifkan',
        detail: '8 kode darurat dibuat',
        tone: 'success',
        at: activatedAt,
      },
      ...prev,
    ].slice(0, 10),
  });
  return ok ? { recoveryCodes, activatedAt } : null;
}

export function regenerateRecoveryCodes(email = owner()) {
  const store = settingsStore(email);
  const current = store.read();
  if (!current.twoStep) return null;
  const recoveryCodes = makeRecoveryCodes();
  const at = stampWib();
  const prev = Array.isArray(current.auditLogs) ? current.auditLogs : [];
  const ok = store.write({
    ...current,
    recoveryCodes,
    usedRecoveryCodes: [],
    auditLogs: [
      {
        action: 'Kode pemulihan dibuat ulang',
        detail: 'Kode lama dibatalkan',
        tone: 'warning',
        at,
      },
      ...prev,
    ].slice(0, 10),
  });
  return ok ? recoveryCodes : null;
}

export function disableTwoStep(email = owner()) {
  const store = settingsStore(email);
  const current = store.read();
  const at = stampWib();
  const prev = Array.isArray(current.auditLogs) ? current.auditLogs : [];
  return store.write({
    ...current,
    twoStep: false,
    twoStepActivatedAt: '',
    recoveryCodes: [],
    usedRecoveryCodes: [],
    auditLogs: [
      {
        action: '2FA TOTP dinonaktifkan',
        detail: 'Perlindungan masuk berkurang',
        tone: 'warning',
        at,
      },
      ...prev,
    ].slice(0, 10),
  });
}

export function verifySecondFactor(
  rawInput,
  email = owner(),
  { allowRecovery = true, consumeRecovery = false } = {},
) {
  const raw = String(rawInput || '').trim();
  const digits = raw.replace(/[\s-]/g, '');
  if (/^[0-9]{6}$/.test(digits) && DEMO_TOTP_CODES.includes(digits)) {
    return { ok: true, method: 'totp' };
  }
  if (allowRecovery) {
    const candidate = normalizeRecoveryCode(raw);
    if (candidate) {
      const info = twoStepInfo(email);
      if (info.enabled && info.availableCodes.includes(candidate)) {
        if (consumeRecovery) {
          const store = settingsStore(email);
          const current = store.read();
          const prev = Array.isArray(current.auditLogs) ? current.auditLogs : [];
          store.write({
            ...current,
            usedRecoveryCodes: [...(current.usedRecoveryCodes || []), candidate],
            auditLogs: [
              {
                action: 'Kode pemulihan darurat dipakai',
                detail: 'Kode ••••-' + candidate.slice(-4),
                tone: 'warning',
                at: stampWib(),
              },
              ...prev,
            ].slice(0, 10),
          });
        }
        return { ok: true, method: 'recovery', code: candidate };
      }
    }
  }
  return { ok: false, method: '' };
}

function defaultDestinations() {
  return destinations.map(([bank, number], index) => ({
    id: 'preset-' + index,
    bank,
    number,
    holder: '',
  }));
}

export function allDestinations(email = owner()) {
  const cluster = directPartner();
  if (cluster && email === owner()) {
    return (regionalStore(cluster).read().connections || [])
      .filter(entry => entry.kind === 'payment' && entry.status === 'active')
      .map(entry => ({
        id: entry.id,
        bank: entry.provider,
        number: '•••• ' + entry.lastFour,
        holder: entry.holder,
      }));
  }
  const data = settingsStore(email).read();
  if (Array.isArray(data.payoutDestinations)) {
    return data.payoutDestinations.filter(
      item => item && typeof item.bank === 'string' && typeof item.number === 'string',
    );
  }
  const presets = defaultDestinations();
  const legacyCustom = Array.isArray(data.customDestinations)
    ? data.customDestinations
        .filter(item => item && typeof item.bank === 'string' && typeof item.number === 'string')
        .map((item, idx) => ({
          id: 'custom-' + idx,
          bank: item.bank,
          number: item.number,
          holder: item.holder || '',
        }))
    : [];
  return [...presets, ...legacyCustom];
}

export function payoutIndex(email = owner()) {
  const list = allDestinations(email);
  if (!list.length) return -1;
  const raw = Number(settingsStore(email).read().payout ?? 0);
  return Number.isInteger(raw) && raw >= 0 && raw < list.length ? raw : 0;
}

export function payoutName(index, email = owner()) {
  const list = allDestinations(email);
  if (!list.length) return 'Belum ada tujuan aktif';
  const idx = index ?? payoutIndex(email);
  const chosen = list[idx] || list[0];
  return chosen.bank + ' · •••• ' + chosen.number.slice(-4);
}

export function formatDemoAccountNumber(raw = '') {
  const trimmed = String(raw).trim().toUpperCase();
  if (/^DEMO-[0-9-]{4,20}$/.test(trimmed)) return trimmed;
  const digits = trimmed.replace(/[^0-9]/g, '').slice(0, 12);
  if (digits.length < 4) return '';
  const groups = digits.match(/.{1,4}/g) || [digits];
  return 'DEMO-' + groups.join('-');
}

export function addDestination(
  { bank, number, holder, makePrimary = true },
  email = owner(),
  save = (store, next) => store.write(next),
) {
  if (!payoutProviders.includes(bank)) return { error: 'Pilih penyedia tujuan pembayaran.' };
  const formatted = formatDemoAccountNumber(number);
  if (!formatted) return { error: 'Masukkan minimal 4 digit nomor rekening atau dompet simulasi.' };
  const cleanHolder = String(holder || '').trim();
  if (cleanHolder.length < 2) return { error: 'Masukkan nama pemilik tujuan pembayaran.' };

  const store = settingsStore(email);
  const current = store.read();
  const list = [...allDestinations(email)];
  if (list.some(item => item.bank === bank && item.number === formatted)) {
    return { error: 'Tujuan pembayaran simulasi tersebut sudah ada dalam daftar.' };
  }
  const at = stampWib();
  const entry = {
    id: 'dest-' + Date.now().toString(36),
    bank,
    number: formatted,
    holder: cleanHolder,
    addedAt: at,
  };
  if (makePrimary || !list.length) {
    list.unshift(entry);
  } else {
    list.push(entry);
  }
  const nextActive = makePrimary || list.length === 1 ? 0 : Math.max(0, payoutIndex(email));
  const prev = Array.isArray(current.auditLogs) ? current.auditLogs : [];
  const ok = save(store, {
    ...current,
    payoutDestinations: list,
    payout: nextActive,
    payoutChangedAt: at,
    auditLogs: [
      {
        action: 'Tujuan pembayaran ditambahkan',
        detail: `${bank} · ${formatted}`,
        tone: 'info',
        at,
      },
      ...prev,
    ].slice(0, 10),
  });
  return ok
    ? { index: nextActive, item: entry }
    : { error: 'Gagal menyimpan tujuan pembayaran di sesi ini.' };
}

export const addCustomDestination = addDestination;

export function setPrimaryDestination(
  index,
  email = owner(),
  save = (store, next) => store.write(next),
) {
  const list = [...allDestinations(email)];
  if (index < 0 || index >= list.length) return false;
  const [chosen] = list.splice(index, 1);
  list.unshift(chosen);
  const store = settingsStore(email);
  const current = store.read();
  const at = stampWib();
  const prev = Array.isArray(current.auditLogs) ? current.auditLogs : [];
  return save(store, {
    ...current,
    payoutDestinations: list,
    payout: 0,
    payoutChangedAt: at,
    auditLogs: [
      {
        action: 'Tujuan pencairan utama diubah',
        detail: `${chosen.bank} · •••• ${chosen.number.slice(-4)}`,
        tone: 'warning',
        at,
      },
      ...prev,
    ].slice(0, 10),
  });
}

export function removeDestination(
  index,
  email = owner(),
  save = (store, next) => store.write(next),
) {
  const list = [...allDestinations(email)];
  if (index < 0 || index >= list.length) return false;
  const active = payoutIndex(email);
  const [removed] = list.splice(index, 1);
  const nextActive = !list.length ? 0 : active === index ? 0 : active > index ? active - 1 : active;
  const store = settingsStore(email);
  const current = store.read();
  const at = stampWib();
  const prev = Array.isArray(current.auditLogs) ? current.auditLogs : [];
  return save(store, {
    ...current,
    payoutDestinations: list,
    payout: nextActive,
    auditLogs: [
      {
        action: 'Tujuan pembayaran dihapus',
        detail: `${removed.bank} · •••• ${removed.number.slice(-4)}`,
        tone: 'warning',
        at,
      },
      ...prev,
    ].slice(0, 10),
  });
}

export const removeCustomDestination = removeDestination;

export function securityMeta(email = owner()) {
  const data = settingsStore(email).read();
  const alerts = data.alerts && typeof data.alerts === 'object' ? data.alerts : {};
  return {
    passwordChangedAt: data.passwordChangedAt || '',
    otherSessionsRevokedAt: data.otherSessionsRevokedAt || '',
    payoutChangedAt: data.payoutChangedAt || '',
    lockdownAt: data.lockdownAt || '',
    alerts: {
      newLogin: alerts.newLogin !== false,
      payoutChange: alerts.payoutChange !== false,
    },
  };
}

export function securityPosture(email = owner()) {
  const meta = securityMeta(email);
  const totpOn = twoStep(email);
  const singleSession = Boolean(meta.otherSessionsRevokedAt);
  const alertsOn = Boolean(meta.alerts.newLogin && meta.alerts.payoutChange);
  const freshPassword = Boolean(meta.passwordChangedAt);
  const checks = [
    ['2FA TOTP', totpOn],
    ['Sesi tunggal', singleSession],
    ['Peringatan anti-pembajakan', alertsOn],
    ['Kata sandi diperbarui', freshPassword],
  ];
  const score = checks.filter(([, ok]) => ok).length;
  return {
    score,
    total: checks.length,
    checks,
    tone: score >= 3 ? 'success' : score === 2 ? 'info' : 'warning',
    label: score === 4 ? 'Perlindungan penuh' : score >= 3 ? 'Kuat' : 'Perlu ditingkatkan',
  };
}

export function recordPasswordChange(email = owner(), { revokeSessions = true } = {}) {
  const store = settingsStore(email);
  const current = store.read();
  const at = stampWib();
  const prev = Array.isArray(current.auditLogs) ? current.auditLogs : [];
  return store.write({
    ...current,
    passwordChangedAt: at,
    ...(revokeSessions ? { otherSessionsRevokedAt: at } : {}),
    auditLogs: [
      {
        action: 'Kata sandi diperbarui',
        detail: revokeSessions ? 'Sesi perangkat lain diakhiri' : 'Sesi saat ini dipertahankan',
        tone: 'success',
        at,
      },
      ...prev,
    ].slice(0, 10),
  });
}

export function revokeOtherSessions(email = owner()) {
  const store = settingsStore(email);
  const current = store.read();
  const at = stampWib();
  const prev = Array.isArray(current.auditLogs) ? current.auditLogs : [];
  return store.write({
    ...current,
    otherSessionsRevokedAt: at,
    auditLogs: [
      {
        action: 'Sesi perangkat lain diakhiri',
        detail: 'Hanya tab ini yang aktif',
        tone: 'info',
        at,
      },
      ...prev,
    ].slice(0, 10),
  });
}

export function emergencyLockdown(email = owner()) {
  const store = settingsStore(email);
  const current = store.read();
  const at = stampWib();
  const prev = Array.isArray(current.auditLogs) ? current.auditLogs : [];
  return store.write({
    ...current,
    otherSessionsRevokedAt: at,
    availability: 'paused',
    lockdownAt: at,
    auditLogs: [
      {
        action: 'Kunci darurat anti-pembajakan',
        detail: 'Semua sesi dicabut & penugasan baru dijeda',
        tone: 'warning',
        at,
      },
      ...prev,
    ].slice(0, 10),
  });
}

export function updateSecurityAlerts(patch, email = owner()) {
  const store = settingsStore(email);
  const current = store.read();
  const prev = current.alerts && typeof current.alerts === 'object' ? current.alerts : {};
  return store.write({
    ...current,
    alerts: {
      newLogin: prev.newLogin !== false,
      payoutChange: prev.payoutChange !== false,
      ...patch,
    },
  });
}

export function agenAvailability(email = owner()) {
  return settingsStore(email).read().availability === 'paused' ? 'paused' : 'available';
}

export function setAgenAvailability(mode, email = owner()) {
  const store = settingsStore(email);
  return store.write({
    ...store.read(),
    availability: mode === 'paused' ? 'paused' : 'available',
  });
}

export function updateSettings(patch, email = owner()) {
  const store = settingsStore(email);
  return store.write({ ...store.read(), ...patch });
}
