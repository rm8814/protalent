/* ProTalent — "server" di dalam browser (v2).
   Talent diinput oleh admin ProTalent · pembayaran hanya transfer bank ke rekening PT. SKALA ESTAT (diverifikasi admin)
   · talent punya login & dashboard sendiri (pesanan + kalender ketersediaan).
   Data tersimpan di IndexedDB perangkat (foto, video & bukti transfer juga). Konstanta & data demo ada di data.js. */
'use strict';

/* ---------- penyimpanan aman (localStorage / sessionStorage bisa melempar error di beberapa konteks) ---------- */
(function () {
  function safe(getStore) {
    const mem = {};
    return {
      getItem(k) { try { const s = getStore(); if (s) return s.getItem(k); } catch (e) { } return k in mem ? mem[k] : null; },
      setItem(k, v) { mem[k] = String(v); try { const s = getStore(); if (s) s.setItem(k, v); } catch (e) { } },
      removeItem(k) { delete mem[k]; try { const s = getStore(); if (s) s.removeItem(k); } catch (e) { } },
    };
  }
  window.LS = safe(() => window.localStorage);
  window.SS = safe(() => window.sessionStorage);
})();

window.PT_SERVER = (function () {
  const D = window.PT_DATA;
  const { RATE_TIERS, BOOKED, CATEGORIES, PPN_RATE, CUSTOMER_FEE, FEE_EXEMPT, TERMIN_MIN, TERMIN_PLANS, ERR_EN, MEDIA_LIMIT, PHOTO_MAX, VIDEO_MAX, TERMIN_FIELDS } = D;
  const PHONE_RE = /^(\+62|62|0)8\d{7,12}$/;
  const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  const PLACEHOLDER = 'img/placeholder.svg';
  const TABLES = ['users', 'talents', 'tokens', 'orders', 'termin_apps', 'installments', 'media', 'schedules', 'reviews'];
  const DB_VERSION = 3;
  /* tarif bertingkat: jenis acara → tarif Reguler / Mini Event / Event */
  const tierOf = type => (RATE_TIERS.find(x => x.types.includes(type)) || {}).key || null;
  const tierLabel = k => (RATE_TIERS.find(x => x.key === k) || {}).label || k;
  const ratesOf = p => ({ reguler: p.rate, mini: p.rate_mini || p.rate, event: p.rate_event || p.rate_mini || p.rate });
  Object.assign(ERR_EN, { 'Jadwal bentrok: talent sudah terisi pada {when}. Silakan pilih tanggal/jam lain.': 'Schedule conflict: the talent is already booked on {when}. Please choose another date/time.', 'Akun talent ini sedang dinonaktifkan. Hubungi admin ProTalent.': 'This talent account is deactivated. Please contact the ProTalent admin.' });

  let DB = null, LANG = 'id', READY = null;
  const fileURL = new Map();

  /* ================= util ================= */
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const now = (d = new Date()) => `${ymd(d)} ${hm(d)}:${pad(d.getSeconds())}`;
  const today = () => ymd(new Date());
  const addH = (d, h) => new Date(d.getTime() + h * 3600000);
  const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const parseDate = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return null; const d = new Date(+m[1], +m[2] - 1, +m[3]); return d.getMonth() === +m[2] - 1 ? d : null; };
  const toDT = (ds, ts) => {
    const d = parseDate(ds), m = /^(\d{1,2}):(\d{2})$/.exec(ts || '');
    if (!d || !m || +m[1] > 23 || +m[2] > 59) return null;
    d.setHours(+m[1], +m[2], 0, 0); return d;
  };
  const dmyHM = d => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${hm(d)}`;
  const dmHM = d => `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${hm(d)}`;
  const pyRound = x => { const f = Math.floor(x), diff = x - f; if (Math.abs(diff - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1; return Math.round(x); };
  const thousands = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const words = s => ((s || '').match(/\S+/g) || []).length;
  const str = v => (v === undefined || v === null) ? '' : String(v);
  const trim = v => str(v).trim();
  const intOr0 = v => { const s = str(v).trim(); return /^[-+]?\d+$/.test(s) ? parseInt(s, 10) : 0; };
  const truthy = v => ['1', 'true', 'on'].includes(str(v).toLowerCase());
  const like = (hay, needle) => str(hay).toLowerCase().includes(needle.toLowerCase());
  const clone = o => o == null ? o : JSON.parse(JSON.stringify(o));
  function randHex(bytes) { const a = new Uint8Array(bytes); crypto.getRandomValues(a); return [...a].map(b => b.toString(16).padStart(2, '0')).join(''); }
  function tokenUrlsafe() { const a = new Uint8Array(32); crypto.getRandomValues(a); return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }

  class HttpErr { constructor(msg, status = 400, kw, raw = false) { this.msg = msg; this.status = status; this.kw = kw; this.raw = raw; } }
  function tr(msg, kw) {
    if (LANG === 'en' && ERR_EN[msg]) msg = ERR_EN[msg];
    if (kw) msg = msg.replace(/\{(\w+)\}/g, (m, k) => k in kw ? kw[k] : m);
    return msg;
  }
  const err = (msg, status = 400, kw) => { throw new HttpErr(msg, status, kw); };

  /* ================= tabel ================= */
  function insert(table, row) { DB.seq[table] = (DB.seq[table] || 0) + 1; const r = { id: DB.seq[table], ...row }; DB[table].push(r); return r; }
  const byId = (table, id) => DB[table].find(r => r.id === +id) || null;
  const talentOf = uid => DB.talents.find(p => p.user_id === +uid) || null;
  const userById = id => byId('users', id);

  /* ================= penyimpanan (IndexedDB) ================= */
  let idb = null;
  function openIDB() {
    return new Promise(res => {
      try {
        const rq = indexedDB.open('protalent', 1);
        rq.onupgradeneeded = () => { const d = rq.result; if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); if (!d.objectStoreNames.contains('files')) d.createObjectStore('files'); };
        rq.onsuccess = () => res(rq.result); rq.onerror = () => res(null); rq.onblocked = () => res(null);
      } catch (e) { res(null); }
    });
  }
  function idbReq(store, mode, fn) {
    return new Promise(res => {
      if (!idb) return res(undefined);
      try { const tx = idb.transaction(store, mode); const r = fn(tx.objectStore(store)); tx.oncomplete = () => res(r && r.result); tx.onerror = () => res(undefined); tx.onabort = () => res(undefined); }
      catch (e) { res(undefined); }
    });
  }
  const kvGet = k => idbReq('kv', 'readonly', s => s.get(k));
  const kvPut = (k, v) => idbReq('kv', 'readwrite', s => s.put(v, k));
  let saving = Promise.resolve();
  function save() { const snap = DB; saving = saving.then(() => kvPut('db', snap)); return saving; }
  async function putFile(blob) {
    const id = 'f' + Date.now().toString(36) + randHex(4);
    await idbReq('files', 'readwrite', s => s.put(blob, id));
    fileURL.set(id, URL.createObjectURL(blob));
    return 'file:' + id;
  }
  async function delFile(ref) {
    if (!str(ref).startsWith('file:')) return;
    const id = ref.slice(5);
    await idbReq('files', 'readwrite', s => s.delete(id));
    if (fileURL.has(id)) { URL.revokeObjectURL(fileURL.get(id)); fileURL.delete(id); }
  }
  async function loadFiles() {
    if (!idb) return;
    await new Promise(res => {
      try {
        const tx = idb.transaction('files', 'readonly'), rq = tx.objectStore('files').openCursor();
        rq.onsuccess = () => { const c = rq.result; if (c) { fileURL.set(c.key, URL.createObjectURL(c.value)); c.continue(); } };
        tx.oncomplete = res; tx.onerror = res;
      } catch (e) { res(); }
    });
  }
  function resolveFiles(v) {
    if (typeof v === 'string') return v.startsWith('file:') ? (fileURL.get(v.slice(5)) || PLACEHOLDER) : v;
    if (Array.isArray(v)) return v.map(resolveFiles);
    if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = resolveFiles(v[k]); return o; }
    return v;
  }

  /* ================= kata sandi ================= */
  function cyrb53(s, seed = 0) {
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0; i < s.length; i++) { const ch = s.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
  }
  async function sha256(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  async function hashPw(pw) {
    const salt = randHex(8);
    try { if (crypto.subtle) return `sha256$${salt}$${await sha256(salt + pw)}`; } catch (e) { }
    return `cyrb$${salt}$${cyrb53(salt + pw)}`;
  }
  async function checkPw(stored, pw) {
    const [alg, salt, h] = str(stored).split('$');
    if (alg === 'sha256') { try { return (await sha256(salt + pw)) === h; } catch (e) { return false; } }
    if (alg === 'cyrb') return cyrb53(salt + pw) === h;
    return false;
  }

  /* ================= gambar SVG ================= */
  const xmlEsc = s => str(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function initials(text) { const parts = text.split(/\s+/).filter(w => w && /[\p{L}\p{N}]/u.test(w[0])); return parts.slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'P'; }
  function avatarSvg(text, sub = '') {
    const hue = [...text].reduce((a, c) => a + c.codePointAt(0), 0) % 40;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1E1A13"/><stop offset="1" stop-color="#0F0D0A"/></linearGradient><linearGradient id="t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBE39A"/><stop offset=".5" stop-color="#E2B14A"/><stop offset="1" stop-color="#8A5F17"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><circle cx="200" cy="200" r="${150 + hue % 10}" fill="none" stroke="url(#t)" stroke-width="2" opacity=".5"/><circle cx="200" cy="200" r="120" fill="none" stroke="url(#t)" stroke-width="1" opacity=".3"/><text x="200" y="235" text-anchor="middle" font-family="Georgia,serif" font-size="110" font-weight="700" fill="url(#t)">${xmlEsc(initials(text))}</text><text x="200" y="300" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" letter-spacing="4" fill="#E2B14A" opacity=".8">${xmlEsc(sub.toUpperCase())}</text></svg>`;
  }
  /* contoh bukti transfer untuk data demo (ditandai jelas sebagai DEMO) */
  function demoReceiptSvg(sender, amount, code) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 520"><rect width="360" height="520" rx="18" fill="#F4F6FA"/><rect width="360" height="92" rx="18" fill="#0B4FA0"/><rect y="70" width="360" height="22" fill="#0B4FA0"/><text x="24" y="52" font-family="Arial,sans-serif" font-size="22" font-weight="700" fill="#fff">m-Banking</text><text x="336" y="52" text-anchor="end" font-family="Arial,sans-serif" font-size="13" fill="#CFE0F5">CONTOH · DEMO</text><circle cx="180" cy="150" r="30" fill="#1F9D55"/><path d="M166 151l10 10 20-22" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="180" y="212" text-anchor="middle" font-family="Arial,sans-serif" font-size="17" font-weight="700" fill="#1D2A3A">Transfer Berhasil</text><text x="180" y="250" text-anchor="middle" font-family="Arial,sans-serif" font-size="26" font-weight="700" fill="#1D2A3A">Rp ${thousands(amount)}</text>${[['Dari', sender], ['Ke', 'PT. SKALA ESTAT · BCA'], ['Berita', code], ['Waktu', dmyHM(new Date())]].map(([k, v], i) => `<text x="24" y="${306 + i * 44}" font-family="Arial,sans-serif" font-size="13" fill="#6B7A8C">${k}</text><text x="336" y="${306 + i * 44}" text-anchor="end" font-family="Arial,sans-serif" font-size="14" font-weight="700" fill="#1D2A3A">${xmlEsc(v)}</text><line x1="24" x2="336" y1="${320 + i * 44}" y2="${320 + i * 44}" stroke="#DDE3EC"/>`).join('')}<text x="180" y="496" text-anchor="middle" font-family="Arial,sans-serif" font-size="11" fill="#8A97A8">Gambar contoh untuk data demo — bukan bukti transfer asli</text></svg>`;
  }
  const svgURI = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

  /* ================= logika bisnis ================= */
  function pricing(subtotal, category) {
    const fee = FEE_EXEMPT.includes(category) ? 0 : pyRound(subtotal * CUSTOMER_FEE);
    const ppn = pyRound((subtotal + fee) * PPN_RATE);
    return { subtotal, platform_fee: fee, ppn, total: subtotal + fee + ppn };
  }
  function meData(uid) {
    const u0 = userById(uid); if (!u0) return null;
    const u = { id: u0.id, role: u0.role, name: u0.name, email: u0.email, phone: u0.phone, city: u0.city, address: u0.address, created_at: u0.created_at };
    if (u.role === 'talent') { const p = talentOf(uid); if (p) Object.assign(u, { category: p.category, brand: p.brand, photo: p.photo, services: p.services, rate: p.rate, active: p.active }); }
    return u;
  }
  function sessionFor(uid) { const tok = tokenUrlsafe(); DB.tokens.push({ token: tok, user_id: uid, created_at: now() }); return { token: tok, user: meData(uid) }; }
  const settings = () => DB.settings;
  const lines = s => str(s).split('\n').map(l => l.trim()).filter(Boolean);
  const parseEntries = s => lines(s).map(l => { const [period, title, org, desc] = l.split('|').map(x => (x || '').trim()); return { period, title, org, desc }; }).filter(e => e.title || e.period);

  /* --- katalog talent --- */
  function talentRow(p, full = false) {
    const u = userById(p.user_id);
    const rv = DB.reviews.filter(r => r.partner_id === u.id);
    const row = {
      id: u.id, name: u.name, city: u.city, category: p.category, brand: p.brand, services: p.services, photo: p.photo || PLACEHOLDER, cover: p.cover || '',
      rate: p.rate, rates: ratesOf(p), rate_min: Math.min(...Object.values(ratesOf(p))), featured: !!p.featured, active: !!p.active, skills: lines(str(p.skills).replace(/,/g, '\n')),
      rating: rv.length ? Math.round(rv.reduce((a, r) => a + r.rating, 0) / rv.length * 10) / 10 : 0,
      review_count: rv.length, jobs: DB.orders.filter(o => o.partner_id === u.id && o.status === 'selesai').length,
    };
    if (full) Object.assign(row, { bio: p.bio, experience: parseEntries(p.experience), education: parseEntries(p.education), experience_raw: p.experience, education_raw: p.education, skills_raw: p.skills });
    return row;
  }
  const listed = () => DB.talents.filter(p => p.active && p.bio && userById(p.user_id));

  /* --- jadwal / anti double booking --- */
  function busyList(pid, dFrom, dTo, excludeOrder = null, detailed = false) {
    const out = [];
    const lo = ymd(addD(parseDate(dFrom), -1));
    for (const o of DB.orders) {
      if (o.partner_id !== +pid || !BOOKED.includes(o.status) || !(o.event_date >= lo && o.event_date <= dTo)) continue;
      if (o.id === excludeOrder) continue;
      const st = toDT(o.event_date, o.event_time); if (!st) continue;
      const c = userById(o.customer_id);
      out.push({ kind: 'booking', start: st, end: addH(st, o.duration || 1), order_id: o.id, code: o.code, label: o.event_type, customer: c ? c.name : '', location: o.location, status: o.status });
    }
    for (const b of DB.schedules) {
      if (b.partner_id !== +pid || !(b.date >= lo && b.date <= dTo)) continue;
      let st, en;
      if (b.all_day) { st = toDT(b.date, '00:00'); en = addD(st, 1); }
      else { st = toDT(b.date, b.start_time); en = toDT(b.date, b.end_time); if (en <= st) en = addD(en, 1); }
      out.push({ kind: 'blocked', start: st, end: en, id: b.id, label: b.note || 'Tidak tersedia', all_day: b.all_day });
    }
    return out.sort((a, b) => a.start - b.start);
  }
  function findConflict(pid, start, end, excludeOrder = null) {
    for (const b of busyList(pid, ymd(start), ymd(end), excludeOrder)) if (start < b.end && end > b.start) return b;
    return null;
  }
  function slotJson(b, detailed = false) {
    const d = { kind: b.kind, date: ymd(b.start), start: hm(b.start), end: hm(b.end), end_date: ymd(b.end), all_day: !!b.all_day };
    if (detailed) for (const k of ['id', 'order_id', 'code', 'label', 'customer', 'location', 'status']) d[k] = b[k] === undefined ? null : b[k];
    return d;
  }
  const conflictMsg = c => tr('Jadwal bentrok: talent sudah terisi pada {when}. Silakan pilih tanggal/jam lain.', { when: `${dmyHM(c.start)}–${hm(c.end)}` });
  function monthRange(m) {
    let first = parseDate((m || ymd(new Date()).slice(0, 7)) + '-01');
    if (!first) { const n = new Date(); first = new Date(n.getFullYear(), n.getMonth(), 1); }
    return [ymd(first), ymd(new Date(first.getFullYear(), first.getMonth() + 1, 0))];
  }

  /* --- pesanan --- */
  function newCode() { const d = new Date(); return 'PT-' + String(d.getFullYear()).slice(2) + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + randHex(2).toUpperCase(); }
  function orderRow(o) {
    const p = talentOf(o.partner_id), c = userById(o.customer_id);
    if (!p || !c) return null;
    const rv = DB.reviews.find(r => r.order_id === o.id), tm = DB.termin_apps.find(t => t.order_id === o.id);
    const ins = DB.installments.filter(i => i.order_id === o.id);
    return { ...o, brand: p.brand, category: p.category, partner_photo: p.photo, customer_name: c.name, customer_phone: c.phone, customer_email: c.email,
      my_rating: rv ? rv.rating : null, termin_status: tm ? tm.status : null, inst_count: ins.length, inst_paid: ins.filter(i => i.status === 'lunas').length,
      inst_pending: ins.filter(i => i.status === 'menunggu_verifikasi').length };
  }
  const orderRows = filter => DB.orders.filter(filter).sort((a, b) => b.id - a.id).map(orderRow).filter(Boolean);
  function dueDate(rule, o, signed) {
    if (rule === 'sign' || !o.event_date) return signed;
    const ev = parseDate(o.event_date), d = ymd(rule === 'h-7' ? addD(ev, -7) : addD(ev, 7));
    return d > signed ? d : signed;
  }
  function terminPreview(o, plan) {
    const total = o.total || o.amount, rows = TERMIN_PLANS[str(plan)] || TERMIN_PLANS['2'];
    let acc = 0;
    return rows.map(([pct, rule], i) => { const amt = i === rows.length - 1 ? total - acc : pyRound(total * pct / 100); acc += amt; return { seq: i + 1, percent: pct, rule, amount: amt }; });
  }
  const terminOf = oid => DB.termin_apps.find(t => t.order_id === +oid) || null;
  const installmentsOf = oid => DB.installments.filter(i => i.order_id === +oid).sort((a, b) => a.seq - b.seq).map(clone);
  function orderFull(o) {
    o.total = o.total || o.amount;
    const t = terminOf(o.id);
    o.termin = t ? clone(t) : null;
    if (o.termin) delete o.termin.signature;
    o.installments = installmentsOf(o.id);
    o.termin_preview = o.termin ? terminPreview(o, o.termin.plan) : null;
    return o;
  }
  function lockOrderPaid(o) {
    const st = toDT(o.event_date, o.event_time);
    const c = findConflict(o.partner_id, st, addH(st, o.duration), o.id);
    if (c) return conflictMsg(c) + ' ' + tr('Pesanan ini tidak dapat dibayar, silakan buat pesanan baru.');
    Object.assign(o, { status: 'dibayar', paid_at: now(), updated_at: now(), pay_method: 'transfer', pay_channel: settings().bank });
    return null;
  }
  function eventPassed(o) { return o.event_date && o.event_date <= today(); }

  /* --- unggahan --- */
  const ALLOWED_IMG = ['png', 'jpg', 'jpeg', 'webp', 'gif'], ALLOWED_VID = ['mp4', 'webm', 'mov', 'm4v'];
  const isFile = f => f && typeof f === 'object' && typeof f.size === 'number' && 'name' in f && f.size > 0;
  const extOf = f => str(f.name).split('.').pop().toLowerCase();
  async function saveImage(f, msg = 'Format gambar harus JPG, PNG, WEBP atau GIF') {
    if (!isFile(f)) return null;
    if (!ALLOWED_IMG.includes(extOf(f))) err(msg);
    if (f.size > PHOTO_MAX) err('Ukuran foto maksimal 10 MB');
    return putFile(f);
  }

  /* ================= endpoint ================= */
  const R = [];
  const route = (method, pattern, opts, fn) => {
    if (typeof opts === 'function') { fn = opts; opts = {}; }
    const re = new RegExp('^' + pattern.replace(/<int:(\w+)>/g, '(\\d+)').replace(/<(\w+)>/g, '([^/]+)') + '$');
    R.push({ method, re, opts, fn });
  };

  route('GET', '/meta', () => ({ categories: CATEGORIES, rate_tiers: RATE_TIERS, company: clone(settings()), photo_max: PHOTO_MAX, video_max: VIDEO_MAX, media_limit: MEDIA_LIMIT,
    ppn_rate: PPN_RATE, customer_fee: CUSTOMER_FEE, fee_exempt: FEE_EXEMPT, termin_min: TERMIN_MIN, termin_plans: TERMIN_PLANS }));

  /* --- akun --- */
  route('POST', '/register/customer', async ({ d }) => {
    const name = trim(d.name), email = trim(d.email).toLowerCase(), phone = trim(d.phone), pw = str(d.password);
    if (name.length < 3) err('Nama minimal 3 karakter');
    if (!EMAIL_RE.test(email)) err('Format email tidak valid');
    if (!PHONE_RE.test(phone)) err('Nomor telepon tidak valid (contoh: 081234567890)');
    if (pw.length < 6) err('Kata sandi minimal 6 karakter');
    if (DB.users.some(u => u.email === email)) err('Email sudah terdaftar, silakan masuk');
    const u = insert('users', { role: 'customer', name, email, phone, password: await hashPw(pw), city: trim(d.city || 'Yogyakarta'), address: trim(d.address), created_at: now() });
    return sessionFor(u.id);
  });
  route('POST', '/login', async ({ d }) => {
    const u = DB.users.find(x => x.email === trim(d.email).toLowerCase());
    if (!u || !(await checkPw(u.password, str(d.password)))) err('Email atau kata sandi salah', 401);
    if (u.role === 'talent') { const p = talentOf(u.id); if (!p || !p.active) err('Akun talent ini sedang dinonaktifkan. Hubungi admin ProTalent.', 403); }
    return sessionFor(u.id);
  });
  route('POST', '/logout', ({ token }) => { DB.tokens = DB.tokens.filter(t => t.token !== token); return { ok: true }; });
  route('GET', '/me', { auth: true }, ({ user }) => meData(user.id));
  route('POST', '/me/password', { auth: true }, async ({ d, user }) => {
    if (!(await checkPw(user.password, str(d.old_password)))) err('Kata sandi lama salah');
    if (str(d.new_password).length < 6) err('Kata sandi baru minimal 6 karakter');
    user.password = await hashPw(str(d.new_password));
    return { ok: true };
  });

  /* --- katalog publik --- */
  route('GET', '/talents', ({ q }) => {
    let res = listed().map(p => talentRow(p));
    const cat = q.get('category'), s = trim(q.get('q'));
    if (cat && CATEGORIES.includes(cat)) res = res.filter(p => p.category === cat);
    if (s) res = res.filter(p => [p.brand, p.name, p.services, p.category, p.skills.join(' ')].some(v => like(v, s)));
    const sort = q.get('sort');
    if (sort === 'price_asc') res.sort((a, b) => a.rate_min - b.rate_min);
    else if (sort === 'price_desc') res.sort((a, b) => b.rate_min - a.rate_min);
    else if (sort === 'new') res.sort((a, b) => b.id - a.id);
    else res.sort((a, b) => b.rating - a.rating || b.jobs - a.jobs);
    res.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
    return res;
  });
  route('GET', '/featured', () => listed().filter(p => p.featured).map(p => talentRow(p)));
  route('GET', '/talents/<int:pid>', ({ params: [pid] }) => {
    const p0 = listed().find(p => p.user_id === +pid);
    if (!p0) err('Talent tidak ditemukan', 404);
    const p = talentRow(p0, true);
    p.reviews = DB.reviews.filter(r => r.partner_id === +pid).sort((a, b) => b.id - a.id).slice(0, 30)
      .map(r => { const o = byId('orders', r.order_id); return { rating: r.rating, comment: r.comment, created_at: r.created_at, name: (userById(r.customer_id) || {}).name, event_type: o ? o.event_type : '' }; });
    p.media = DB.media.filter(m => m.partner_id === +pid).sort((a, b) => b.id - a.id).map(m => ({ id: m.id, kind: m.kind, url: m.url, caption: m.caption }));
    p.similar = listed().filter(x => x.category === p.category && x.user_id !== p.id).slice(0, 4).map(x => talentRow(x));
    if (p.similar.length < 3) p.similar = p.similar.concat(listed().filter(x => x.category !== p.category && x.user_id !== p.id).slice(0, 3 - p.similar.length).map(x => talentRow(x)));
    return p;
  });
  route('GET', '/talents/<int:pid>/schedule', ({ q, params: [pid] }) => { const [a, b] = monthRange(q.get('month')); return busyList(pid, a, b).map(x => slotJson(x)); });
  route('GET', '/talents/<int:pid>/availability', ({ q, params: [pid] }) => {
    const st = toDT(q.get('date'), q.get('time')), durS = q.get('duration') || '1';
    if (!st || !/^\d+$/.test(durS)) err('Tanggal/jam tidak valid');
    const c = findConflict(pid, st, addH(st, +durS)), day = ymd(st);
    return { available: !c, message: c ? conflictMsg(c) : tr('Jadwal tersedia'), day: busyList(pid, day, day).filter(x => ymd(x.start) === day || ymd(x.end) === day).map(x => slotJson(x)) };
  });

  /* --- customer --- */
  route('POST', '/orders', { auth: 'customer' }, ({ d, user }) => {
    const p = listed().find(x => x.user_id === intOr0(d.partner_id));
    if (!p) err('Talent tidak ditemukan');
    const tier = tierOf(d.event_type);
    if (!tier) err('Pilih jenis acara');
    const ev = parseDate(d.event_date);
    if (!ev) err('Tanggal acara wajib diisi');
    if (ymd(ev) < today()) err('Tanggal acara tidak boleh di masa lalu');
    if (!/^\d{2}:\d{2}$/.test(str(d.event_time))) err('Jam mulai wajib diisi');
    const dur = intOr0(d.duration);
    if (!(dur >= 1 && dur <= 12)) err('Durasi 1–12 jam');
    const loc = trim(d.location), detail = trim(d.perform_detail);
    if (loc.length < 5) err('Lokasi acara wajib diisi lengkap');
    if (detail.length < 10) err('Detail perform wajib diisi (minimal 10 karakter)');
    const st = toDT(ymd(ev), d.event_time); if (!st) err('Jam mulai wajib diisi');
    const c = findConflict(p.user_id, st, addH(st, dur));
    if (c) throw new HttpErr(conflictMsg(c), 409, null, true);
    const rateHour = ratesOf(p)[tier], pr = pricing(rateHour * dur, p.category);
    const o = insert('orders', { code: newCode(), kind: 'jasa', customer_id: user.id, partner_id: p.user_id, event_type: d.event_type, rate_tier: tier, rate_hour: rateHour, event_date: ymd(ev),
      event_time: d.event_time, duration: dur, location: loc, perform_detail: detail, notes: trim(d.notes), amount: pr.subtotal, platform_fee: pr.platform_fee, ppn: pr.ppn,
      total: pr.total, status: 'menunggu_pembayaran', pay_type: 'penuh', pay_method: null, pay_channel: null, paid_at: null,
      proof: null, proof_sender: null, proof_bank: null, proof_at: null, pay_note: null, created_at: now(), updated_at: now() });
    return { id: o.id };
  });
  const myOrder = (oid, user) => DB.orders.find(o => o.id === +oid && o.customer_id === user.id) || null;
  route('GET', '/orders/<int:oid>', { auth: 'customer' }, ({ params: [oid], user }) => { const o = myOrder(oid, user); if (!o) err('Pesanan tidak ditemukan', 404); return orderFull(orderRow(o)); });
  route('GET', '/my/orders', { auth: 'customer' }, ({ user }) => orderRows(o => o.customer_id === user.id));

  /* kirim bukti transfer ke rekening PT (pembayaran penuh atau cicilan termin) */
  route('POST', '/orders/<int:oid>/transfer', { auth: 'customer' }, async ({ d, files, params: [oid], user }) => {
    const o = myOrder(oid, user); if (!o) err('Pesanan tidak ditemukan', 404);
    const sender = trim(d.sender_name), bank = trim(d.sender_bank);
    if (sender.length < 3) err('Nama pemilik rekening pengirim wajib diisi');
    if (bank.length < 2) err('Bank pengirim wajib diisi');
    if (!isFile(files.proof)) err('Unggah foto bukti transfer');
    let target;
    if (d.installment_id) {
      target = DB.installments.find(i => i.id === intOr0(d.installment_id) && i.order_id === o.id);
      if (!target || target.status === 'lunas') err('Cicilan tidak ditemukan atau sudah lunas');
      if (target.status === 'menunggu_verifikasi') err('Bukti transfer sudah dikirim, menunggu verifikasi admin');
      if (['dibatalkan'].includes(o.status)) err('Pesanan ini sudah dibayar / tidak dapat dibayar');
    } else {
      if (o.status === 'menunggu_verifikasi') err('Bukti transfer sudah dikirim, menunggu verifikasi admin');
      if (o.status !== 'menunggu_pembayaran' || o.pay_type === 'termin') err('Pesanan ini sudah dibayar / tidak dapat dibayar');
      target = o;
    }
    const url = await saveImage(files.proof, 'Format bukti transfer harus JPG, PNG atau WEBP');
    const old = target.proof;
    Object.assign(target, { proof: url, proof_sender: sender, proof_bank: bank, proof_at: now(), pay_note: null, status: 'menunggu_verifikasi' });
    if (target === o) o.updated_at = now();
    await delFile(old);
    return { ok: true };
  });

  route('POST', '/orders/<int:oid>/cancel', { auth: 'customer' }, ({ params: [oid], user }) => {
    const o = myOrder(oid, user);
    if (!o || o.status !== 'menunggu_pembayaran' || DB.installments.some(i => i.order_id === o.id && i.status !== 'belum')) err('Pesanan tidak dapat dibatalkan');
    Object.assign(o, { status: 'dibatalkan', updated_at: now() });
    DB.termin_apps.filter(t => t.order_id === o.id).forEach(t => t.status = 'dibatalkan');
    return { ok: true };
  });

  route('POST', '/orders/<int:oid>/termin', { auth: 'customer' }, ({ d, params: [oid], user }) => {
    const o = myOrder(oid, user); if (!o) err('Pesanan tidak ditemukan', 404);
    if (o.status !== 'menunggu_pembayaran') err('Pesanan ini sudah dibayar / tidak dapat dibayar');
    if ((o.total || o.amount) < TERMIN_MIN) err('Pembayaran termin hanya untuk transaksi minimal Rp {n}', 400, { n: thousands(TERMIN_MIN) });
    const ex = terminOf(o.id);
    if (ex && !['ditolak', 'dibatalkan'].includes(ex.status)) err('Pengajuan termin untuk pesanan ini sudah ada');
    const v = {}; for (const k of TERMIN_FIELDS) v[k] = trim(d[k]);
    if (v.company_name.length < 3) err('Nama perusahaan wajib diisi');
    if (v.company_address.length < 10) err('Alamat perusahaan wajib diisi lengkap');
    if (v.owner_name.length < 3) err('Nama owner / direktur wajib diisi');
    if (!PHONE_RE.test(v.owner_phone)) err('Nomor telepon owner tidak valid');
    if (v.owner_email && !EMAIL_RE.test(v.owner_email)) err('Email owner tidak valid');
    if (v.pic_name.length < 3) err('Nama penanggung jawab wajib diisi');
    if (!PHONE_RE.test(v.pic_phone)) err('Nomor telepon penanggung jawab tidak valid');
    if (!EMAIL_RE.test(v.pic_email)) err('Email penanggung jawab tidak valid');
    if (!(v.plan in TERMIN_PLANS)) err('Pilih skema termin');
    if (ex) DB.termin_apps = DB.termin_apps.filter(t => t.id !== ex.id);
    insert('termin_apps', { order_id: o.id, customer_id: user.id, ...v, status: 'menunggu_verifikasi', call_note: null, called_at: null, admin_note: null, decided_at: null,
      contract_no: null, signed_name: null, signature: null, signed_at: null, created_at: now(), updated_at: now() });
    Object.assign(o, { pay_type: 'termin', updated_at: now() });
    return { ok: true };
  });
  route('GET', '/orders/<int:oid>/contract', { auth: 'customer' }, ({ params: [oid], user }) => {
    const o0 = myOrder(oid, user); if (!o0) err('Pesanan tidak ditemukan', 404);
    const o = orderFull(orderRow(o0));
    if (!o.termin || !['disetujui', 'kontrak_ditandatangani'].includes(o.termin.status)) err('Kontrak belum tersedia. Menunggu persetujuan tim ProTalent');
    o.signature = (terminOf(o0.id) || {}).signature || null;
    return o;
  });
  route('POST', '/orders/<int:oid>/termin/sign', { auth: 'customer' }, ({ d, params: [oid], user }) => {
    const o = myOrder(oid, user), t = terminOf(oid);
    if (!o || !t) err('Pesanan tidak ditemukan', 404);
    if (t.status !== 'disetujui') err('Kontrak belum dapat ditandatangani');
    const name = trim(d.signed_name), sig = str(d.signature);
    if (name.length < 3) err('Ketik nama lengkap penanda tangan');
    if (!sig.startsWith('data:image/png;base64,') || sig.length < 1500) err('Bubuhkan tanda tangan pada kotak yang tersedia');
    if (!truthy(d.agree)) err('Centang persetujuan syarat & ketentuan kontrak');
    const signed = today();
    DB.installments = DB.installments.filter(i => i.order_id !== o.id);
    for (const it of terminPreview(o, t.plan))
      insert('installments', { order_id: o.id, seq: it.seq, percent: it.percent, amount: it.amount, due_date: dueDate(it.rule, o, signed), status: 'belum',
        proof: null, proof_sender: null, proof_bank: null, proof_at: null, pay_note: null, paid_at: null });
    const n = new Date();
    Object.assign(t, { status: 'kontrak_ditandatangani', signed_name: name, signature: sig.slice(0, 400000), signed_at: now(),
      contract_no: `PT/KTR/${n.getFullYear()}${pad(n.getMonth() + 1)}/${String(o.id).padStart(5, '0')}`, updated_at: now() });
    return { ok: true };
  });
  route('POST', '/orders/<int:oid>/complete', { auth: 'customer' }, ({ params: [oid], user }) => {
    const o = myOrder(oid, user);
    if (!o || o.status !== 'dibayar') err('Pesanan belum dapat diselesaikan');
    if (!eventPassed(o)) err('Acara belum berlangsung');
    Object.assign(o, { status: 'selesai', updated_at: now() });
    return { ok: true };
  });
  route('POST', '/orders/<int:oid>/review', { auth: 'customer' }, ({ d, params: [oid], user }) => {
    const o = myOrder(oid, user); if (!o) err('Pesanan tidak ditemukan', 404);
    if (o.status !== 'selesai') err('Ulasan hanya bisa diberikan setelah layanan selesai');
    if (DB.reviews.some(r => r.order_id === o.id)) err('Anda sudah memberi ulasan untuk pesanan ini');
    const rating = intOr0(d.rating);
    if (!(rating >= 1 && rating <= 5)) err('Pilih rating 1–5 bintang');
    const comment = trim(d.comment);
    if (comment.length < 5) err('Tulis ulasan minimal 5 karakter');
    insert('reviews', { order_id: o.id, customer_id: user.id, partner_id: o.partner_id, rating, comment: comment.slice(0, 1000), created_at: now() });
    return { ok: true };
  });

  /* --- talent --- */
  route('GET', '/talent/dashboard', { auth: 'talent' }, ({ user }) => {
    const uid = user.id, p = talentOf(uid);
    const orders = orderRows(o => o.partner_id === uid && ['dibayar', 'selesai'].includes(o.status))
      .map(o => { delete o.customer_phone; delete o.customer_email; delete o.proof; return o; });
    const rv = DB.reviews.filter(r => r.partner_id === uid).sort((a, b) => b.id - a.id).map(r => ({ ...r, name: (userById(r.customer_id) || {}).name }));
    const td = today(), mo = td.slice(0, 7);
    const upcoming = orders.filter(o => o.status === 'dibayar' && o.event_date >= td).sort((a, b) => (a.event_date + a.event_time).localeCompare(b.event_date + b.event_time));
    return { me: { ...meData(uid), ...talentRow(p) }, orders, upcoming, reviews: rv,
      stats: { upcoming: upcoming.length, this_month: orders.filter(o => o.event_date.slice(0, 7) === mo && o.status !== 'dibatalkan').length,
        done: orders.filter(o => o.status === 'selesai').length, rating: talentRow(p).rating, review_count: rv.length,
        blocked: DB.schedules.filter(s => s.partner_id === uid && s.date >= td).length } };
  });
  route('GET', '/talent/schedule', { auth: 'talent' }, ({ q, user }) => { const [a, b] = monthRange(q.get('month')); return busyList(user.id, a, b).map(x => slotJson(x, true)); });
  route('POST', '/talent/schedule', { auth: 'talent' }, ({ d, user }) => {
    const day = parseDate(d.date); if (!day) err('Tanggal wajib diisi');
    const allDay = truthy(d.all_day), stt = d.start_time || '00:00', ent = d.end_time || '23:59';
    if (!allDay) {
      if (!(/^\d{2}:\d{2}$/.test(stt) && /^\d{2}:\d{2}$/.test(ent))) err('Jam mulai & selesai wajib diisi');
      if (stt === ent) err('Jam selesai harus berbeda dari jam mulai');
    }
    const ds = ymd(day), st = toDT(ds, allDay ? '00:00' : stt);
    let en = allDay ? addD(st, 1) : toDT(ds, ent);
    if (!st || !en) err('Jam mulai & selesai wajib diisi');
    if (en <= st) en = addD(en, 1);
    const c = findConflict(user.id, st, en);
    if (c) {
      const when = `${dmHM(c.start)}–${hm(c.end)}`;
      if (c.kind === 'booking') err('Bentrok dengan pesanan {code} ({when})', 409, { code: c.code, when });
      err('Bentrok dengan jadwal blokir "{label}" ({when})', 409, { label: c.label, when });
    }
    insert('schedules', { partner_id: user.id, date: ds, start_time: stt, end_time: ent, all_day: allDay ? 1 : 0, note: trim(d.note).slice(0, 100) || 'Tidak tersedia', created_at: now() });
    return { ok: true };
  });
  route('DELETE', '/talent/schedule/<int:sid>', { auth: 'talent' }, ({ params: [sid], user }) => { DB.schedules = DB.schedules.filter(s => !(s.id === +sid && s.partner_id === user.id)); return { ok: true }; });

  /* --- admin --- */
  function paymentItems() {
    const out = [];
    const base = o => { const r = orderRow(o); return r && { order_id: o.id, code: o.code, customer_name: r.customer_name, customer_phone: r.customer_phone, brand: r.brand,
      event_type: o.event_type, event_date: o.event_date, event_time: o.event_time, duration: o.duration, order_total: o.total }; };
    for (const o of DB.orders.filter(o => o.status === 'menunggu_verifikasi')) {
      const b = base(o); if (!b) continue;
      const st = toDT(o.event_date, o.event_time), c = st && findConflict(o.partner_id, st, addH(st, o.duration), o.id);
      out.push({ ...b, type: 'order', id: o.id, amount: o.total, label: 'Pembayaran penuh', proof: o.proof, sender: o.proof_sender, bank: o.proof_bank, submitted_at: o.proof_at, conflict: c ? conflictMsg(c) : null });
    }
    for (const i of DB.installments.filter(i => i.status === 'menunggu_verifikasi')) {
      const o = byId('orders', i.order_id); if (!o) continue;
      const b = base(o); if (!b) continue;
      let conflict = null;
      if (o.status === 'menunggu_pembayaran') { const st = toDT(o.event_date, o.event_time), c = st && findConflict(o.partner_id, st, addH(st, o.duration), o.id); conflict = c ? conflictMsg(c) : null; }
      out.push({ ...b, type: 'installment', id: i.id, amount: i.amount, label: `Termin ${i.seq} (${i.percent}%)`, seq: i.seq, proof: i.proof, sender: i.proof_sender, bank: i.proof_bank, submitted_at: i.proof_at, conflict });
    }
    return out.sort((a, b) => str(a.submitted_at).localeCompare(str(b.submitted_at)));
  }
  route('GET', '/admin/overview', { auth: 'admin' }, () => {
    const paid = DB.orders.filter(o => ['dibayar', 'selesai'].includes(o.status));
    const sum = (arr, k) => arr.reduce((a, o) => a + (o[k] || 0), 0);
    const payments = paymentItems();
    const s = { gmv: sum(paid, 'total'), fee: sum(paid, 'platform_fee'), ppn: sum(paid, 'ppn'), n: paid.length, pending_payments: payments.length,
      talents: DB.talents.filter(t => t.active).length, users: DB.users.filter(u => u.role === 'customer').length,
      upcoming: DB.orders.filter(o => o.status === 'dibayar' && o.event_date >= today()).length };
    const apps = [];
    for (const t of [...DB.termin_apps].sort((a, b) => b.id - a.id)) {
      const o = byId('orders', t.order_id), p = o && talentOf(o.partner_id), c = userById(t.customer_id);
      if (!o || !p || !c) continue;
      const a = { ...clone(t), code: o.code, total: o.total, amount: o.amount, kind: o.kind, event_date: o.event_date, event_time: o.event_time, event_type: o.event_type, location: o.location,
        order_status: o.status, brand: p.brand, customer_name: c.name, customer_email: c.email, customer_phone: c.phone };
      delete a.signature;
      a.installments = installmentsOf(t.order_id).map(i => { delete i.proof; return i; });
      a.preview = terminPreview(a, a.plan);
      apps.push(a);
    }
    return { stats: s, payments, termin: apps, orders: orderRows(() => true).slice(0, 60).map(o => { delete o.proof; return o; }) };
  });
  route('POST', '/admin/payments/<kind>/<int:id>/<action>', { auth: 'admin' }, ({ d, params: [kind, id, action] }) => {
    const target = kind === 'installment' ? byId('installments', id) : kind === 'order' ? byId('orders', id) : null;
    if (!target || target.status !== 'menunggu_verifikasi') err('Pembayaran tidak dalam status menunggu verifikasi');
    const o = kind === 'installment' ? byId('orders', target.order_id) : target;
    if (action === 'verify') {
      if (kind === 'order') { o.status = 'menunggu_pembayaran'; const e = lockOrderPaid(o); if (e) { o.status = 'menunggu_verifikasi'; throw new HttpErr(e, 409, null, true); } }
      else {
        if (o.status === 'menunggu_pembayaran') { const e = lockOrderPaid(o); if (e) throw new HttpErr(e, 409, null, true); }
        Object.assign(target, { status: 'lunas', paid_at: now() });
      }
    } else if (action === 'reject') {
      const note = trim(d.note).slice(0, 300);
      if (note.length < 5) err('Tulis alasan penolakan pembayaran');
      Object.assign(target, { status: kind === 'order' ? 'menunggu_pembayaran' : 'belum', pay_note: note });
      o.updated_at = now();
    } else err('Aksi tidak valid untuk status pesanan saat ini');
    return { ok: true };
  });
  route('POST', '/admin/orders/<int:oid>/complete', { auth: 'admin' }, ({ params: [oid] }) => {
    const o = byId('orders', oid); if (!o || o.status !== 'dibayar') err('Pesanan belum dapat diselesaikan');
    Object.assign(o, { status: 'selesai', updated_at: now() }); return { ok: true };
  });
  route('POST', '/admin/termin/<int:tid>/<action>', { auth: 'admin' }, ({ d, params: [tid, action] }) => {
    const t = byId('termin_apps', tid); if (!t) err('Pengajuan tidak ditemukan', 404);
    const note = trim(d.note).slice(0, 500);
    if (action === 'call' && ['menunggu_verifikasi', 'dihubungi'].includes(t.status)) {
      if (note.length < 5) err('Tulis catatan hasil panggilan verifikasi');
      Object.assign(t, { status: 'dihubungi', call_note: note, called_at: now(), updated_at: now() });
    } else if (action === 'approve' && t.status === 'dihubungi') Object.assign(t, { status: 'disetujui', admin_note: note, decided_at: now(), updated_at: now() });
    else if (action === 'reject' && ['menunggu_verifikasi', 'dihubungi'].includes(t.status)) {
      if (note.length < 5) err('Tulis alasan penolakan');
      Object.assign(t, { status: 'ditolak', admin_note: note, decided_at: now(), updated_at: now() });
      const o = byId('orders', t.order_id); if (o) Object.assign(o, { pay_type: 'penuh', updated_at: now() });
    } else err('Aksi tidak valid untuk status pengajuan saat ini');
    return { ok: true };
  });
  route('GET', '/admin/termin/<int:tid>/signature', { auth: 'admin' }, ({ params: [tid] }) => ({ signature: (byId('termin_apps', tid) || {}).signature || '' }));

  /* admin: kelola talent */
  function adminTalent(p) {
    const u = userById(p.user_id);
    return { ...talentRow(p, true), email: u.email, phone: u.phone, media: DB.media.filter(m => m.partner_id === p.user_id).sort((a, b) => b.id - a.id).map(clone),
      upcoming: DB.orders.filter(o => o.partner_id === p.user_id && o.status === 'dibayar' && o.event_date >= today()).length };
  }
  route('GET', '/admin/talents', { auth: 'admin' }, () => DB.talents.filter(p => userById(p.user_id)).sort((a, b) => b.user_id - a.user_id).map(adminTalent));
  route('GET', '/admin/talents/<int:pid>', { auth: 'admin' }, ({ params: [pid] }) => { const p = talentOf(pid); if (!p) err('Talent tidak ditemukan', 404); return adminTalent(p); });
  async function upsertTalent(pid, { d, files }) {
    const v = { category: trim(d.category), brand: trim(d.brand), name: trim(d.name), services: trim(d.services), bio: trim(d.bio), email: trim(d.email).toLowerCase(),
      phone: trim(d.phone), city: trim(d.city) || 'Yogyakarta', password: str(d.password), skills: trim(d.skills).slice(0, 400),
      experience: trim(d.experience).slice(0, 4000), education: trim(d.education).slice(0, 2000) };
    if (!CATEGORIES.includes(v.category)) err('Kategori talent wajib dipilih');
    if (v.brand.length < 2) err('Nama talent / nama panggung wajib diisi');
    if (v.name.length < 3) err('Nama minimal 3 karakter');
    if (!v.services) err('Jenis talent wajib diisi');
    if (words(v.services) > 50) err('Jenis talent maksimal 50 kata (sekarang {n} kata)', 400, { n: words(v.services) });
    if (words(v.bio) < 10) err('Bio wajib diisi minimal 10 kata');
    if (words(v.bio) > 500) err('Bio maksimal 500 kata (sekarang {n} kata)', 400, { n: words(v.bio) });
    const rateIn = (k, lbl) => { const v = str(d[k]).replace(/\./g, '').trim(); if (!/^\d+$/.test(v)) err('Tarif harus berupa angka'); const n = parseInt(v, 10); if (n < 50000) err('Tarif {t} minimal Rp 50.000', 400, { t: lbl }); return n; };
    const rate = rateIn('rate', 'Reguler'), rate_mini = rateIn('rate_mini', 'Mini Event'), rate_event = rateIn('rate_event', 'Event');
    if (!EMAIL_RE.test(v.email)) err('Format email tidak valid');
    if (v.phone && !PHONE_RE.test(v.phone)) err('Nomor telepon tidak valid (contoh: 081234567890)');
    const p = pid ? talentOf(pid) : null;
    if (pid && !p) err('Talent tidak ditemukan', 404);
    if (DB.users.some(u => u.email === v.email && (!p || u.id !== p.user_id))) err('Email sudah terdaftar, silakan masuk');
    if (!p || v.password) if (v.password.length < 6) err('Kata sandi login talent minimal 6 karakter');
    const photo = await saveImage(files.photo), cover = await saveImage(files.cover);
    const featured = truthy(d.featured) ? 1 : 0;
    if (p) {
      const u = userById(p.user_id);
      Object.assign(u, { name: v.name, email: v.email, phone: v.phone, city: v.city });
      if (v.password) { u.password = await hashPw(v.password); DB.tokens = DB.tokens.filter(t => t.user_id !== u.id); }
      const oldP = p.photo, oldC = p.cover;
      Object.assign(p, { category: v.category, brand: v.brand, services: v.services, bio: v.bio, rate, rate_mini, rate_event, skills: v.skills, experience: v.experience, education: v.education, featured,
        photo: photo || p.photo, cover: truthy(d.remove_cover) ? '' : (cover || p.cover) });
      if (photo) await delFile(oldP); if (cover || truthy(d.remove_cover)) await delFile(oldC);
      return { id: u.id };
    }
    const u = insert('users', { role: 'talent', name: v.name, email: v.email, phone: v.phone, password: await hashPw(v.password), city: v.city, address: '', created_at: now() });
    DB.talents.push({ user_id: u.id, category: v.category, brand: v.brand, services: v.services, bio: v.bio, rate, rate_mini, rate_event, skills: v.skills, experience: v.experience, education: v.education,
      photo: photo || svgURI(avatarSvg(v.brand, v.category.split(' ')[0])), cover: cover || '', featured, active: 1, created_at: now() });
    return { id: u.id };
  }
  route('POST', '/admin/talents', { auth: 'admin' }, ctx => upsertTalent(null, ctx));
  route('POST', '/admin/talents/<int:pid>', { auth: 'admin' }, ctx => upsertTalent(ctx.params[0], ctx));
  route('POST', '/admin/talents/<int:pid>/active', { auth: 'admin' }, ({ d, params: [pid] }) => {
    const p = talentOf(pid); if (!p) err('Talent tidak ditemukan', 404);
    p.active = truthy(d.active) ? 1 : 0;
    if (!p.active) DB.tokens = DB.tokens.filter(t => t.user_id !== p.user_id);
    return { ok: true, active: !!p.active };
  });
  route('POST', '/admin/talents/<int:pid>/media', { auth: 'admin' }, async ({ files, d, params: [pid] }) => {
    const p = talentOf(pid); if (!p) err('Talent tidak ditemukan', 404);
    const f = files.file;
    if (!isFile(f)) err('Pilih file foto atau video');
    if (DB.media.filter(m => m.partner_id === p.user_id).length >= MEDIA_LIMIT) err('Galeri maksimal {n} file, hapus beberapa terlebih dahulu', 400, { n: MEDIA_LIMIT });
    const ext = extOf(f); let kind, limit, lbl;
    if (ALLOWED_IMG.includes(ext)) [kind, limit, lbl] = ['photo', PHOTO_MAX, 'Foto maksimal 10 MB (file Anda {mb} MB)'];
    else if (ALLOWED_VID.includes(ext)) [kind, limit, lbl] = ['video', VIDEO_MAX, 'Video maksimal 50 MB (file Anda {mb} MB)'];
    else err('Format tidak didukung. Foto: JPG/PNG/WEBP/GIF · Video: MP4/WEBM/MOV');
    if (f.size > limit) err(lbl, 400, { mb: (f.size / 1048576).toFixed(1) });
    insert('media', { partner_id: p.user_id, kind, url: await putFile(f), caption: trim(d.caption).slice(0, 150), size: f.size, created_at: now() });
    return { ok: true, kind };
  });
  route('DELETE', '/admin/media/<int:mid>', { auth: 'admin' }, async ({ params: [mid] }) => {
    const m = byId('media', mid); if (!m) err('File tidak ditemukan', 404);
    await delFile(m.url); DB.media = DB.media.filter(x => x.id !== m.id); return { ok: true };
  });
  route('POST', '/admin/settings', { auth: 'admin' }, ({ d }) => {
    let wa = str(d.whatsapp).replace(/[^\d+]/g, '');
    if (wa) { if (!PHONE_RE.test(wa)) err('Nomor WhatsApp tidak valid (contoh: 081234567890)'); wa = wa.replace(/^\+/, '').replace(/^0/, '62'); }
    const v = { company_name: trim(d.company_name) || 'PT. SKALA ESTAT', bank: trim(d.bank), account_no: str(d.account_no).replace(/[\s-]/g, ''), account_name: trim(d.account_name), bank_branch: trim(d.bank_branch), whatsapp: wa };
    if (v.bank.length < 2) err('Nama bank wajib diisi');
    if (v.account_no && !/^\d{6,20}$/.test(v.account_no)) err('Nomor rekening hanya boleh berisi angka');
    if (v.account_name.length < 3) err('Nama pemilik rekening wajib diisi');
    DB.settings = v; return clone(v);
  });

  /* ================= data demo ================= */
  function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  async function seed() {
    const rnd = mulberry32(7), ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = arr => arr[Math.floor(rnd() * arr.length)];
    const pw = await hashPw('demo123'), phone = () => '08' + ri(1e9, 1e10 - 1);
    const user = o => insert('users', { city: 'Yogyakarta', address: '', created_at: now(), password: pw, ...o });
    user({ role: 'customer', name: 'Customer Demo', email: 'customer@demo.id', phone: '081234567890', address: 'Jl. Kaliurang Km 5, Sleman' });
    user({ role: 'admin', name: 'Admin ProTalent', email: 'admin@protalent.id', phone: '081100000000' });
    const reviewers = ['Rina Wulandari', 'Bagus Setiawan', 'Putri Anggraini', 'Dimas Ardiansyah'].map(nm => user({ role: 'customer', name: nm, email: nm.split(' ')[0].toLowerCase() + '@contoh.id', phone: phone() }).id);
    const comments = ['Penampilan sangat profesional, tamu-tamu puas sekali!', 'Tepat waktu, komunikatif, dan hasilnya melebihi ekspektasi.', 'Recommended banget untuk acara wedding.',
      'Suasana acara jadi hidup. Terima kasih!', 'Bagus, hanya sedikit terlambat saat setting.'];
    const td = new Date(); td.setHours(0, 0, 0, 0);
    const order = o => { const pr = pricing(o.amount, ''); return insert('orders', { kind: 'jasa', pay_type: 'penuh', notes: '', proof: null, proof_sender: null, proof_bank: null, proof_at: null, pay_note: null, platform_fee: pr.platform_fee, ppn: pr.ppn, total: pr.total, ...o }); };
    for (const s of D.SEED_TALENTS) {
      const u = user({ role: 'talent', name: s.name, email: s.email, phone: phone() }), uid = u.id;
      DB.talents.push({ user_id: uid, category: s.category, brand: s.brand, services: s.services, bio: s.bio, rate: s.rate, rate_mini: s.rate_mini, rate_event: s.rate_event, skills: s.skills, experience: s.experience,
        education: s.education, photo: svgURI(avatarSvg(s.brand, s.category.split(' ')[0])), cover: '', featured: s.featured ? 1 : 0, active: 1, created_at: now() });
      for (let k = 0, n = ri(2, 4); k < n; k++) {
        const cust = pick(reviewers), dur = ri(2, 4), when = now(addD(new Date(), -ri(5, 90))), et = pick(['Wedding', 'Corporate Event', 'Ulang Tahun']), tr_ = tierOf(et), rh = ratesOf(s)[tr_];
        const o = order({ code: newCode(), customer_id: cust, partner_id: uid, event_type: et, rate_tier: tr_, rate_hour: rh, event_date: when.slice(0, 10), event_time: '19:00',
          duration: dur, location: 'Yogyakarta', perform_detail: 'Tampil sesuai paket standar.', amount: rh * dur, status: 'selesai', pay_method: 'transfer', pay_channel: 'BCA', paid_at: when, created_at: when, updated_at: when });
        insert('reviews', { order_id: o.id, customer_id: cust, partner_id: uid, rating: pick([5, 5, 5, 4, 4]), comment: pick(comments), created_at: when });
      }
      if (s.email === 'dj@demo.id' || s.email === 'trio@demo.id')
        [[5, '00:00', '23:59', 'Job luar kota'], [9, '19:00', '23:00', 'Acara pribadi']].forEach(([dd, a, b, note], k) =>
          insert('schedules', { partner_id: uid, date: ymd(addD(td, dd + k)), start_time: a, end_time: b, all_day: a === '00:00' ? 1 : 0, note, created_at: now() }));
      if (s.email === 'dj@demo.id' || s.email === 'band@demo.id')
        order({ code: newCode(), customer_id: 1, partner_id: uid, event_type: 'Wedding', rate_tier: 'event', rate_hour: s.rate_event, event_date: ymd(addD(td, 14)), event_time: '18:30', duration: 3, location: 'Pendopo Agung Royal Ambarrukmo, Sleman',
          perform_detail: 'Resepsi wedding 300 tamu. Mohon playlist campuran pop Indonesia & top 40.', notes: 'Dress code hitam.', amount: s.rate_event * 3, status: 'dibayar', pay_method: 'transfer', pay_channel: 'BCA',
          paid_at: now(), created_at: now(), updated_at: now() });
      if (s.email === 'trio@demo.id') {
        const o = order({ code: newCode(), customer_id: 1, partner_id: uid, event_type: 'Lamaran / Engagement', rate_tier: 'reguler', rate_hour: s.rate, event_date: ymd(addD(td, 21)), event_time: '16:00', duration: 2, location: 'Rumah keluarga, Jl. Palagan Km 8, Sleman',
          perform_detail: 'Akustik untuk acara lamaran, 80 tamu, lagu pop romantis.', amount: s.rate * 2, status: 'menunggu_verifikasi', created_at: now(), updated_at: now() });
        Object.assign(o, { proof: svgURI(demoReceiptSvg('CUSTOMER DEMO', o.total, o.code)), proof_sender: 'Customer Demo', proof_bank: 'BCA', proof_at: now() });
      }
    }
  }
  function emptyDB() { const d = { version: DB_VERSION, seq: {}, settings: clone(D.COMPANY) }; TABLES.forEach(t => d[t] = []); return d; }

  /* ================= boot ================= */
  async function init() {
    idb = await openIDB();
    const stored = await kvGet('db');
    if (stored && stored.version === 2) {   // migrasi: tambah tarif Mini Event & Event, nomor WhatsApp
      for (const p of stored.talents) { if (!p.rate_mini) p.rate_mini = Math.round(p.rate * 1.5 / 50000) * 50000; if (!p.rate_event) p.rate_event = Math.round(p.rate * 2 / 50000) * 50000; }
      if (stored.settings && !('whatsapp' in stored.settings)) stored.settings.whatsapp = '';
      stored.version = DB_VERSION; DB = stored; await save();
    } else if (stored && stored.version === DB_VERSION) DB = stored;
    else { DB = emptyDB(); await seed(); await idbReq('files', 'readwrite', s => s.clear()); await save(); }
    await loadFiles();
  }
  READY = init().catch(e => { console.error('ProTalent: gagal memuat data', e); DB = emptyDB(); return seed(); });

  /* ================= dispatcher (pengganti fetch('/api/...')) ================= */
  async function handle(method, path, { body, form, lang, token } = {}) {
    await READY;
    LANG = (lang || 'id').toLowerCase().startsWith('en') ? 'en' : 'id';
    const [p, qs] = path.split('?');
    const q = new URLSearchParams(qs || '');
    let d = {}, files = {};
    if (form) { for (const [k, v] of form.entries()) { if (typeof v === 'object' && v && 'size' in v) files[k] = v; else d[k] = v; } }
    else if (body && typeof body === 'object') d = body;
    for (const r of R) {
      if (r.method !== method) continue;
      const m = p.match(r.re); if (!m) continue;
      const ctx = { q, d, files, token, params: m.slice(1), user: null };
      try {
        if (r.opts.auth) {
          const t = DB.tokens.find(x => x.token === token), u = t && userById(t.user_id);
          if (!u) err('Silakan masuk terlebih dahulu', 401);
          if (typeof r.opts.auth === 'string' && u.role !== r.opts.auth) err('Halaman ini bukan untuk jenis akun Anda', 403);
          ctx.user = u;
        }
        const out = await r.fn(ctx);
        if (method !== 'GET') await save();
        return { status: 200, data: resolveFiles(clone(out)) };
      } catch (e) {
        if (e instanceof HttpErr) { if (method !== 'GET') await save(); return { status: e.status, data: { error: e.raw ? e.msg : tr(e.msg, e.kw) } }; }
        console.error(e);
        return { status: 500, data: { error: LANG === 'en' ? 'Something went wrong, please try again' : 'Terjadi kesalahan, coba lagi' } };
      }
    }
    return { status: 404, data: { error: 'Not found' } };
  }
  async function reset() {
    await READY;
    for (const id of [...fileURL.keys()]) { URL.revokeObjectURL(fileURL.get(id)); fileURL.delete(id); }
    await idbReq('files', 'readwrite', s => s.clear());
    DB = emptyDB(); await seed(); await save();
  }
  return { handle, reset, tierOf, ready: () => READY };
})();
