/* ProTalent — Entertainment Marketplace · SPA PWA (vanilla JS)
   Bahasa: Indonesia (dasar) & English via t() + kamus di i18n.js · Tema: gelap / terang */
'use strict';

/* ================= helpers ================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rp = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const pct = r => Math.round(r * 100) + '%';
const ic = (n, cls = '') => `<i data-lucide="${n}" class="${cls}"></i>`;
const wc = s => ((s || '').trim().match(/\S+/g) || []).length;
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const formObj = f => Object.fromEntries(new FormData(f));
const mb = n => (n / 1048576).toFixed(1) + ' MB';

/* ================= i18n ================= */
let LANG = LS.getItem('pt_lang') || ((navigator.language || 'id').toLowerCase().startsWith('id') ? 'id' : 'en');
function t(s, v) {
  let out = (LANG === 'en' && window.I18N_EN && I18N_EN[s]) || s;
  if (v) out = out.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
  return out;
}
const locale = () => LANG === 'en' ? 'en-GB' : 'id-ID';
const fdate = s => s ? new Date(s.replace(' ', 'T')).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
const fdt = s => s ? new Date(s.replace(' ', 'T')).toLocaleString(locale(), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';
const longDate = s => new Date(s + 'T00:00').toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
function setLang(l) { LANG = l; LS.setItem('pt_lang', l); document.documentElement.lang = l; render(); }

/* ================= theme ================= */
let THEME = LS.getItem('pt_theme') || 'dark';
function applyTheme() {
  document.documentElement.dataset.theme = THEME;
  const m = $('meta[name=theme-color]'); if (m) m.content = THEME === 'dark' ? '#0F0D0A' : '#FFFFFF';
}
function setTheme(th) { THEME = th; LS.setItem('pt_theme', th); applyTheme(); drawer(); topbarRefresh(); icons(); }
applyTheme();

/* ================= constants ================= */
const CAT_ICON = { 'DJ': 'headphones', 'MC': 'mic', 'Band': 'drum', 'Solois Akustik': 'guitar', 'Duo Akustik': 'music-2', 'Trio Akustik': 'music-4', 'Lainnya': 'sparkles' };
const catName = c => t(c);
const catLabel = p => catName(p.category);
const catIcon = p => CAT_ICON[p.category] || 'star';
const company = () => (META && META.company && META.company.company_name) || 'PT. SKALA ESTAT';
const STATUS = {
  menunggu_pembayaran: ['Menunggu Pembayaran', 'b-wait'], menunggu_verifikasi: ['Menunggu Verifikasi Pembayaran', 'b-paid'],
  dibayar: ['Terkonfirmasi', 'b-proc'], selesai: ['Selesai', 'b-done'], ditolak: ['Ditolak', 'b-bad'], dibatalkan: ['Dibatalkan', 'b-bad']
};
const TSTATUS = {
  menunggu_verifikasi: ['Termin · Menunggu Verifikasi', 'b-wait'], dihubungi: ['Termin · Sedang Diverifikasi', 'b-paid'],
  disetujui: ['Termin · Siap Tanda Tangan', 'b-proc'], kontrak_ditandatangani: ['Termin · Kontrak Aktif', 'b-done'],
  ditolak: ['Termin · Ditolak', 'b-bad'], dibatalkan: ['Termin · Dibatalkan', 'b-bad']
};
const badge = s => `<span class="badge ${(STATUS[s] || ['', 'b-muted'])[1]}">${t((STATUS[s] || [s])[0])}</span>`;
const tbadge = s => s ? `<span class="badge ${(TSTATUS[s] || ['', 'b-muted'])[1]}">${t((TSTATUS[s] || [s])[0])}</span>` : '';
/* tarif bertingkat: Reguler · Mini Event · Event (jenis acara menentukan tarif) */
const TIERS = () => (META && META.rate_tiers) || [];
const tierOfType = ty => (TIERS().find(x => x.types.includes(ty)) || {}).key || null;
const tierName = k => t((TIERS().find(x => x.key === k) || {}).label || k);
const rateOf = (p, k) => (p.rates && p.rates[k]) || p.rate;
const TIER_ICON = { reguler: 'music-2', mini: 'building-2', event: 'sparkles' };
function rateTable(p, sel) {
  return `<div class="rates">${TIERS().map(x => `<div class="rate-row ${sel === x.key ? 'on' : ''}" data-tier="${x.key}"><span class="rate-ico">${ic(TIER_ICON[x.key])}</span>
    <div style="min-width:0;flex:1"><b>${t(x.label)}</b><small>${t(x.desc)}</small></div><div class="rate-val">${rp(rateOf(p, x.key))}<small>/${t('jam')}</small></div></div>`).join('')}</div>`;
}
/* ---------- WhatsApp admin ProTalent ---------- */
let WA_TEXT = '';
const waNumber = () => (META && META.company && META.company.whatsapp) || '';
const waHref = text => waNumber() ? `https://wa.me/${waNumber()}?text=${encodeURIComponent(text || t('Halo Admin ProTalent, saya ingin bertanya.'))}` : '';
const WA_SVG = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.65-4.95A8.5 8.5 0 1 1 7.95 19.35Z"/><path d="M9.5 8.8c.2 1.9 1.8 4.2 4.6 5.4l1.3-1.2 2 1-.4 1.6c-3.6.4-8.4-3.6-8.5-7.4l1.6-.5 1 2Z" fill="currentColor" stroke-width="1"/></svg>';
function waButton(text, label, cls = '') {
  const h = waHref(text);
  return h ? `<a class="btn wa-btn ${cls}" href="${h}" target="_blank" rel="noopener">${WA_SVG} ${label || t('Chat Admin via WhatsApp')}</a>`
    : `<button type="button" class="btn wa-btn ${cls}" onclick="toast(t('Nomor WhatsApp admin belum diatur'), true)">${WA_SVG} ${label || t('Chat Admin via WhatsApp')}</button>`;
}
function updateWaFab() {
  let el = document.getElementById('wafab');
  if (!el) { el = document.createElement('a'); el.id = 'wafab'; el.className = 'wa-fab'; el.target = '_blank'; el.rel = 'noopener'; el.innerHTML = WA_SVG + `<span></span>`; document.body.appendChild(el); }
  const hide = ME && ME.role === 'admin';
  el.hidden = !!hide;
  const h = waHref(WA_TEXT);
  el.setAttribute('aria-label', t('Chat Admin via WhatsApp')); el.title = t('Chat Admin via WhatsApp');
  el.querySelector('span').textContent = t('Chat Admin');
  if (h) { el.href = h; el.onclick = null; } else { el.removeAttribute('href'); el.onclick = () => toast(t('Nomor WhatsApp admin belum diatur'), true); }
}
const MONTHS_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
let ME = null, META = null, deferredInstall = null;

const LOGO_MARK = `<svg viewBox="30 20 500 545" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>
  <linearGradient id="ptB" x1=".15" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#FBE39A"/><stop offset=".45" stop-color="#E9BF5C"/><stop offset="1" stop-color="#D9A23A"/></linearGradient>
  <linearGradient id="ptS" x1=".6" y1="0" x2=".2" y2="1"><stop offset="0" stop-color="#C99A3C"/><stop offset=".55" stop-color="#A8792A"/><stop offset="1" stop-color="#8A5F17"/></linearGradient></defs>
  <path fill="url(#ptS)" d="M120 165 L226 117 L150 551 L45 551 Z"/>
  <path fill="url(#ptB)" d="M262 34 L398 34 C470 34 516 92 516 196 C516 300 462 372 384 372 L198 372 L212 290 L352 290 C392 290 413 254 413 200 C413 146 392 116 352 116 L248 116 Z"/>
  <path style="fill:var(--spark)" d="M325 158 C329 194 337 201 372 205 C337 209 329 216 325 252 C321 216 313 209 278 205 C313 201 321 194 325 158 Z"/></svg>`;
const wordmark = (tag = true) => `<span><span class="wordmark"><b>PRO</b>TALENT</span>${tag ? '<span class="tagline">Entertainment Marketplace</span>' : ''}</span>`;
const logo = (tag = true) => `<span class="logo"><span class="mark">${LOGO_MARK}</span>${wordmark(tag)}</span>`;

/* ================= core ================= */
async function api(path, { method = 'GET', body, form } = {}) {
  /* tidak ada server: permintaan diproses PT_SERVER (js/server.js) langsung di browser */
  const tok = LS.getItem('pt_token');
  const r = await PT_SERVER.handle(method, path, { body: body ? JSON.parse(JSON.stringify(body)) : undefined, form, lang: LANG, token: tok });
  const d = r.data || {};
  if (r.status === 401 && tok) { LS.removeItem('pt_token'); ME = null; }
  if (r.status >= 300) throw new Error(d.error || t('Terjadi kesalahan, coba lagi'));
  return d;
}
function toast(msg, isErr = false) {
  const el = $('#toast'); el.textContent = msg; el.className = 'toast show' + (isErr ? ' err' : '');
  clearTimeout(el._t); el._t = setTimeout(() => el.className = 'toast', 3400);
}
const icons = () => window.lucide && lucide.createIcons();
const go = h => { if (location.hash === h) render(); else location.hash = h; };
function setSession(d) { LS.setItem('pt_token', d.token); ME = d.user; }
async function logout() { try { await api('/logout', { method: 'POST' }); } catch (e) { } LS.removeItem('pt_token'); ME = null; toast(t('Anda telah keluar')); go('#/'); }
function stars(r, cls = '') { let s = ''; for (let i = 1; i <= 5; i++) s += `<span class="${i <= Math.round(r) ? 'on' : ''}">★</span>`; return `<span class="stars ${cls}">${s}</span>`; }
async function busy(btn, fn) {
  if (!btn) return fn().catch(e => toast(e.message, true));
  const old = btn.innerHTML; btn.disabled = true; btn.innerHTML = t('Memproses…');
  try { await fn(); } catch (e) { toast(e.message, true); } finally { if (document.body.contains(btn)) { btn.disabled = false; btn.innerHTML = old; icons(); } }
}
function counter(input, out, max) {
  const upd = () => { const n = wc(input.value); out.innerHTML = `<span class="${n > max ? 'over' : ''}">${t('{n}/{max} kata', { n, max })}</span>`; };
  input.addEventListener('input', upd); upd();
}
function openModal(html, wide = false) { $('#modalBox').className = 'modal-box' + (wide ? ' wide' : ''); $('#modalBox').innerHTML = html; $('#modal').classList.add('show'); icons(); }
function closeModal() { $('#modal').classList.remove('show'); }
/* pengganti confirm(): dialog di dalam halaman, mengembalikan Promise<boolean> */
function ask(msg) {
  return new Promise(res => {
    openModal(`<h3>${t('Konfirmasi')}</h3><p style="margin:12px 0 18px">${esc(msg)}</p>
      <div class="row"><button type="button" class="btn ghost" id="askNo">${t('Batal')}</button><button type="button" class="btn" style="flex:1" id="askYes">${t('Ya, lanjutkan')}</button></div>`);
    const done = v => { closeModal(); res(v); };
    $('#askYes').onclick = () => done(true); $('#askNo').onclick = () => done(false);
    $('#modal').addEventListener('click', function f(e) { if (e.target === this) { this.removeEventListener('click', f); res(false); } });
  });
}
const inFrame = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
function openDrawer() { drawer(); icons(); $('#drawer').classList.add('show'); $('#overlay').classList.add('show'); }
function closeDrawer() { $('#drawer').classList.remove('show'); $('#overlay').classList.remove('show'); }
const home = () => !ME ? '#/' : ME.role === 'admin' ? '#/admin' : ME.role === 'talent' ? '#/talent' : '#/home';
const empty = (msg, icon = 'inbox') => `<div class="empty">${ic(icon)}${msg}</div>`;

/* ================= shell ================= */
function langBtn() { return `<button class="lang-btn" onclick="setLang(LANG==='id'?'en':'id')" title="${t('Bahasa')}"><span class="${LANG === 'id' ? 'on' : ''}">ID</span>/<span class="${LANG === 'en' ? 'on' : ''}">EN</span></button>`; }
function themeBtn() { return `<button class="icon-btn" onclick="setTheme(THEME==='dark'?'light':'dark')" title="${THEME === 'dark' ? t('Mode terang') : t('Mode gelap')}">${ic(THEME === 'dark' ? 'sun' : 'moon')}</button>`; }
function navItems() {
  if (ME && ME.role === 'talent') return [['#/talent', 'layout-dashboard', 'Ringkasan'], ['#/talent/pesanan', 'clipboard-list', 'Pesanan'], ['#/talent/kalender', 'calendar-days', 'Kalender'], [`#/profil/${ME.id}`, 'user-round', 'Profil'], ['#/account', 'circle-user', 'Akun']];
  if (ME && ME.role === 'admin') return [['#/admin', 'shield-check', 'Admin'], ['#/admin/talent', 'users', 'Talent'], ['#/marketplace', 'compass', 'Jelajah'], ['#/account', 'circle-user', 'Akun']];
  return [['#/home', 'house', 'Beranda'], ['#/marketplace', 'compass', 'Jelajah'], ['#/orders', 'receipt-text', 'Pesanan'], ['#/account', 'circle-user', 'Akun']];
}
function isOn(href) {
  const h = location.hash || '#/';
  const cands = [...navItems().map(x => x[0]), '#/home', '#/marketplace', '#/about', '#/career', '#/upscale', '#/login', '#/register/customer', '#/orders', '#/account'];
  const best = cands.filter(c => h === c || h.startsWith(c + '/')).sort((a, b) => b.length - a.length)[0];
  return best === href;
}
function acctBtn() {
  if (!ME) return `<a class="btn sm" href="#/login">${t('Masuk')}</a>`;
  return `<a class="icon-btn" href="${ME.role === 'customer' ? '#/orders' : home()}" title="${t('Akun')}">${ic(ME.role === 'customer' ? 'receipt-text' : 'layout-dashboard')}</a>`;
}
function topbar() {
  const desk = [['#/home', 'Halaman Utama'], ['#/marketplace', 'Marketplace'], ['#/about', 'About Us']];
  return `<header class="topbar"><div class="in">
    <button class="icon-btn menu-btn" onclick="openDrawer()" aria-label="${t('Buka menu')}">${ic('menu')}</button>
    <a href="${ME ? home() : '#/home'}" style="margin-left:4px">${logo()}</a>
    <nav class="topnav">${desk.map(([h, l]) => `<a href="${h}" class="${isOn(h) ? 'on' : ''}">${t(l)}</a>`).join('')}</nav>
    <div class="tb-right" id="tbr"></div></div></header>`;
}
function topbarRefresh() { const el = $('#tbr'); if (el) el.innerHTML = langBtn() + themeBtn() + `<span class="tb-acct">${acctBtn()}</span>`; }
function bottomnav() {
  return `<nav class="bottomnav"><div class="in">${navItems().map(([h, i, l]) => `<a href="${h}" class="${isOn(h) ? 'on' : ''}">${ic(i)}<span>${t(l)}</span></a>`).join('')}</div>
    <div class="company-bar">© ${new Date().getFullYear()} <b>${esc(company())}</b> · ProTalent</div></nav>`;
}
function drawer() {
  const a = (href, icon, label) => `<a href="${href}" class="${isOn(href) ? 'on' : ''}">${ic(icon)} ${t(label)}</a>`;
  let acc = '';
  if (!ME) acc = a('#/login', 'log-in', 'Masuk') + a('#/register/customer', 'user-plus', 'Daftar sebagai Customer');
  else if (ME.role === 'customer') acc = a('#/orders', 'receipt-text', 'Pesanan Saya') + a('#/account', 'circle-user', 'Akun Saya');
  else if (ME.role === 'admin') acc = a('#/admin', 'shield-check', 'Panel Admin') + a('#/admin/talent', 'users', 'Kelola Talent') + a('#/admin/talent/new', 'user-plus', 'Tambah Talent') + a('#/account', 'circle-user', 'Akun Saya');
  else acc = a('#/talent', 'layout-dashboard', 'Dashboard Talent') + a('#/talent/kalender', 'calendar-days', 'Kalender Ketersediaan') + a('#/profil/' + ME.id, 'user-round', 'Profil Publik Saya') + a('#/account', 'circle-user', 'Akun Saya');
  const role = ME ? (ME.role === 'customer' ? t('Customer') : ME.role === 'admin' ? t('Admin ProTalent') : `${t('Talent')} · ${esc(catLabel(ME))}`) : '';
  const user = ME ? `<div class="drawer-user">${ME.photo ? `<img class="av" src="${esc(ME.photo)}" alt="">` : `<span class="av">${esc(ME.name[0])}</span>`}<div><b>${esc(ME.brand || ME.name)}</b><div class="muted" style="font-size:12px">${role}</div></div></div>` : '';
  $('#drawer').innerHTML = `
    <div class="drawer-head">${logo()}<button class="icon-btn sm" onclick="closeDrawer()" aria-label="${t('Tutup')}">${ic('x')}</button></div>
    ${user}
    <nav>
      <div class="label">${t('Menu')}</div>
      ${a('#/home', 'house', 'Halaman Utama')}${a('#/marketplace', 'store', 'Marketplace')}
      ${a('#/about', 'info', 'About Us')}${a('#/career', 'briefcase', 'Career')}${a('#/upscale', 'sparkles', 'Powered by Upscale')}
      <div class="label">${t('Akun')}</div>${acc}
      ${ME ? `<button onclick="logout()">${ic('log-out')} ${t('Keluar')}</button>` : ''}
      <div class="label">${t('Tampilan')}</div>
      <div class="setting-row"><span>${t('Tema')}</span><div class="seg"><button class="${THEME === 'dark' ? 'on' : ''}" onclick="setTheme('dark')">${ic('moon')} ${t('Gelap')}</button><button class="${THEME === 'light' ? 'on' : ''}" onclick="setTheme('light')">${ic('sun')} ${t('Terang')}</button></div></div>
      <div class="setting-row"><span>${t('Bahasa')}</span><div class="seg"><button class="${LANG === 'id' ? 'on' : ''}" onclick="setLang('id')">ID</button><button class="${LANG === 'en' ? 'on' : ''}" onclick="setLang('en')">EN</button></div></div>
      ${deferredInstall ? `<button onclick="installApp()">${ic('download')} ${t('Install Aplikasi')}</button>` : ''}
    </nav>
    <div class="drawer-foot">© ${new Date().getFullYear()} <b>${esc(company())}</b><br>ProTalent · Powered by <b>Upscale</b></div>`;
}
function app(html, { bare = false } = {}) {
  $('#app').innerHTML = (bare ? '' : topbar()) + `<main>${html}</main>` + (bare ? '' : bottomnav());
  topbarRefresh(); drawer(); icons();
}
function footer() { return `<footer class="foot">${logo(false)}<span>© ${new Date().getFullYear()} <b>${esc(company())}</b> · ProTalent Entertainment Marketplace · Powered by <b>Upscale</b></span></footer>`; }
function need(role) {
  if (!ME) { toast(t('Silakan masuk terlebih dahulu'), true); go('#/login'); return false; }
  if (role && ME.role !== role) { toast(role === 'customer' ? t('Fitur ini untuk akun Customer') : t('Halaman ini bukan untuk jenis akun Anda'), true); go(home()); return false; }
  return true;
}
/* ================= shared components ================= */
function pCard(p) {
  return `<a class="pcard" href="#/profil/${p.id}">
    <div class="pimg"><img src="${esc(p.photo)}" loading="lazy" alt="${esc(p.brand)}">${p.featured ? `<span class="chip-turbo">${ic('star')} ${t('UNGGULAN')}</span>` : ''}</div>
    <div class="pbody"><span class="cat">${ic(catIcon(p))} ${esc(catLabel(p))}</span><h4>${esc(p.brand)}</h4>
      <div class="meta">${stars(p.rating)} <span>${p.rating || '–'} (${p.review_count})</span></div>
      <div class="price">${t('mulai')} <b>${rp(p.rate_min)}</b>/${t('jam')}</div></div></a>`;
}
function catGrid() {
  return `<div class="cats"><a class="catbox" href="#/marketplace"><div class="ci">${ic('layout-grid')}</div>${t('Semua Talent')}</a>
    ${META.categories.map(c => `<a class="catbox" href="#/marketplace/${encodeURIComponent(c)}"><div class="ci">${ic(CAT_ICON[c])}</div>${catName(c)}</a>`).join('')}</div>`;
}
function featuredStrip(list) {
  if (!list.length) return '';
  return `<section class="section"><div class="sec-head"><div><div class="eyebrow">${ic('star')} ${t('Pilihan Tim ProTalent')}</div><h2 style="margin-top:6px">${t('Talent Unggulan')}</h2></div></div>
    <div class="hscroll">${list.map(pCard).join('')}</div></section>`;
}
function calcPrice(sub, category) {
  const fee = (META.fee_exempt || []).includes(category) ? 0 : Math.round(sub * META.customer_fee);
  const ppn = Math.round((sub + fee) * META.ppn_rate);
  return { subtotal: sub, platform_fee: fee, ppn, total: sub + fee + ppn };
}
function breakdown(o) {
  return `<dl class="sum">${o.rate_tier && o.rate_hour ? `<dt>${t('Tarif {t}', { t: tierName(o.rate_tier) })}</dt><dd>${rp(o.rate_hour)} × ${o.duration} ${t('jam')}</dd>` : ''}<dt>${t('Subtotal')}</dt><dd>${rp(o.amount ?? o.subtotal)}</dd>
    ${o.platform_fee ? `<dt>${t('Platform fee')} (${pct(META.customer_fee)})</dt><dd>${rp(o.platform_fee)}</dd>` : ''}
    <dt>PPN (${pct(META.ppn_rate)})</dt><dd>${rp(o.ppn)}</dd></dl>
    <div class="total"><span>${t('Total pembayaran')}</span><b>${rp(o.total)}</b></div>`;
}
const ruleText = r => r === 'sign' ? t('Saat kontrak ditandatangani') : r === 'h-7' ? t('H-7 sebelum acara') : t('H+7 setelah acara');

/* ================= calendar ================= */
function mountCalendar(el, opt) {
  const today = ymd(new Date());
  let cur = new Date(); cur.setDate(1);
  if (opt.start) { const d = new Date(opt.start + 'T00:00'); cur = new Date(d.getFullYear(), d.getMonth(), 1); }
  let sel = opt.start || today, slots = [];
  const dayList = d => slots.filter(x => x.date === d || (x.end_date === d && x.end !== '00:00' && x.date !== d));
  async function draw() {
    el.innerHTML = `<div class="muted" style="padding:20px;text-align:center">${t('Memuat jadwal…')}</div>`;
    try { slots = await opt.load(`${cur.getFullYear()}-${pad(cur.getMonth() + 1)}`); } catch (e) { el.innerHTML = `<div class="alert bad">${esc(e.message)}</div>`; return; }
    const y = cur.getFullYear(), m = cur.getMonth(), days = new Date(y, m + 1, 0).getDate(), lead = (new Date(y, m, 1).getDay() + 6) % 7;
    const dows = LANG === 'en' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    let cells = dows.map(d => `<div class="cal-dow">${d}</div>`).join('') + '<div></div>'.repeat(lead);
    for (let i = 1; i <= days; i++) {
      const d = `${y}-${pad(m + 1)}-${pad(i)}`, ev = dayList(d);
      const full = ev.some(e => e.all_day);
      const cls = ['cal-d', d < today ? 'past' : '', d === today ? 'today' : '', d === sel ? 'sel' : '', full ? 'full' : ev.length ? 'busy' : ''].join(' ');
      cells += `<button type="button" class="${cls}" data-d="${d}"><span>${i}</span><div class="dots">${ev.slice(0, 3).map(e => `<i class="${e.kind === 'booking' ? 'db' : 'dx'}"></i>`).join('')}</div></button>`;
    }
    el.innerHTML = `<div class="cal"><div class="cal-head"><button type="button" class="icon-btn sm" data-nav="-1" aria-label="${t('Bulan sebelumnya')}">${ic('chevron-left')}</button><b>${(LANG === 'en' ? MONTHS_EN : MONTHS_ID)[m]} ${y}</b><button type="button" class="icon-btn sm" data-nav="1" aria-label="${t('Bulan berikutnya')}">${ic('chevron-right')}</button></div>
      <div class="cal-grid">${cells}</div>
      <div class="cal-legend"><span><i class="db"></i>${opt.detailed ? t('Pesanan') : t('Terisi')}</span><span><i class="dx"></i>${opt.detailed ? t('Diblokir') : t('Tidak tersedia')}</span><span><i class="dfree"></i>${t('Tersedia')}</span></div>
      <div class="cal-day"></div></div>`;
    $$('[data-nav]', el).forEach(b => b.onclick = () => { cur.setMonth(cur.getMonth() + +b.dataset.nav); draw(); });
    $$('.cal-d', el).forEach(b => b.onclick = () => { sel = b.dataset.d; $$('.cal-d', el).forEach(x => x.classList.toggle('sel', x === b)); showDay(); });
    showDay(); icons();
    if (opt.onMonth) opt.onMonth(slots, y, m, dayList);
  }
  function showDay() {
    const box = $('.cal-day', el); if (!box) return;
    const ev = dayList(sel), past = sel < today;
    let html = `<div class="row between" style="margin-bottom:6px"><b style="font-size:13.5px">${longDate(sel)}</b>${past ? `<small>${t('Sudah lewat')}</small>` : ''}</div>`;
    if (!ev.length) html += `<div class="alert ok">${ic('check-circle')}${past ? t('Tidak ada jadwal.') : t('Tersedia sepanjang hari')}</div>`;
    else html += ev.map(e => {
      const time = e.all_day ? t('Seharian') : `${e.start} – ${e.end}${e.end_date !== e.date ? ' (+1)' : ''}`;
      if (!opt.detailed) return `<div class="slot ${e.kind}"><b>${time}</b><span>${e.all_day ? t('Tidak tersedia') : t('Sudah terisi')}</span></div>`;
      return e.kind === 'booking'
        ? `<div class="slot booking"><b>${time}</b><span>${esc(t(e.label))} · ${esc(e.customer)} · <code>${e.code}</code><br><small>${ic('map-pin')} ${esc(e.location)}</small></span>${badge(e.status)}</div>`
        : `<div class="slot blocked"><b>${time}</b><span>${esc(t(e.label))}</span><button type="button" class="icon-btn sm danger" title="${t('Hapus')}" data-del="${e.id}">${ic('trash-2')}</button></div>`;
    }).join('');
    if (opt.onPick && !past && !ev.some(e => e.all_day)) html += `<button type="button" class="btn sm outline" style="margin-top:12px" id="calpick">${ic('calendar-plus')} ${t(opt.pickLabel || 'Pilih tanggal ini')}</button>`;
    box.innerHTML = html; icons();
    if ($('#calpick', box)) $('#calpick', box).onclick = () => opt.onPick(sel);
    $$('[data-del]', box).forEach(b => b.onclick = async () => {
      if (!(await ask(t('Hapus jadwal blokir ini?')))) return;
      try { await api('/talent/schedule/' + b.dataset.del, { method: 'DELETE' }); toast(t('Jadwal dihapus')); draw(); } catch (er) { toast(er.message, true); }
    });
  }
  draw();
  return { reload: draw, select: d => { sel = d; const n = new Date(d + 'T00:00'); cur = new Date(n.getFullYear(), n.getMonth(), 1); draw(); } };
}
/* ================= media ================= */
function uploadXHR(path, fd, onProg) {
  /* file disimpan di perangkat (IndexedDB) lewat PT_SERVER */
  onProg(0.3);
  return api(path, { method: 'POST', form: fd }).then(d => { onProg(1); return d; });
}
/* Galeri: video dan foto ditampilkan terpisah (tab) */
function galleryHTML(media, owner = false) {
  const vids = media.filter(m => m.kind === 'video'), pics = media.filter(m => m.kind === 'photo');
  const first = vids.length ? 'video' : 'photo';
  const del = m => owner ? `<button class="icon-btn sm danger" data-mdel="${m.id}" title="${t('Hapus')}">${ic('trash-2')}</button>` : '';
  return `<div class="gallery"><div class="seg" style="margin-bottom:14px">
      <button type="button" data-g="video" class="${first === 'video' ? 'on' : ''}">${ic('clapperboard')} ${t('Video')} (${vids.length})</button>
      <button type="button" data-g="photo" class="${first === 'photo' ? 'on' : ''}">${ic('image')} ${t('Foto')} (${pics.length})</button></div>
    <div data-pane="video" ${first === 'video' ? '' : 'hidden'}>${vids.length ? `<div class="vgrid">${vids.map(v => `<figure class="vitem"><video controls playsinline preload="metadata" src="${esc(v.url)}#t=0.1"></video>
      <figcaption><span>${esc(v.caption) || '&nbsp;'}</span>${del(v)}</figcaption></figure>`).join('')}</div>` : empty(t('Belum ada video.'), 'clapperboard')}</div>
    <div data-pane="photo" ${first === 'photo' ? '' : 'hidden'}>${pics.length ? `<div class="pgrid">${pics.map(p => `<figure class="gitem"><img src="${esc(p.url)}" loading="lazy" alt="${esc(p.caption)}" data-zoom="${esc(p.url)}" data-cap="${esc(p.caption)}">${del(p)}</figure>`).join('')}</div>` : empty(t('Belum ada foto.'), 'image')}</div></div>`;
}
function bindGallery(root = document) {
  $$('.gallery [data-g]', root).forEach(b => b.onclick = () => {
    const wrap = b.closest('.gallery');
    $$('[data-g]', wrap).forEach(x => x.classList.toggle('on', x === b));
    $$('[data-pane]', wrap).forEach(p => p.hidden = p.dataset.pane !== b.dataset.g);
    $$('video', wrap).forEach(v => v.pause());
  });
  $$('[data-zoom]', root).forEach(i => i.onclick = () => openModal(`<img src="${i.dataset.zoom}" style="width:100%;border-radius:14px">${i.dataset.cap ? `<p style="margin-top:10px">${i.dataset.cap}</p>` : ''}<button class="btn ghost block" style="margin-top:14px" onclick="closeModal()">${t('Tutup')}</button>`, true));
}

/* ================= views: auth ================= */
async function vLanding() {
  if (ME) return go(home());
  const featured = await api('/featured').catch(() => []);
  app(`<section class="hero">
      <div class="logo-hero"><span class="mark">${LOGO_MARK}</span><span><span class="wordmark"><b>PRO</b>TALENT</span><span class="tagline">Entertainment Marketplace</span></span></div>
      <p class="lead">${t('Pesan DJ, MC, band, solois dan grup akustik profesional pilihan tim ProTalent — jadwal transparan, pembayaran resmi ke rekening perusahaan.')}</p>
    </section>
    <div class="choice">
      <a href="#/register/customer"><div class="ico">${ic('user-round')}</div><h3>${t('Daftar sebagai Customer')}</h3>
        <p>${t('Cari talent, lihat profil, galeri & jadwal, lalu pesan dan bayar penuh atau termin untuk perusahaan.')}</p><div class="go">${t('Mulai cari talent')} ${ic('arrow-right')}</div></a>
      <a href="#/login"><div class="ico">${ic('badge-check')}</div><h3>${t('Masuk sebagai Talent')}</h3>
        <p>${t('Akun talent dibuat oleh admin ProTalent. Masuk untuk melihat pesanan dan mengatur kalender ketersediaan Anda.')}</p><div class="go">${t('Masuk talent')} ${ic('arrow-right')}</div></a>
    </div>
    <p style="text-align:center;margin-top:22px;font-size:13.5px" class="muted">${t('Sudah punya akun?')} <a href="#/login">${t('Masuk')}</a> · <a href="#/home">${t('Lihat-lihat dulu')}</a></p>
    <div class="trust"><span>${ic('badge-check')} ${t('Talent terkurasi')}</span><span>${ic('calendar-check')} ${t('Anti double booking')}</span><span>${ic('landmark')} ${t('Transfer resmi ke rekening PT')}</span><span>${ic('file-signature')} ${t('Kontrak online')}</span></div>
    ${featuredStrip(featured)}${footer()}`);
}
async function vLogin() {
  if (ME) return go(home());
  app(`<div class="narrow" style="max-width:460px"><div class="page-head" style="text-align:center"><div class="eyebrow">${t('Selamat datang kembali')}</div><h2 style="margin-top:8px">${t('Masuk ke ProTalent')}</h2><p>${t('Untuk customer, talent dan admin ProTalent.')}</p></div>
    <div class="card pad-lg"><form id="f">
      <div class="field"><label>${t('Email')}</label><input name="email" type="email" required autocomplete="email"></div>
      <div class="field"><label>${t('Kata sandi')}</label><input name="password" type="password" required autocomplete="current-password"></div>
      <button class="btn block">${ic('log-in')} ${t('Masuk')}</button></form>
      <hr><p style="font-size:13px;text-align:center">${t('Belum punya akun?')} <a href="#/register/customer">${t('Daftar Customer')}</a></p>
      <p class="muted" style="font-size:12px;text-align:center;margin-top:6px">${t('Talent tidak mendaftar sendiri — akun dibuatkan oleh admin ProTalent.')}</p></div>
    <div class="alert info" style="margin-top:14px">${ic('key-round')}<div><b>${t('Akun demo')}</b> (${t('sandi')} <code>demo123</code>)<br>${t('Customer')}: customer@demo.id<br>${t('Talent')}: dj@demo.id · trio@demo.id<br>${t('Admin')}: admin@protalent.id</div></div></div>`);
  $('#f').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => { setSession(await api('/login', { method: 'POST', body: formObj(e.target) })); toast(t('Berhasil masuk')); go(home()); }); };
}
async function vRegCustomer() {
  if (ME) return go(home());
  app(`<div class="narrow"><div class="page-head"><div class="eyebrow">${t('Registrasi Customer')}</div><h2 style="margin-top:8px">${t('Daftar sebagai Customer')}</h2><p>${t('Untuk memesan talent entertainment untuk acara Anda.')}</p></div>
    <div class="card pad-lg"><form id="f">
      <div class="field"><label>${t('Nama lengkap')} <span class="req">*</span></label><input name="name" required minlength="3"></div>
      <div class="two"><div class="field"><label>${t('Email')} <span class="req">*</span></label><input name="email" type="email" required></div>
        <div class="field"><label>${t('Nomor telepon / WhatsApp')} <span class="req">*</span></label><input name="phone" type="tel" placeholder="081234567890" required></div></div>
      <div class="field"><label>${t('Kota')}</label><input name="city" value="Yogyakarta"></div>
      <div class="field"><label>${t('Alamat')}</label><textarea name="address" style="min-height:76px"></textarea></div>
      <div class="field"><label>${t('Kata sandi')} <span class="req">*</span></label><input name="password" type="password" minlength="6" required><div class="hint">${t('Minimal 6 karakter')}</div></div>
      <button class="btn block">${ic('user-plus')} ${t('Daftar & Mulai')}</button></form>
      <p style="margin-top:14px;font-size:13px;text-align:center">${t('Sudah punya akun?')} <a href="#/login">${t('Masuk')}</a></p></div></div>`);
  $('#f').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => { setSession(await api('/register/customer', { method: 'POST', body: formObj(e.target) })); toast(t('Registrasi berhasil! Selamat datang')); go('#/home'); }); };
}
/* ================= views: customer ================= */
async function vHome() {
  const [talents, featured] = await Promise.all([api('/talents'), api('/featured')]);
  app(`<section class="welcome"><div class="eyebrow">${ME ? t('Halo, {name}', { name: esc(ME.name.split(' ')[0]) }) : t('Selamat datang di ProTalent')}</div>
      <h1>${t('Hidupkan acara Anda dengan talent terbaik')}</h1>
      <p>${t('Wedding, lamaran, gathering hingga konser — DJ, MC, band dan musisi akustik pilihan dalam satu marketplace.')}</p>
      <form class="searchbar" id="sf">${ic('search')}<input name="q" placeholder="${t('Cari DJ, MC, band, akustik…')}"><button class="btn sm">${t('Cari')}</button></form></section>
    <section class="section"><div class="sec-head"><h2>${t('Kategori Talent')}</h2></div>${catGrid()}</section>
    ${featuredStrip(featured)}
    <section class="section"><div class="sec-head"><h2>${t('Talent Terpopuler')}</h2><a href="#/marketplace">${t('Lihat semua')} ${ic('chevron-right')}</a></div>
      <div class="grid">${talents.slice(0, 8).map(pCard).join('')}</div></section>${footer()}`);
  $('#sf').onsubmit = e => { e.preventDefault(); SS.setItem('pt_q', e.target.q.value); go('#/marketplace'); };
}
async function vMarket(cat = '') {
  const q = SS.getItem('pt_q') || ''; SS.removeItem('pt_q');
  app(`<div class="page-head"><div class="eyebrow">Marketplace</div><h2 style="margin-top:6px">${cat ? esc(catName(cat)) : t('Semua Talent')}</h2></div>
    <div class="row" style="margin-bottom:14px">
      <form class="searchbar" id="sf" style="flex:1;min-width:240px">${ic('search')}<input name="q" value="${esc(q)}" placeholder="${t('Cari nama, jenis talent atau keahlian…')}"></form>
      <select id="sort" style="width:auto;min-width:170px"><option value="">${t('Rating tertinggi')}</option><option value="price_asc">${t('Harga terendah')}</option><option value="price_desc">${t('Harga tertinggi')}</option><option value="new">${t('Terbaru')}</option></select></div>
    <div class="chips" style="margin-bottom:20px"><a class="chip ${!cat ? 'on' : ''}" href="#/marketplace">${t('Semua')}</a>
      ${META.categories.map(c => `<a class="chip ${c === cat ? 'on' : ''}" href="#/marketplace/${encodeURIComponent(c)}">${ic(CAT_ICON[c])} ${catName(c)}</a>`).join('')}</div>
    <div id="res" class="grid"></div>${footer()}`);
  const load = async () => {
    const p = new URLSearchParams({ category: cat, q: $('#sf').q.value, sort: $('#sort').value });
    const list = await api('/talents?' + p);
    $('#res').outerHTML = list.length ? `<div id="res" class="grid">${list.map(pCard).join('')}</div>` : `<div id="res">${empty(t('Belum ada talent yang cocok.'), 'search-x')}</div>`;
    icons();
  };
  $('#sf').onsubmit = e => { e.preventDefault(); load(); };
  let tm; $('#sf').q.oninput = () => { clearTimeout(tm); tm = setTimeout(load, 350); };
  $('#sort').onchange = load; load();
}
/* Profil talent — tata letak ala profil LinkedIn: sampul, foto bulat, headline, lalu kartu Tentang, Unggulan, Pengalaman, Pendidikan, Keahlian, Rekomendasi */
async function vPartner(id) {
  const p = await api('/talents/' + id);
  const isMe = ME && ME.id === p.id, canBook = !ME || ME.role === 'customer';
  const bookBtn = cls => canBook ? `<a class="btn ${cls}" href="#/book/${p.id}">${ic('calendar-check')} ${t('Pesan Sekarang')}</a>` : '';
  const entries = (list, icon) => list.map(e => `<div class="li-item"><div class="li-ico">${ic(icon)}</div><div style="min-width:0">
      <b>${esc(e.title)}</b>${e.org ? `<div class="li-org">${esc(e.org)}</div>` : ''}${e.period ? `<div class="li-period">${esc(e.period)}</div>` : ''}${e.desc ? `<p>${esc(e.desc)}</p>` : ''}</div></div>`).join('');
  const longBio = wc(p.bio) > 70;
  app(`<div class="li">
    <div class="li-main">
      <section class="card li-top">
        <div class="li-cover${p.cover ? ' has-img' : ''}"${p.cover ? ` style="background-image:url('${esc(p.cover)}')"` : ''}></div>
        <div class="li-head">
          <img class="li-avatar" src="${esc(p.photo)}" alt="${esc(p.brand)}">
          ${p.featured ? `<span class="li-feat">${ic('star')} ${t('Talent Unggulan')}</span>` : ''}
          <h1 class="li-name">${esc(p.brand)} <span class="li-verified" title="${t('Terverifikasi tim ProTalent')}">${ic('badge-check')}</span></h1>
          <p class="li-headline">${esc(p.services)}</p>
          <div class="li-meta"><span>${ic(catIcon(p))} ${esc(catLabel(p))}</span><span>${ic('map-pin')} ${esc(p.city || 'Yogyakarta')}</span><a href="#rekomendasi" data-jump="li-rec">${stars(p.rating)} ${p.rating || '–'} · ${t('{n} ulasan', { n: p.review_count })}</a></div>
          <div class="li-org-line">${logo(false)}<span>${t('Talent terverifikasi')} · ${esc(company())}</span></div>
          <div class="li-btns">${bookBtn('')}<button type="button" class="btn outline" data-jump="li-cal">${ic('calendar-days')} ${t('Cek Jadwal')}</button>${isMe ? `<a class="btn ghost" href="#/talent">${ic('layout-dashboard')} ${t('Dashboard Saya')}</a>` : ''}</div>
          <div class="li-open"><b>${t('Tarif per jam sesuai jenis acara')}</b>${rateTable(p)}<span>${t('Belum termasuk platform fee {f} & PPN {p}. Pembayaran resmi melalui transfer ke rekening {c}.', { f: pct(META.customer_fee), p: pct(META.ppn_rate), c: esc(company()) })}</span></div>
        </div>
      </section>
      <section class="card li-sec"><h3>${t('Analitik')}</h3><div class="li-stats">
        <div>${ic('star')}<b>${p.rating || '–'}</b><span>${t('Rating rata-rata')}</span></div>
        <div>${ic('message-square-quote')}<b>${p.review_count}</b><span>${t('Rekomendasi customer')}</span></div>
        <div>${ic('calendar-check')}<b>${p.jobs}</b><span>${t('Acara selesai')}</span></div></div></section>
      <section class="card li-sec"><h3>${t('Tentang')}</h3><p class="bio${longBio ? ' clamp' : ''}" id="lbio">${esc(p.bio)}</p>${longBio ? `<button type="button" class="link-btn" id="lmore">${t('…lihat selengkapnya')}</button>` : ''}</section>
      ${p.media.length ? `<section class="card li-sec"><h3>${t('Unggulan')}</h3><p class="li-sub">${t('Foto dan video penampilan')}</p>${galleryHTML(p.media)}</section>` : ''}
      ${p.experience.length ? `<section class="card li-sec"><h3>${t('Pengalaman')}</h3>${entries(p.experience, 'briefcase')}</section>` : ''}
      ${p.education.length ? `<section class="card li-sec"><h3>${t('Pendidikan & Pelatihan')}</h3>${entries(p.education, 'graduation-cap')}</section>` : ''}
      ${p.skills.length ? `<section class="card li-sec"><h3>${t('Keahlian')}</h3><div class="li-skills">${p.skills.map(s => `<div>${esc(s)}</div>`).join('')}</div></section>` : ''}
      <section class="card li-sec" id="li-rec"><h3>${t('Rekomendasi')}</h3><p class="li-sub">${t('Ulasan dari customer yang sudah memesan melalui ProTalent')}</p>
        ${p.reviews.length ? p.reviews.map(r => `<div class="li-rec"><span class="li-rav">${esc((r.name || '?')[0])}</span><div style="min-width:0"><div class="row between"><b>${esc(r.name)}</b>${stars(r.rating)}</div>
          <small>${t('Customer')}${r.event_type ? ' · ' + esc(t(r.event_type)) : ''} · ${fdate(r.created_at)}</small><p>${esc(r.comment)}</p></div></div>`).join('') : `<p class="muted">${t('Belum ada ulasan.')}</p>`}</section>
      <section class="card li-sec" id="li-cal"><h3>${t('Jadwal Ketersediaan')}</h3><p class="li-sub">${t('Pilih tanggal untuk melihat jam yang sudah terisi')}</p><div id="pcal"></div></section>
    </div>
    <aside class="li-side">
      <section class="card li-sec"><h4>${t('Pesan {b}', { b: esc(p.brand) })}</h4><div class="li-price"><small>${t('mulai')}</small> ${rp(p.rate_min)}<small>/${t('jam')}</small></div>
        ${bookBtn('block')}<p class="muted" style="font-size:12px;margin-top:10px">${ic('landmark')} ${t('Pembayaran hanya melalui transfer ke rekening {c}.', { c: esc(company()) })}</p>${waButton(t('Halo Admin ProTalent, saya ingin bertanya tentang talent {b} ({c}).', { b: p.brand, c: catLabel(p) }), t('Tanya Admin'), 'block outline')}</section>
      ${p.similar.length ? `<section class="card li-sec"><h4>${t('Talent serupa')}</h4>${p.similar.map(s => `<a class="li-person" href="#/profil/${s.id}"><img src="${esc(s.photo)}" alt=""><div style="min-width:0"><b>${esc(s.brand)}</b><small>${esc(catLabel(s))} · ${t('mulai')} ${rp(s.rate_min)}/${t('jam')}</small></div>${ic('chevron-right')}</a>`).join('')}</section>` : ''}
    </aside></div>${footer()}
    ${canBook ? `<div class="sticky-cta"><div class="in"><div><small>${t('Mulai dari')}</small><div style="font-weight:700">${rp(p.rate_min)}/${t('jam')}</div></div><div style="min-width:170px">${bookBtn('block')}</div></div></div>` : ''}`);
  WA_TEXT = t('Halo Admin ProTalent, saya ingin bertanya tentang talent {b} ({c}).', { b: p.brand, c: catLabel(p) });
  bindGallery();
  $$('[data-jump]').forEach(b => b.onclick = e => { e.preventDefault(); const el = document.getElementById(b.dataset.jump); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  if ($('#lmore')) $('#lmore').onclick = e => { $('#lbio').classList.remove('clamp'); e.target.remove(); };
  mountCalendar($('#pcal'), { load: m => api(`/talents/${p.id}/schedule?month=${m}`), onPick: canBook ? d => { SS.setItem('pt_date', d); go('#/book/' + p.id); } : null, pickLabel: 'Pesan di tanggal ini' });
}
async function vBook(id) {
  if (!need('customer')) return;
  const p = await api('/talents/' + id);
  const minDate = ymd(new Date(Date.now() + 864e5));
  const preDate = SS.getItem('pt_date') || ''; SS.removeItem('pt_date');
  app(`<div class="narrow">
    <div class="page-head"><div class="eyebrow">${t('Langkah {a} dari {b}', { a: 1, b: 2 })}</div><h2 style="margin-top:6px">${t('Detail Pemesanan Jasa')}</h2></div>
    <div class="card soft" style="display:flex;gap:14px;align-items:center;margin-bottom:14px"><img class="avatar sm" src="${esc(p.photo)}" alt="">
      <div style="flex:1"><span class="cat">${ic(catIcon(p))} ${esc(catLabel(p))}</span><b style="display:block">${esc(p.brand)}</b></div><b><small>${t('mulai')}</small> ${rp(p.rate_min)}<small>/${t('jam')}</small></b></div>
    <div class="card pad-lg"><form id="f"><input type="hidden" name="partner_id" value="${p.id}">
      <div class="field"><label>${t('Jenis acara')} <span class="req">*</span></label><select name="event_type" id="evtype" required><option value="">— ${t('Pilih jenis acara')} —</option>
        ${TIERS().map(x => `<optgroup label="${t(x.label)} · ${rp(rateOf(p, x.key))}/${t('jam')}">${x.types.map(ty => `<option value="${ty}">${t(ty)}</option>`).join('')}</optgroup>`).join('')}</select>
        <div class="hint">${t('Harga mengikuti tarif jenis acara: Reguler, Mini Event atau Event.')}</div></div>
      <div id="tierbox" style="margin:-4px 0 14px">${rateTable(p)}</div>
      <div class="two"><div class="field"><label>${t('Tanggal acara')} <span class="req">*</span></label><input type="date" name="event_date" id="evd" min="${minDate}" value="${preDate >= minDate ? preDate : ''}" required></div>
        <div class="field"><label>${t('Jam mulai')} <span class="req">*</span></label><input type="time" name="event_time" id="evt" value="19:00" required></div></div>
      <div class="field"><label>${t('Durasi perform')}</label><select name="duration" id="dur">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${i === 1 ? 'selected' : ''}>${i + 1} ${t('jam')}</option>`).join('')}</select></div>
      <div id="avail" style="margin:-4px 0 14px"></div>
      <details class="disclosure"><summary>${ic('calendar-days')} ${t('Lihat jadwal {b}', { b: esc(p.brand) })}</summary><div id="bcal" style="margin-top:14px"></div></details>
      <div class="field"><label>${t('Lokasi acara')} <span class="req">*</span></label><textarea name="location" required placeholder="${t('Nama venue & alamat lengkap')}" style="min-height:76px"></textarea></div>
      <div class="field"><label>${t('Detail perform')} <span class="req">*</span></label><textarea name="perform_detail" required placeholder="${t('Contoh: 2 sesi @45 menit, genre pop & jazz, lagu request, dress code, jumlah tamu ±300.')}"></textarea></div>
      <div class="field"><label>${t('Catatan tambahan (opsional)')}</label><input name="notes" placeholder="${t('Kontak PIC di lokasi, kebutuhan teknis, dll.')}"></div>
      <div class="card soft" id="est" style="margin-bottom:16px"></div>
      <button class="btn block lg" id="sub">${ic('arrow-right')} ${t('Lanjut ke Pembayaran')}</button></form></div></div>`);
  const calcTotal = () => {
    const tier = tierOfType($('#evtype').value), dur = +$('#dur').value;
    $('#tierbox').innerHTML = rateTable(p, tier); icons();
    if (!tier) { $('#est').innerHTML = `<div class="eyebrow" style="margin-bottom:6px">${t('Estimasi biaya')}</div><p class="muted" style="font-size:13px">${t('Pilih jenis acara untuk melihat harga.')}</p>`; return; }
    const rh = rateOf(p, tier), pr = calcPrice(rh * dur, p.category);
    $('#est').innerHTML = `<div class="eyebrow" style="margin-bottom:10px">${t('Estimasi biaya')}</div>` + breakdown({ ...pr, amount: pr.subtotal, rate_tier: tier, rate_hour: rh, duration: dur });
  };
  $('#evtype').onchange = calcTotal;
  let free = true, tm;
  const check = async () => {
    const d = $('#evd').value, tt = $('#evt').value, dur = $('#dur').value, box = $('#avail');
    if (!d || !tt) { box.innerHTML = ''; free = true; $('#sub').disabled = false; return; }
    try {
      const r = await api(`/talents/${p.id}/availability?date=${d}&time=${tt}&duration=${dur}`);
      free = r.available;
      const busyTxt = r.day.length ? `<div style="margin-top:4px;font-size:12.5px">${t('Jam terisi di tanggal ini')}: ${r.day.map(x => x.all_day ? t('seharian') : `${x.start}–${x.end}`).join(', ')}</div>` : '';
      box.innerHTML = `<div class="alert ${r.available ? 'ok' : 'bad'}">${ic(r.available ? 'check-circle' : 'x-circle')}<div>${esc(r.message)}${busyTxt}</div></div>`; icons();
      $('#sub').disabled = !r.available;
    } catch (e) { box.innerHTML = `<div class="alert bad">${esc(e.message)}</div>`; }
  };
  const recheck = () => { clearTimeout(tm); tm = setTimeout(check, 250); };
  $('#dur').onchange = () => { calcTotal(); recheck(); };
  $('#evd').onchange = recheck; $('#evt').onchange = recheck;
  calcTotal(); if (preDate) check();
  let cal;
  $('details.disclosure').ontoggle = e => { if (e.target.open && !cal) cal = mountCalendar($('#bcal'), { load: m => api(`/talents/${p.id}/schedule?month=${m}`), start: $('#evd').value || null, onPick: d => { $('#evd').value = d; $('details.disclosure').open = false; check(); } }); };
  $('#f').onsubmit = e => {
    e.preventDefault(); if (!free) return toast(t('Jadwal bentrok, pilih tanggal/jam lain'), true);
    if (!$('#evtype').value) return toast(t('Pilih jenis acara'), true);
    busy(e.submitter, async () => { const r = await api('/orders', { method: 'POST', body: formObj(e.target) }); go('#/pay/' + r.id); });
  };
}
function orderSummary(o) {
  return `<dl class="sum"><dt>${t('Kode pesanan')}</dt><dd><code>${o.code}</code></dd>
    <dt>${t('Talent')}</dt><dd>${esc(o.brand)}</dd>
    <dt>${t('Acara')}</dt><dd>${esc(t(o.event_type))}</dd><dt>${t('Jadwal')}</dt><dd>${fdate(o.event_date)} · ${o.event_time} (${o.duration} ${t('jam')})</dd>
    <dt>${t('Lokasi')}</dt><dd>${esc(o.location)}</dd></dl><hr>${breakdown(o)}`;
}
/* ===== Pembayaran: hanya transfer bank ke rekening perusahaan ===== */
const SENDER_BANKS = ['BCA', 'BNI', 'BRI', 'Mandiri', 'BSI', 'CIMB Niaga', 'Permata', 'BTN', 'Danamon', 'BPD DIY', 'Jago', 'SeaBank', 'Lainnya'];
const fmtAcc = n => String(n || '').replace(/(\d{4})(?=\d)/g, '$1 ');
const copyBtn = v => `<button type="button" class="icon-btn sm" data-copy="${esc(v)}" title="${t('Salin')}" aria-label="${t('Salin')}">${ic('copy')}</button>`;
function bindCopy(root = document) {
  $$('[data-copy]', root).forEach(b => b.onclick = async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); toast(t('Disalin: {v}', { v: b.dataset.copy })); }
    catch (e) { toast(t('Salin manual: {v}', { v: b.dataset.copy })); }
  });
}
function transferBlock(amount, code, note) {
  const C = META.company; WA_TEXT = t('Halo Admin ProTalent, saya ingin konfirmasi pembayaran pesanan {c}.', { c: code });
  return `${note ? `<div class="alert bad" style="margin-bottom:14px">${ic('x-circle')}<div><b>${t('Bukti transfer sebelumnya ditolak admin')}</b><br>${esc(note)}<br>${t('Silakan transfer ulang atau unggah bukti yang benar.')}</div></div>` : ''}
    <div class="bankcard">
      <div class="row between"><span class="bk-bank">${ic('landmark')} ${esc(C.bank)}</span><span class="bk-tag">${t('Rekening resmi')}</span></div>
      <div class="bk-label">${t('Nomor rekening')}</div>
      <div class="bk-no">${C.account_no ? `<span>${fmtAcc(C.account_no)}</span>${copyBtn(C.account_no)}` : `<span class="bk-pending">${t('Akan diperbarui')}</span>`}</div>
      <div class="bk-label">${t('Atas nama')}</div><div class="bk-name">${esc(C.account_name)}</div>
      ${C.bank_branch ? `<div class="bk-label">${t('Cabang')}</div><div class="bk-name" style="font-size:14px">${esc(C.bank_branch)}</div>` : ''}
    </div>
    ${C.account_no ? '' : `<div class="alert warn" style="margin-top:12px">${ic('info')}<div>${t('Nomor rekening sedang diperbarui. Hubungi admin ProTalent sebelum melakukan transfer.')}</div></div>`}
    <dl class="sum" style="margin-top:16px"><dt>${t('Jumlah transfer')}</dt><dd><b style="font-size:17px">${rp(amount)}</b> ${copyBtn(amount)}</dd>
      <dt>${t('Berita / keterangan')}</dt><dd><code>${code}</code> ${copyBtn(code)}</dd></dl>
    <div class="alert info" style="margin-top:14px">${ic('shield-check')}<div>${t('Pembayaran hanya melalui transfer ke rekening {c} di atas. ProTalent tidak menerima pembayaran langsung ke talent, QRIS, e-wallet, atau rekening pribadi.', { c: `<b>${esc(company())}</b>` })}</div></div>
    <form id="tf" style="margin-top:18px"><h3 style="margin-bottom:12px">${t('Konfirmasi Transfer')}</h3>
      <div class="two"><div class="field"><label>${t('Nama pemilik rekening pengirim')} <span class="req">*</span></label><input name="sender_name" required value="${esc(ME.name)}"></div>
        <div class="field"><label>${t('Bank pengirim')} <span class="req">*</span></label><select name="sender_bank" required>${SENDER_BANKS.map(b => `<option>${b}</option>`).join('')}</select></div></div>
      <div class="field"><label>${t('Foto / screenshot bukti transfer')} <span class="req">*</span></label><input type="file" name="proof" id="proof" accept="image/png,image/jpeg,image/webp" required>
        <div class="hint">${t('JPG/PNG/WEBP, maks 10 MB.')}</div><img id="proofPv" class="proof-pv" hidden alt=""></div>
      <button class="btn block lg">${ic('upload-cloud')} ${t('Kirim Bukti Transfer')}</button>
      <p class="muted" style="font-size:12px;margin-top:10px;text-align:center">${t('Admin ProTalent memverifikasi pembayaran maks. 1×24 jam kerja. Jadwal talent terkunci setelah pembayaran diverifikasi.')}</p></form>
    <div style="margin-top:12px">${waButton(t('Halo Admin ProTalent, saya sudah/akan transfer untuk pesanan {c} sebesar {a}.', { c: code, a: rp(amount) }), t('Konfirmasi via WhatsApp'), 'block outline')}</div>`;
}
function bindTransfer(oid, instId, after) {
  bindCopy();
  $('#proof').onchange = e => { const f = e.target.files[0], pv = $('#proofPv'); if (!f) { pv.hidden = true; return; } if (f.size > META.photo_max) { toast(t('Ukuran foto maksimal 10 MB'), true); e.target.value = ''; pv.hidden = true; return; } pv.src = URL.createObjectURL(f); pv.hidden = false; };
  $('#tf').onsubmit = e => {
    e.preventDefault();
    const fd = new FormData(e.target); if (instId) fd.append('installment_id', instId);
    busy(e.submitter, async () => { await api(`/orders/${oid}/transfer`, { method: 'POST', form: fd }); toast(t('Bukti transfer terkirim. Menunggu verifikasi admin')); after(); });
  };
}
function proofStatus(x) {
  return `<div class="alert info">${ic('hourglass')}<div><b>${t('Bukti transfer sudah diterima')}</b> · ${fdt(x.proof_at)}<br>${t('Admin ProTalent sedang memverifikasi pembayaran Anda (maks. 1×24 jam kerja).')}</div></div>
    <dl class="sum" style="margin-top:12px"><dt>${t('Pengirim')}</dt><dd>${esc(x.proof_sender)} · ${esc(x.proof_bank)}</dd></dl>
    ${x.proof ? `<img class="proof-pv" src="${esc(x.proof)}" data-zoom="${esc(x.proof)}" data-cap="" alt="${t('Bukti transfer')}">` : ''}`;
}
async function vPay(id, instId) {
  if (!need('customer')) return;
  const o = await api('/orders/' + id);
  if (instId) {  // pembayaran cicilan termin
    const ins = o.installments.find(i => String(i.id) === String(instId));
    if (!ins) return go('#/termin/' + id);
    if (ins.status === 'lunas') { toast(t('Cicilan ini sudah lunas')); return go('#/termin/' + id); }
    app(`<div class="narrow"><div class="page-head"><div class="eyebrow">${t('Pembayaran Termin {n}', { n: ins.seq })}</div><h2 style="margin-top:6px">${rp(ins.amount)}</h2><p>${t('{p}% dari total {t} · jatuh tempo {d}', { p: ins.percent, t: rp(o.total), d: fdate(ins.due_date) })}</p></div>
      <div class="card pad-lg">${ins.status === 'menunggu_verifikasi' ? proofStatus(ins) + `<a class="btn ghost block" style="margin-top:16px" href="#/termin/${id}">${t('Kembali')}</a>` : transferBlock(ins.amount, `${o.code}-T${ins.seq}`, ins.pay_note)}</div></div>`);
    if (ins.status === 'menunggu_verifikasi') bindGallery(); else bindTransfer(id, ins.id, () => go('#/termin/' + id));
    return;
  }
  if (o.pay_type === 'termin' && o.termin && !['ditolak', 'dibatalkan'].includes(o.termin.status)) return go('#/termin/' + id);
  if (o.status === 'menunggu_verifikasi') {
    app(`<div class="narrow"><div class="card pad-lg">${badge(o.status)}<h2 style="margin:12px 0 16px">${t('Menunggu Verifikasi Pembayaran')}</h2>${proofStatus(o)}<hr>${orderSummary(o)}
      <a class="btn block" style="margin-top:18px" href="#/orders">${t('Lihat Pesanan Saya')}</a>
      <div style="margin-top:10px">${waButton(t('Halo Admin ProTalent, saya sudah mengirim bukti transfer untuk pesanan {c}. Mohon dicek.', { c: o.code }), t('Tanya status via WhatsApp'), 'block outline')}</div></div></div>`);
    return bindGallery();
  }
  if (o.status !== 'menunggu_pembayaran') {
    return app(`<div class="narrow"><div class="card pad-lg">${badge(o.status)}<h2 style="margin:12px 0 16px">${t('Status Pesanan')}</h2>${orderSummary(o)}<a class="btn block" style="margin-top:18px" href="#/orders">${t('Lihat Pesanan Saya')}</a></div></div>`);
  }
  const rejected = o.termin && o.termin.status === 'ditolak';
  const terminOk = o.total >= META.termin_min && !rejected;
  app(`<div class="narrow">
    <div class="page-head"><div class="eyebrow">${t('Langkah {a} dari {b}', { a: 2, b: 2 })}</div><h2 style="margin-top:6px">${t('Pembayaran')}</h2></div>
    <div class="card pad-lg" style="margin-bottom:14px">${orderSummary(o)}</div>
    ${rejected ? `<div class="alert bad" style="margin-bottom:14px">${ic('x-circle')}<div><b>${t('Pengajuan termin ditolak')}</b><br>${esc(o.termin.admin_note || '')}<br>${t('Silakan lanjutkan dengan pembayaran penuh.')}</div></div>` : ''}
    <div class="card pad-lg"><h3 style="margin-bottom:12px">${t('Pilih skema pembayaran')}</h3>
      <div class="grid-2" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-bottom:18px">
        <label class="option"><input type="radio" name="mode" value="full" checked><span class="box"><span class="ico">${ic('landmark')}</span><span><b>${t('Bayar Penuh')}</b><small>${t('Transfer bank ke rekening {c}', { c: esc(company()) })}</small></span></span></label>
        <label class="option"><input type="radio" name="mode" value="termin" ${terminOk ? '' : 'disabled'}><span class="box"><span class="ico">${ic('building-2')}</span><span><b>${t('Termin (Perusahaan)')}</b><small>${o.total >= META.termin_min ? t('Cicil 2–3 kali dengan kontrak online') : t('Minimal transaksi {n}', { n: rp(META.termin_min) })}</small></span></span></label></div>
      <div id="paybox"></div></div></div>`);
  const drawFull = () => { $('#paybox').innerHTML = transferBlock(o.total, o.code, o.pay_note); icons(); bindTransfer(id, null, () => render()); };
  const drawTermin = () => {
    $('#paybox').innerHTML = `<div class="alert info" style="margin-bottom:16px">${ic('building-2')}<div>${t('Pembayaran termin ditujukan untuk perusahaan / instansi. Alurnya:')}</div></div>
      <ol class="timeline" style="margin-bottom:20px">${terminSteps().map((s, i) => `<li><span class="dot">${i + 1}</span><b>${t(s[0])}</b><p>${t(s[1])}</p></li>`).join('')}</ol>
      <a class="btn block lg" href="#/termin/${id}">${ic('file-pen-line')} ${t('Isi Form Pengajuan Termin')}</a>`; icons();
  };
  $$('input[name=mode]').forEach(r => r.onchange = () => r.value === 'full' ? drawFull() : drawTermin());
  drawFull();
}
const terminSteps = () => [
  ['Isi form pengajuan', 'Data perusahaan, owner, penanggung jawab dan alamat perusahaan.'],
  ['Verifikasi & panggilan tim ProTalent', 'Tim kami menghubungi Anda untuk memverifikasi data (maks. 1×24 jam kerja).'],
  ['Persetujuan', 'Anda menerima notifikasi setelah pengajuan disetujui.'],
  ['Tanda tangan kontrak online', 'Tinjau dan tanda tangani kontrak langsung di aplikasi.'],
  ['Bayar termin sesuai jadwal', 'Termin pertama mengunci jadwal talenta untuk acara Anda.']];
async function vTermin(id) {
  if (!need('customer')) return;
  const o = await api('/orders/' + id);
  const T = o.termin;
  if (!T || ['ditolak', 'dibatalkan'].includes(T.status)) {
    if (o.status !== 'menunggu_pembayaran') return go('#/orders');
    const plans = META.termin_plans;
    const planRows = k => { let acc = 0; return plans[k].map(([p, r], i, arr) => { const amt = i === arr.length - 1 ? o.total - acc : Math.round(o.total * p / 100); acc += amt; return `<div class="row between" style="font-size:12.5px"><span class="muted">${t('Termin {n}', { n: i + 1 })} · ${p}% · ${ruleText(r)}</span><b>${rp(amt)}</b></div>`; }).join(''); };
    app(`<div class="narrow"><div class="page-head"><div class="eyebrow">${t('Pembayaran Termin')}</div><h2 style="margin-top:6px">${t('Form Pengajuan Termin')}</h2><p>${t('Lengkapi data berikut. Tim ProTalent akan menghubungi penanggung jawab untuk verifikasi sebelum kontrak dibuat.')}</p></div>
      <div class="card soft row between" style="margin-bottom:14px"><span><code>${o.code}</code> · ${esc(o.brand)}</span><b>${rp(o.total)}</b></div>
      <div class="card pad-lg"><form id="f">
        <div class="form-section"><h4><span class="n">1</span>${t('Data Perusahaan')}</h4>
          <div class="field"><label>${t('Nama perusahaan / instansi')} <span class="req">*</span></label><input name="company_name" required placeholder="PT …"></div>
          <div class="two"><div class="field"><label>${t('Bidang usaha')}</label><input name="company_field" placeholder="${t('Contoh: Event Organizer, Perhotelan')}"></div>
            <div class="field"><label>${t('NPWP (opsional)')}</label><input name="npwp" placeholder="00.000.000.0-000.000"></div></div>
          <div class="field"><label>${t('Alamat perusahaan')} <span class="req">*</span></label><textarea name="company_address" required style="min-height:80px"></textarea></div></div>
        <div class="form-section"><h4><span class="n">2</span>${t('Nama Owner & Kontak')}</h4>
          <div class="field"><label>${t('Nama owner / direktur')} <span class="req">*</span></label><input name="owner_name" required></div>
          <div class="two"><div class="field"><label>${t('Nomor telepon')} <span class="req">*</span></label><input name="owner_phone" type="tel" required placeholder="081234567890"></div>
            <div class="field"><label>${t('Email')}</label><input name="owner_email" type="email"></div></div></div>
        <div class="form-section"><h4><span class="n">3</span>${t('Penanggung Jawab & Kontak')}</h4>
          <div class="two"><div class="field"><label>${t('Nama penanggung jawab')} <span class="req">*</span></label><input name="pic_name" required value="${esc(ME.name)}"></div>
            <div class="field"><label>${t('Jabatan')}</label><input name="pic_position" placeholder="${t('Contoh: Event Manager')}"></div></div>
          <div class="two"><div class="field"><label>${t('Nomor telepon')} <span class="req">*</span></label><input name="pic_phone" type="tel" required value="${esc(ME.phone || '')}"></div>
            <div class="field"><label>${t('Email')} <span class="req">*</span></label><input name="pic_email" type="email" required value="${esc(ME.email)}"></div></div></div>
        <div class="form-section"><h4><span class="n">4</span>${t('Skema Termin')}</h4>
          <div class="stack">${Object.keys(plans).map((k, i) => `<label class="option"><input type="radio" name="plan" value="${k}" ${i === 0 ? 'checked' : ''}><span class="box" style="display:block"><b>${t('{n}× pembayaran', { n: k })}</b><div style="margin-top:8px;display:grid;gap:4px">${planRows(k)}</div></span></label>`).join('')}</div>
          <div class="field" style="margin-top:14px"><label>${t('Catatan untuk tim ProTalent (opsional)')}</label><textarea name="notes" style="min-height:70px" placeholder="${t('Contoh: waktu terbaik untuk dihubungi')}"></textarea></div></div>
        <label class="check"><input type="checkbox" required> <span>${t('Saya menyatakan data di atas benar dan bersedia dihubungi tim ProTalent untuk verifikasi.')}</span></label>
        <button class="btn block lg">${ic('send')} ${t('Kirim Pengajuan')}</button>
        <a class="btn ghost block" style="margin-top:8px" href="#/pay/${id}">${t('Kembali ke pembayaran penuh')}</a></form></div></div>`);
    $('#f').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => { await api(`/orders/${id}/termin`, { method: 'POST', body: formObj(e.target) }); toast(t('Pengajuan termin terkirim')); render(); }); };
    return;
  }
  const order = ['menunggu_verifikasi', 'dihubungi', 'disetujui', 'kontrak_ditandatangani'];
  const idx = order.indexOf(T.status);
  const paidAll = o.installments.length && o.installments.every(i => i.status === 'lunas');
  const step = (n, title, desc, extra = '') => { const st = n <= idx || (n === 4 && paidAll) ? 'done' : n === idx + 1 ? 'now' : ''; return `<li class="${st}"><span class="dot">${st === 'done' ? ic('check') : n + 1}</span><b>${title}</b><p>${desc}</p>${extra}</li>`; };
  const nextInst = o.installments.find(i => i.status === 'belum');
  app(`<div class="narrow"><div class="page-head"><div class="eyebrow">${t('Pembayaran Termin')}</div><h2 style="margin-top:6px">${esc(T.company_name)}</h2><p><code>${o.code}</code> · ${esc(o.brand)} · ${rp(o.total)}</p></div>
    <div class="card pad-lg"><ol class="timeline">
      ${step(0, t('Pengajuan dikirim'), fdt(T.created_at))}
      ${step(1, t('Verifikasi & panggilan tim ProTalent'), T.status === 'menunggu_verifikasi' ? t('Tim kami akan menghubungi {n} di {p} dalam 1×24 jam kerja.', { n: `<b>${esc(T.pic_name)}</b>`, p: `<b>${esc(T.pic_phone)}</b>` }) : t('Panggilan verifikasi selesai · {d}', { d: fdt(T.called_at) }))}
      ${step(2, t('Persetujuan'), idx >= 2 ? t('Disetujui · {d}', { d: fdt(T.decided_at) }) : t('Menunggu hasil verifikasi'))}
      ${step(3, t('Tanda tangan kontrak online'), T.status === 'kontrak_ditandatangani' ? t('Ditandatangani oleh {n} · {d}', { n: esc(T.signed_name), d: fdt(T.signed_at) }) : idx === 2 ? t('Kontrak siap ditinjau dan ditandatangani.') : t('Tersedia setelah disetujui'),
        T.status === 'disetujui' ? `<a class="btn sm" style="margin-top:10px" href="#/contract/${id}">${ic('file-signature')} ${t('Tinjau & Tanda Tangani Kontrak')}</a>` : T.status === 'kontrak_ditandatangani' ? `<a class="btn sm outline" style="margin-top:10px" href="#/contract/${id}">${ic('file-text')} ${t('Lihat Kontrak')}</a>` : '')}
      ${step(4, t('Pembayaran termin'), paidAll ? t('Semua termin lunas') : T.status === 'kontrak_ditandatangani' ? t('Bayar sesuai jadwal di bawah.') : t('Jadwal cicilan dibuat saat kontrak ditandatangani'))}
    </ol></div>
    ${o.installments.length ? `<div class="card pad-lg section"><div class="card-title">${ic('calendar-clock')}<h3>${t('Jadwal Cicilan')}</h3>${badge(o.status)}</div>
      <div class="tbl"><table><tr><th>${t('Termin')}</th><th>${t('Jatuh tempo')}</th><th>${t('Jumlah')}</th><th></th></tr>
      ${o.installments.map(i => `<tr><td>${i.seq} · ${i.percent}%</td><td>${fdate(i.due_date)}</td><td><b>${rp(i.amount)}</b></td><td style="text-align:right">${i === nextInst ? `<a class="btn sm" href="#/pay/${id}/${i.id}">${ic('landmark')} ${t('Bayar')}</a>` : instBadge(i)}${i.pay_note && i.status === 'belum' ? `<br><small style="color:var(--bad)">${t('Ditolak')}: ${esc(i.pay_note)}</small>` : ''}</td></tr>`).join('')}</table></div>
      ${o.status === 'menunggu_pembayaran' ? `<div class="alert warn" style="margin-top:12px">${ic('info')}<div>${t('Jadwal talent baru terkunci setelah pembayaran termin pertama diverifikasi admin.')}</div></div>` : ''}</div>` : ''}
    <a class="btn ghost block section" href="#/orders">${t('Kembali ke Pesanan Saya')}</a></div>`);
}
function contractHTML(o) {
  const T = o.termin, items = o.installments.length ? o.installments : o.termin_preview;
  const sigBlock = T.status === 'kontrak_ditandatangani'
    ? `<div class="signs"><div><div class="stamp">${esc(company())}<br>${t('Disetujui')}<br>${fdate(T.decided_at)}</div><div class="line">${t('Tim ProTalent')}</div><small>${t('Pihak Pertama')}</small></div>
       <div>${o.signature ? `<img class="sig-img" src="${o.signature}" alt="" style="margin:0 auto">` : ''}<div class="line">${esc(T.signed_name)}</div><small>${t('Pihak Kedua')} · ${fdt(T.signed_at)}</small></div></div>` : '';
  return `<article class="contract">
    <h2>${t('PERJANJIAN KERJA SAMA JASA ENTERTAINMENT')}</h2><div class="no">${T.contract_no ? t('No. {n}', { n: T.contract_no }) : t('Draf kontrak — belum bernomor')}</div>
    <p>${t('Perjanjian ini dibuat secara elektronik melalui platform ProTalent antara:')}</p>
    <div class="parties"><div><b>${t('Pihak Pertama')}</b><br>${esc(company())}<br><small>${t('pengelola ProTalent Entertainment Marketplace, selaku penyelenggara platform & penerima pembayaran')}</small></div>
      <div><b>${t('Pihak Kedua')}</b><br>${esc(T.company_name)}<br><small>${esc(T.company_address)}</small><br><small>${t('Diwakili oleh')} ${esc(T.pic_name)}${T.pic_position ? ' (' + esc(T.pic_position) + ')' : ''}</small></div></div>
    <h4>${t('Pasal 1 — Lingkup Pekerjaan')}</h4>
    <table><tr><td class="muted">${t('Talent')}</td><td>${esc(o.brand)} (${esc(catLabel(o))})</td></tr>
      ${o.kind === 'jasa' ? `<tr><td class="muted">${t('Acara')}</td><td>${esc(t(o.event_type))}</td></tr><tr><td class="muted">${t('Jadwal')}</td><td>${fdate(o.event_date)} · ${o.event_time} · ${o.duration} ${t('jam')}</td></tr>` : `<tr><td class="muted">${t('Produk')}</td><td>${esc(o.product_name)} × ${o.qty}</td></tr>`}
      <tr><td class="muted">${t('Lokasi')}</td><td>${esc(o.location)}</td></tr>${o.perform_detail ? `<tr><td class="muted">${t('Detail')}</td><td>${esc(o.perform_detail)}</td></tr>` : ''}</table>
    <h4>${t('Pasal 2 — Nilai Kontrak')}</h4>${breakdown(o)}
    <h4>${t('Pasal 3 — Skema Pembayaran Termin')}</h4>
    <table>${items.map(i => `<tr><td>${t('Termin {n}', { n: i.seq })} (${i.percent}%)</td><td>${i.due_date ? fdate(i.due_date) : ruleText(i.rule)}</td><td style="text-align:right"><b>${rp(i.amount)}</b></td></tr>`).join('')}</table>
    <p style="font-size:13px;margin-top:8px">${t('Seluruh pembayaran dilakukan melalui transfer ke rekening {b} {n} atas nama {a}.', { b: esc(META.company.bank), n: esc(fmtAcc(META.company.account_no) || '—'), a: esc(META.company.account_name) })}</p>
    <h4>${t('Pasal 4 — Ketentuan')}</h4>
    <ol><li>${t('Jadwal talenta dikunci setelah pembayaran termin pertama diterima.')}</li>
      <li>${t('Keterlambatan pembayaran lebih dari 7 hari dari jatuh tempo dapat mengakibatkan pembatalan layanan.')}</li>
      <li>${t('Pembatalan oleh Pihak Kedua kurang dari 14 hari sebelum acara tidak dapat dikembalikan atas termin yang telah dibayar.')}</li>
      <li>${t('Keadaan kahar (force majeure) diselesaikan secara musyawarah dengan penjadwalan ulang.')}</li>
      <li>${t('Perjanjian ini sah dan mengikat sejak ditandatangani secara elektronik oleh Pihak Kedua.')}</li></ol>
    ${sigBlock}</article>`;
}
async function vContract(id) {
  if (!need('customer')) return;
  const o = await api(`/orders/${id}/contract`);
  const signed = o.termin.status === 'kontrak_ditandatangani';
  app(`<div class="mid"><div class="row between no-print" style="margin-bottom:16px"><a href="#/termin/${id}" class="btn ghost sm">${ic('arrow-left')} ${t('Kembali')}</a>${signed && !inFrame ? `<button class="btn sm outline" onclick="window.print()">${ic('printer')} ${t('Cetak / Simpan PDF')}</button>` : ''}</div>
    ${contractHTML(o)}
    ${signed ? '' : `<div class="card pad-lg section no-print"><div class="card-title">${ic('pen-line')}<h3>${t('Tanda Tangan Elektronik')}</h3></div>
      <form id="sf"><div class="field"><label>${t('Nama lengkap penanda tangan')} <span class="req">*</span></label><input name="signed_name" required value="${esc(o.termin.pic_name)}"></div>
        <label>${t('Tanda tangan')} <span class="req">*</span></label><canvas class="sig-pad" id="pad"></canvas>
        <div class="hint"><span>${t('Gunakan jari atau mouse untuk menandatangani')}</span><button type="button" class="link-btn" id="clr">${t('Hapus')}</button></div>
        <label class="check" style="margin-top:14px"><input type="checkbox" name="agree" required> <span>${t('Saya telah membaca dan menyetujui seluruh isi perjanjian ini.')}</span></label>
        <button class="btn block lg">${ic('file-signature')} ${t('Tanda Tangani Kontrak')}</button></form></div>`}</div>`);
  if (signed) return;
  const cv = $('#pad'), ctx = cv.getContext('2d'); let drawing = false, dirty = false;
  const fit = () => { const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = r.width * dpr; cv.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, r.width, r.height); ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#17140F'; dirty = false; };
  fit();
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.onpointerdown = e => { drawing = true; cv.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.moveTo(...pos(e)); };
  cv.onpointermove = e => { if (!drawing) return; ctx.lineTo(...pos(e)); ctx.stroke(); dirty = true; };
  cv.onpointerup = cv.onpointercancel = () => drawing = false;
  $('#clr').onclick = fit;
  $('#sf').onsubmit = e => {
    e.preventDefault(); if (!dirty) return toast(t('Bubuhkan tanda tangan terlebih dahulu'), true);
    busy(e.submitter, async () => { await api(`/orders/${id}/termin/sign`, { method: 'POST', body: { signed_name: e.target.signed_name.value, agree: e.target.agree.checked, signature: cv.toDataURL('image/png') } }); toast(t('Kontrak berhasil ditandatangani')); go('#/termin/' + id); });
  };
}
function orderCard(o, mode) {
  const det = `<span>${ic('calendar')} ${esc(t(o.event_type))} · ${fdate(o.event_date)} · ${o.event_time} (${o.duration} ${t('jam')})</span><span>${ic('map-pin')} ${esc(o.location)}</span><span>${ic('music-2')} ${esc(o.perform_detail)}</span>`;
  const termin = o.pay_type === 'termin' && o.termin_status;
  const past = o.event_date <= ymd(new Date());
  let act = '', warn = '';
  if (mode === 'customer') {
    if (termin && !['ditolak', 'dibatalkan'].includes(o.termin_status)) act = `<a class="btn sm" href="#/termin/${o.id}">${ic('building-2')} ${t('Kelola Termin')}</a>`;
    else if (o.status === 'menunggu_pembayaran') act = `<a class="btn sm" href="#/pay/${o.id}">${ic('landmark')} ${t('Bayar via Transfer')}</a>`;
    else if (o.status === 'menunggu_verifikasi') act = `<a class="btn sm outline" href="#/pay/${o.id}">${ic('hourglass')} ${t('Lihat Status Pembayaran')}</a>`;
    if (o.status === 'menunggu_pembayaran' && !o.inst_paid && !o.inst_pending && o.termin_status !== 'kontrak_ditandatangani') act += `<button class="btn danger sm" onclick="cancelOrder(${o.id})">${t('Batalkan')}</button>`;
    if (o.status === 'dibayar' && past) act += `<button class="btn outline sm" onclick="custComplete(${o.id})">${ic('check')} ${t('Konfirmasi Acara Selesai')}</button>`;
    if (o.status === 'selesai') act += o.my_rating ? `<span class="muted" style="font-size:12.5px;align-self:center">${t('Ulasan Anda')}: ${stars(o.my_rating)}</span>` : `<button class="btn sm" data-b="${esc(o.brand)}" onclick="reviewModal(${o.id},this.dataset.b)">${ic('star')} ${t('Beri Ulasan')}</button>`;
    act += `<a class="btn ghost sm" href="#/profil/${o.partner_id}">${t('Lihat Talent')}</a>`;
    if (o.pay_note && o.status === 'menunggu_pembayaran') warn = `<div class="alert bad" style="margin-top:10px">${ic('x-circle')}<div>${t('Bukti transfer ditolak')}: ${esc(o.pay_note)}</div></div>`;
  }
  const amt = mode === 'customer' ? `<div class="amt">${rp(o.total || o.amount)}</div>` : '';
  return `<div class="order"><div class="top"><div><div class="code">${o.code} · ${fdt(o.created_at)}</div>
      <b>${mode === 'customer' ? esc(o.brand) : esc(o.customer_name)}</b> <small>· ${esc(t(o.event_type))}</small></div>
      <div style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${badge(o.status)}${termin ? tbadge(o.termin_status) : ''}</div>${amt}
      ${termin && o.inst_count && mode === 'customer' ? `<small>${t('{a}/{b} termin lunas', { a: o.inst_paid, b: o.inst_count })}</small>` : ''}</div></div>
    <div class="det">${det}${o.notes ? `<span>${ic('sticky-note')} ${esc(o.notes)}</span>` : ''}</div>${warn}${act ? `<div class="act">${act}</div>` : ''}</div>`;
}
async function vOrders() {
  if (!need('customer')) return;
  const list = await api('/my/orders');
  app(`<div class="sec-head"><div><div class="eyebrow">${t('Akun Customer')}</div><h2 style="margin-top:6px">${t('Pesanan Saya')}</h2></div><a class="btn sm outline" href="#/marketplace">${ic('plus')} ${t('Pesan Jasa')}</a></div>
    ${list.length ? `<div class="list">${list.map(o => orderCard(o, 'customer')).join('')}</div>` : empty(`${t('Belum ada pesanan.')} <a href="#/marketplace">${t('Cari talenta sekarang')}</a>`, 'receipt-text')}${footer()}`);
}
async function cancelOrder(id) { if (!(await ask(t('Batalkan pesanan ini?')))) return; try { await api(`/orders/${id}/cancel`, { method: 'POST' }); toast(t('Pesanan dibatalkan')); render(); } catch (e) { toast(e.message, true); } }
async function custComplete(id) { if (!(await ask(t('Konfirmasi acara sudah berlangsung dan talent tampil dengan baik?')))) return; try { await api(`/orders/${id}/complete`, { method: 'POST' }); toast(t('Terima kasih! Silakan beri ulasan')); render(); } catch (e) { toast(e.message, true); } }
function reviewModal(id, brand) {
  openModal(`<h3>${t('Beri ulasan untuk {b}', { b: esc(brand) })}</h3><p style="font-size:13px">${t('Bagaimana pengalaman Anda menggunakan layanan ini?')}</p>
    <form id="rf"><div class="star-pick" id="sp">${[1, 2, 3, 4, 5].map(i => `<span data-v="${i}">★</span>`).join('')}</div><input type="hidden" name="rating" id="rv">
      <div class="field"><textarea name="comment" required placeholder="${t('Ceritakan pengalaman Anda…')}"></textarea></div>
      <div class="row"><button type="button" class="btn ghost" onclick="closeModal()">${t('Batal')}</button><button class="btn" style="flex:1">${t('Kirim Ulasan')}</button></div></form>`);
  const paint = v => $$('#sp span').forEach(s => s.classList.toggle('on', +s.dataset.v <= v));
  $$('#sp span').forEach(s => { s.onclick = () => { $('#rv').value = s.dataset.v; paint(+s.dataset.v); }; s.onmouseenter = () => paint(+s.dataset.v); });
  $('#sp').onmouseleave = () => paint(+$('#rv').value || 0);
  $('#rf').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => { await api(`/orders/${id}/review`, { method: 'POST', body: formObj(e.target) }); closeModal(); toast(t('Terima kasih atas ulasan Anda!')); render(); }); };
}
/* ================= views: admin (tim ProTalent) ================= */
async function vAdmin(tab = 'bayar') {
  if (!need('admin')) return;
  const D = await api('/admin/overview'), S = D.stats;
  const talents = tab === 'talent' ? await api('/admin/talents') : [];
  const pendingTermin = D.termin.filter(a => ['menunggu_verifikasi', 'dihubungi'].includes(a.status)).length;
  const tabs = [['bayar', 'banknote', 'Verifikasi Pembayaran', S.pending_payments], ['talent', 'users', 'Kelola Talent'], ['termin', 'building-2', 'Pengajuan Termin', pendingTermin],
    ['orders', 'receipt-text', 'Pesanan'], ['rekening', 'landmark', 'Rekening & WhatsApp']];
  if (!tabs.find(x => x[0] === tab)) tab = 'bayar';
  let body = '';
  if (tab === 'bayar') body = adminPayments(D);
  if (tab === 'talent') body = adminTalents(talents);
  if (tab === 'termin') body = adminTermin(D);
  if (tab === 'orders') body = `<div class="card"><div class="tbl"><table><tr><th>${t('Kode')}</th><th>${t('Customer')}</th><th>${t('Talent')}</th><th>${t('Acara')}</th><th>${t('Total')}</th><th>${t('Status')}</th><th></th></tr>
      ${D.orders.map(o => `<tr><td><code>${o.code}</code><br><small>${fdate(o.created_at)}</small></td><td>${esc(o.customer_name)}<br><small>${esc(o.customer_phone || '')}</small></td><td>${esc(o.brand)}</td><td>${fdate(o.event_date)}<br><small>${o.event_time} · ${o.duration} ${t('jam')}</small></td>
        <td>${rp(o.total || o.amount)}${o.pay_type === 'termin' ? `<br>${tbadge(o.termin_status)}` : ''}</td><td>${badge(o.status)}</td><td>${o.status === 'dibayar' ? `<button class="btn sm outline" onclick="adminComplete(${o.id})">${t('Tandai Selesai')}</button>` : ''}</td></tr>`).join('')}</table></div></div>`;
  if (tab === 'rekening') body = adminRekening();
  app(`<div class="page-head"><div class="eyebrow">${t('Tim ProTalent')} · ${esc(company())}</div><h2 style="margin-top:6px">${t('Panel Admin')}</h2></div>
    <div class="grid-stats">${stat('Nilai transaksi (GMV)', 'trending-up', rp(S.gmv), 1)}${stat('Menunggu verifikasi', 'hourglass', S.pending_payments)}${stat('Acara mendatang', 'calendar-clock', S.upcoming)}
      ${stat('Platform fee customer', 'percent', rp(S.fee))}${stat('PPN terkumpul', 'receipt', rp(S.ppn))}${stat('Talent aktif', 'users', S.talents)}</div>
    <nav class="tabs section">${tabs.map(x => `<a href="#/admin/${x[0]}" class="${x[0] === tab ? 'on' : ''}">${ic(x[1])} ${t(x[2])}${x[3] ? ` <span class="cnt">${x[3]}</span>` : ''}</a>`).join('')}</nav>
    ${body}${footer()}`);
  bindGallery(); bindCopy();
  if (tab === 'talent') { const s = $('#tq'); if (s) s.oninput = () => { const q = s.value.toLowerCase(); $$('.trow').forEach(r => r.hidden = !r.dataset.q.includes(q)); }; }
  if (tab === 'rekening') bindRekening();
}
function adminPayments(D) {
  const C = META.company;
  if (!D.payments.length) return `${empty(t('Tidak ada pembayaran yang menunggu verifikasi.'), 'banknote')}`;
  return `<div class="alert warn" style="margin-bottom:14px">${ic('info')}<div>${t('Cocokkan setiap bukti dengan mutasi rekening {b} {n} a.n. {a} sebelum menekan Verifikasi. Jadwal talent terkunci setelah diverifikasi.', { b: esc(C.bank), n: esc(fmtAcc(C.account_no) || '—'), a: esc(C.account_name) })}</div></div>
    <div class="list">${D.payments.map(x => `<div class="order"><div class="top"><div><div class="code">${x.code} · ${esc(t(x.label))}</div><b>${esc(x.customer_name)}</b> <small>→ ${esc(x.brand)}</small></div>
      <div style="text-align:right"><div class="amt">${rp(x.amount)}</div><small>${t('Dikirim {d}', { d: fdt(x.submitted_at) })}</small></div></div>
      <div class="pay-grid">${x.proof ? `<img class="proof-thumb" src="${esc(x.proof)}" data-zoom="${esc(x.proof)}" data-cap="${esc(x.code)}" alt="${t('Bukti transfer')}">` : ''}
        <dl class="sum"><dt>${t('Pengirim')}</dt><dd>${esc(x.sender)}</dd><dt>${t('Bank pengirim')}</dt><dd>${esc(x.bank)}</dd><dt>${t('Jumlah')}</dt><dd>${rp(x.amount)} ${copyBtn(x.amount)}</dd>
          <dt>${t('Acara')}</dt><dd>${esc(t(x.event_type))} · ${fdate(x.event_date)} ${x.event_time}</dd><dt>${t('Kontak customer')}</dt><dd>${esc(x.customer_phone || '-')}</dd></dl></div>
      ${x.conflict ? `<div class="alert bad" style="margin-top:10px">${ic('alert-triangle')}<div>${esc(x.conflict)}<br>${t('Slot sudah diambil pesanan lain — tolak pembayaran ini dan proses pengembalian dana.')}</div></div>` : ''}
      <div class="act"><button class="btn sm" onclick="adminPay('${x.type}',${x.id},'verify')" ${x.conflict ? 'disabled' : ''}>${ic('check-circle')} ${t('Verifikasi Pembayaran')}</button>
        <button class="btn sm danger" onclick="adminPay('${x.type}',${x.id},'reject')">${t('Tolak')}</button></div></div>`).join('')}</div>`;
}
async function adminPay(kind, id, action) {
  if (action === 'verify') {
    if (!(await ask(t('Dana sudah masuk ke rekening perusahaan dan sesuai nominal?')))) return;
    try { await api(`/admin/payments/${kind}/${id}/verify`, { method: 'POST' }); toast(t('Pembayaran diverifikasi. Jadwal talent terkunci.')); render(); } catch (e) { toast(e.message, true); }
    return;
  }
  openModal(`<h3>${t('Tolak Pembayaran')}</h3><form id="af" style="margin-top:14px"><div class="field"><label>${t('Alasan penolakan (dikirim ke customer)')}</label><textarea name="note" required placeholder="${t('Contoh: Nominal tidak sesuai / dana belum masuk / bukti tidak terbaca')}"></textarea></div>
    <div class="row"><button type="button" class="btn ghost" onclick="closeModal()">${t('Batal')}</button><button class="btn danger" style="flex:1">${t('Tolak')}</button></div></form>`);
  $('#af').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => { await api(`/admin/payments/${kind}/${id}/reject`, { method: 'POST', body: formObj(e.target) }); closeModal(); toast(t('Pembayaran ditolak, customer diminta mengunggah ulang')); render(); }); };
}
async function adminComplete(id) { if (!(await ask(t('Tandai pesanan ini selesai?')))) return; try { await api(`/admin/orders/${id}/complete`, { method: 'POST' }); toast(t('Pesanan selesai')); render(); } catch (e) { toast(e.message, true); } }
function adminTalents(list) {
  return `<div class="row between" style="margin-bottom:14px"><form class="searchbar" style="flex:1;min-width:220px" onsubmit="return false">${ic('search')}<input id="tq" placeholder="${t('Cari talent…')}"></form>
      <a class="btn" href="#/admin/talent/new">${ic('user-plus')} ${t('Tambah Talent')}</a></div>
    ${list.length ? `<div class="card" style="padding:6px">${list.map(p => `<div class="trow" data-q="${esc((p.brand + ' ' + p.name + ' ' + p.category + ' ' + p.email).toLowerCase())}">
      <img class="avatar sm" src="${esc(p.photo)}" alt=""><div style="flex:1;min-width:0"><b>${esc(p.brand)}</b> ${p.featured ? `<span class="badge b-proc">${t('Unggulan')}</span>` : ''}${p.active ? '' : ` <span class="badge b-bad">${t('Nonaktif')}</span>`}
        <div class="muted" style="font-size:12.5px">${esc(catLabel(p))} · ${TIERS().map(x => `${t(x.label)} ${rp(rateOf(p, x.key))}`).join(' / ')} · ${t('{n} galeri', { n: p.media.length })} · ${t('{n} acara mendatang', { n: p.upcoming })}</div>
        <div class="muted" style="font-size:12px">${ic('log-in')} ${esc(p.email)}</div></div>
      <div class="trow-act"><a class="btn sm" href="#/admin/talent/${p.id}">${ic('pencil')} ${t('Edit')}</a><a class="icon-btn sm" href="#/profil/${p.id}" title="${t('Lihat profil')}">${ic('eye')}</a>
        <button class="icon-btn sm ${p.active ? 'danger' : ''}" title="${p.active ? t('Nonaktifkan') : t('Aktifkan')}" onclick="toggleTalent(${p.id},${p.active ? 0 : 1})">${ic('power')}</button></div></div>`).join('')}</div>`
      : empty(`${t('Belum ada talent.')} <a href="#/admin/talent/new">${t('Tambah talent pertama')}</a>`, 'users')}`;
}
async function toggleTalent(id, active) {
  if (!(await ask(active ? t('Aktifkan kembali talent ini? Profil akan tampil di marketplace.') : t('Nonaktifkan talent ini? Profil disembunyikan dari marketplace dan talent tidak bisa login.')))) return;
  try { await api(`/admin/talents/${id}/active`, { method: 'POST', body: { active } }); toast(t('Status talent diperbarui')); render(); } catch (e) { toast(e.message, true); }
}
function adminRekening() {
  const C = META.company;
  return `<div class="grid-2"><div class="card pad-lg"><div class="card-title">${ic('landmark')}<h3>${t('Rekening Penerimaan Pembayaran')}</h3></div>
      <p style="font-size:13px;margin-bottom:14px">${t('Satu-satunya rekening tujuan transfer customer. Ditampilkan di halaman pembayaran.')}</p>
      <form id="rf"><div class="field"><label>${t('Nama perusahaan')}</label><input name="company_name" value="${esc(C.company_name)}" required></div>
        <div class="two"><div class="field"><label>${t('Bank')}</label><input name="bank" value="${esc(C.bank)}" required></div><div class="field"><label>${t('Cabang (opsional)')}</label><input name="bank_branch" value="${esc(C.bank_branch || '')}"></div></div>
        <div class="field"><label>${t('Nomor rekening')}</label><input name="account_no" inputmode="numeric" value="${esc(C.account_no)}" placeholder="${t('Contoh: 1234567890')}"></div>
        <div class="field"><label>${t('Atas nama')}</label><input name="account_name" value="${esc(C.account_name)}" required></div>
        <div class="field"><label>${t('Nomor WhatsApp admin')}</label><input name="whatsapp" type="tel" inputmode="tel" value="${C.whatsapp ? '0' + esc(C.whatsapp.replace(/^62/, '')) : ''}" placeholder="081234567890">
          <div class="hint">${t('Dipakai tombol WhatsApp di seluruh aplikasi (customer & talent).')}</div></div>
        <button class="btn block">${ic('save')} ${t('Simpan Pengaturan')}</button></form></div>
    <div class="card pad-lg"><div class="card-title">${ic('eye')}<h3>${t('Pratinjau untuk customer')}</h3></div><div class="bankcard">
      <div class="row between"><span class="bk-bank">${ic('landmark')} ${esc(C.bank)}</span><span class="bk-tag">${t('Rekening resmi')}</span></div>
      <div class="bk-label">${t('Nomor rekening')}</div><div class="bk-no">${C.account_no ? fmtAcc(C.account_no) : `<span class="bk-pending">${t('Akan diperbarui')}</span>`}</div>
      <div class="bk-label">${t('Atas nama')}</div><div class="bk-name">${esc(C.account_name)}</div></div></div></div>`;
}
function bindRekening() {
  $('#rf').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => { META.company = await api('/admin/settings', { method: 'POST', body: formObj(e.target) }); toast(t('Pengaturan disimpan')); render(); }); };
}
function adminTermin(D) {
  const f = SS.getItem('pt_af') || 'proses';
  const groups = { proses: ['menunggu_verifikasi', 'dihubungi', 'disetujui'], aktif: ['kontrak_ditandatangani'], selesai: ['ditolak', 'dibatalkan'] };
  const apps = D.termin.filter(a => groups[f].includes(a.status));
  const box = (title, html) => `<div class="card soft" style="padding:12px;font-size:12.5px"><b>${title}</b><br>${html}</div>`;
  const appCard = a => `<div class="order"><div class="top"><div><div class="code">${a.code} · ${fdt(a.created_at)}</div><b>${esc(a.company_name)}</b> <small>· ${esc(a.company_field || '')}</small></div>
      <div style="text-align:right">${tbadge(a.status)}<div class="amt">${rp(a.total)}</div><small>${t('{n}× pembayaran', { n: a.plan })}</small></div></div>
    <div class="grid-3" style="margin-top:12px;gap:10px">
      ${box(t('Perusahaan'), `${esc(a.company_address)}${a.npwp ? `<br>NPWP ${esc(a.npwp)}` : ''}`)}
      ${box(t('Owner'), `${esc(a.owner_name)}<br>${esc(a.owner_phone)}${a.owner_email ? `<br>${esc(a.owner_email)}` : ''}`)}
      ${box(t('Penanggung jawab'), `${esc(a.pic_name)}${a.pic_position ? ' · ' + esc(a.pic_position) : ''}<br>${esc(a.pic_phone)}<br>${esc(a.pic_email)}`)}
      ${box(t('Pesanan'), `${esc(a.brand)} · ${esc(t(a.event_type))} · ${fdate(a.event_date)} ${a.event_time}<br>${esc(a.customer_name)} · ${esc(a.customer_phone)}`)}</div>
    ${a.notes ? `<div class="alert info" style="margin-top:10px">${ic('sticky-note')}<div>${esc(a.notes)}</div></div>` : ''}
    ${a.call_note ? `<div class="alert info" style="margin-top:10px">${ic('phone-call')}<div><b>${t('Catatan panggilan')}</b> · ${fdt(a.called_at)}<br>${esc(a.call_note)}</div></div>` : ''}
    ${a.admin_note ? `<div class="alert ${a.status === 'ditolak' ? 'bad' : 'ok'}" style="margin-top:10px">${ic('message-square')}<div>${esc(a.admin_note)}</div></div>` : ''}
    ${a.installments.length ? `<div class="tbl" style="margin-top:10px"><table>${a.installments.map(i => `<tr><td>${t('Termin {n}', { n: i.seq })} · ${i.percent}%</td><td>${fdate(i.due_date)}</td><td>${rp(i.amount)}</td><td>${instBadge(i)}</td></tr>`).join('')}</table></div>` : ''}
    <div class="act">
      ${['menunggu_verifikasi', 'dihubungi'].includes(a.status) ? `<button class="btn sm outline" onclick="adminAct(${a.id},'call')">${ic('phone-call')} ${t('Catat Panggilan Verifikasi')}</button>` : ''}
      ${a.status === 'dihubungi' ? `<button class="btn sm" onclick="adminAct(${a.id},'approve')">${ic('check')} ${t('Setujui')}</button>` : ''}
      ${['menunggu_verifikasi', 'dihubungi'].includes(a.status) ? `<button class="btn sm danger" onclick="adminAct(${a.id},'reject')">${t('Tolak')}</button>` : ''}
      ${a.status === 'disetujui' ? `<span class="muted" style="font-size:12.5px;align-self:center">${t('Menunggu customer menandatangani kontrak')}</span>` : ''}
      ${a.status === 'kontrak_ditandatangani' ? `<span class="muted" style="font-size:12.5px;align-self:center">${t('Kontrak {n} · ditandatangani {s}', { n: a.contract_no, s: esc(a.signed_name) })}</span><button class="btn sm ghost" onclick="adminSig(${a.id})">${ic('pen-line')} ${t('Lihat tanda tangan')}</button>` : ''}
    </div></div>`;
  return `<div class="seg" style="margin-bottom:14px">${[['proses', 'Perlu Tindakan'], ['aktif', 'Kontrak Aktif'], ['selesai', 'Ditolak / Batal']].map(([k, l]) => `<button class="${k === f ? 'on' : ''}" onclick="SS.setItem('pt_af','${k}');render()">${t(l)} (${D.termin.filter(a => groups[k].includes(a.status)).length})</button>`).join('')}</div>
    ${apps.length ? `<div class="list">${apps.map(appCard).join('')}</div>` : empty(t('Tidak ada pengajuan di kategori ini.'), 'building-2')}`;
}
const instBadge = i => i.status === 'lunas' ? `<span class="badge b-done">${t('Lunas')}</span>` : i.status === 'menunggu_verifikasi' ? `<span class="badge b-paid">${t('Menunggu verifikasi')}</span>` : `<span class="badge b-muted">${t('Belum')}</span>`;
/* ================= views: talent ================= */
const stat = (k, icon, v, hl) => `<div class="stat ${hl ? 'hl' : ''}"><div class="k">${ic(icon)} ${t(k)}</div><div class="v">${v}</div></div>`;
async function vTalentDash(tab = 'ringkasan') {
  if (!need('talent')) return;
  if (tab === 'profil') return go('#/profil/' + ME.id);
  const D = await api('/talent/dashboard'), S = D.stats, M = D.me;
  const tabs = [['ringkasan', 'layout-dashboard', 'Ringkasan'], ['pesanan', 'clipboard-list', 'Pesanan', S.upcoming], ['kalender', 'calendar-days', 'Kalender']];
  if (!tabs.find(x => x[0] === tab)) tab = 'ringkasan';
  let body = '';
  if (tab === 'ringkasan') body = `<div class="grid-stats">${stat('Acara mendatang', 'calendar-clock', S.upcoming, 1)}${stat('Acara bulan ini', 'calendar', S.this_month)}${stat('Acara selesai', 'check-circle', S.done)}
      ${stat('Rating', 'star', (S.rating || '–') + ' ★ (' + S.review_count + ')')}${stat('Tanggal diblokir', 'calendar-x', S.blocked)}</div>
    <div class="alert info section">${ic('info')}<div style="flex:1">${t('Profil, galeri, tarif dan pembayaran dikelola oleh admin ProTalent. Hubungi admin bila ada data yang perlu diubah.')}<div style="margin-top:10px">${waButton(t('Halo Admin ProTalent, saya {b} (talent). Saya ingin mengubah data profil saya.', { b: M.brand }), t('Hubungi Admin'), 'sm')}</div></div></div>
    <section class="section"><div class="sec-head"><h3>${t('Acara mendatang')}</h3><a href="#/talent/pesanan">${t('Semua pesanan')} ${ic('chevron-right')}</a></div>
      ${D.upcoming.length ? `<div class="list">${D.upcoming.slice(0, 5).map(o => orderCard(o, 'talent')).join('')}</div>` : empty(t('Belum ada acara mendatang.'), 'calendar')}</section>
    <section class="section"><div class="sec-head"><h3>${t('Ulasan terbaru')}</h3></div>
      ${D.reviews.length ? `<div class="card">${D.reviews.slice(0, 4).map(r => `<div class="review"><div class="row between"><b style="font-size:13.5px">${esc(r.name)}</b>${stars(r.rating)}</div><p style="font-size:13.5px;margin-top:4px">${esc(r.comment)}</p><small>${fdate(r.created_at)}</small></div>`).join('')}</div>` : empty(t('Belum ada ulasan.'), 'star')}</section>`;
  if (tab === 'pesanan') {
    const f = SS.getItem('pt_tf') || 'mendatang', td = ymd(new Date());
    const groups = { mendatang: o => o.status === 'dibayar' && o.event_date >= td, selesai: o => o.status === 'selesai' || (o.status === 'dibayar' && o.event_date < td), semua: () => true };
    const list = D.orders.filter(groups[f]).sort((a, b) => f === 'mendatang' ? a.event_date.localeCompare(b.event_date) : b.event_date.localeCompare(a.event_date));
    body = `<div class="seg" style="margin-bottom:14px">${[['mendatang', 'Mendatang'], ['selesai', 'Sudah lewat'], ['semua', 'Semua']].map(([k, l]) =>
      `<button class="${k === f ? 'on' : ''}" onclick="SS.setItem('pt_tf','${k}');render()">${t(l)} (${D.orders.filter(groups[k]).length})</button>`).join('')}</div>
      <div class="alert info" style="margin-bottom:14px">${ic('info')}<div>${t('Hanya pesanan yang pembayarannya sudah diverifikasi admin yang tampil di sini. Jadwal pesanan otomatis terkunci di kalender Anda.')}</div></div>
      ${list.length ? `<div class="list">${list.map(o => orderCard(o, 'talent')).join('')}</div>` : empty(t('Tidak ada pesanan di kategori ini.'))}`;
  }
  if (tab === 'kalender') body = `<div class="alert info" style="margin-bottom:16px">${ic('shield-check')}<div><b>${t('Kalender ketersediaan.')}</b> ${t('Pesanan terkonfirmasi otomatis masuk ke kalender. Blokir tanggal/jam saat Anda ada job lain atau libur agar customer tidak bisa memesan di waktu tersebut.')}</div></div>
    <div class="grid-2"><div class="card" id="mcal"></div>
    <div class="card pad-lg"><div class="card-title">${ic('calendar-x')}<h3>${t('Tandai Tidak Tersedia')}</h3></div>
      <form id="sf"><div class="field"><label>${t('Tanggal')}</label><input type="date" name="date" min="${ymd(new Date())}" required></div>
        <label class="check"><input type="checkbox" name="all_day" id="allday" checked> <span>${t('Seharian penuh')}</span></label>
        <div class="two" id="hrs" style="display:none"><div class="field"><label>${t('Jam mulai')}</label><input type="time" name="start_time" value="18:00"></div><div class="field"><label>${t('Jam selesai')}</label><input type="time" name="end_time" value="23:00"></div></div>
        <div class="field"><label>${t('Keterangan')}</label><input name="note" placeholder="${t('Contoh: Job luar kota / Libur / Acara pribadi')}"></div>
        <button class="btn block">${ic('plus')} ${t('Tambah ke Kalender')}</button></form></div></div>
    <div class="card pad-lg section"><div class="card-title">${ic('clipboard-list')}<h3 id="avt">${t('Daftar Ketersediaan')}</h3></div><div id="avl"></div></div>`;
  app(`<div class="dash-head"><img class="avatar" src="${esc(M.photo || 'img/placeholder.svg')}" alt="">
      <div style="flex:1;min-width:0"><div class="eyebrow">${t('Dashboard Talent')} · ${esc(catLabel(M))}</div><h2 style="margin-top:4px">${esc(M.brand)}</h2></div>
      <a class="btn sm outline" href="#/profil/${M.id}">${ic('external-link')} ${t('Profil Publik')}</a></div>
    <nav class="tabs">${tabs.map(x => `<a href="#/talent/${x[0]}" class="${x[0] === tab ? 'on' : ''}">${ic(x[1])} ${t(x[2])}${x[3] ? ` <span class="cnt">${x[3]}</span>` : ''}</a>`).join('')}</nav>
    <div id="tab">${body}</div>${footer()}`);
  if (tab === 'kalender') bindTalentCal();
}
let MCAL, AVF = 'semua';
function bindTalentCal() {
  MCAL = mountCalendar($('#mcal'), { load: m => api('/talent/schedule?month=' + m), detailed: true, onMonth: renderAvail,
    onPick: d => { $('#sf').date.value = d; $('#sf').scrollIntoView({ behavior: 'smooth' }); }, pickLabel: 'Tandai tidak tersedia' });
  $('#allday').onchange = e => $('#hrs').style.display = e.target.checked ? 'none' : '';
  $('#sf').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => { await api('/talent/schedule', { method: 'POST', body: { ...formObj(e.target), all_day: $('#allday').checked } }); toast(t('Kalender diperbarui')); MCAL.select(e.target.date.value); e.target.reset(); $('#allday').checked = true; $('#hrs').style.display = 'none'; }); };
}
/* daftar tanggal dalam bulan yang ditampilkan: tersedia / sebagian terisi / tidak tersedia */
function renderAvail(slots, y, m, dayList) {
  const box = $('#avl'); if (!box) return;
  const td = ymd(new Date()), days = new Date(y, m + 1, 0).getDate(), rows = [];
  for (let i = 1; i <= days; i++) {
    const d = `${y}-${pad(m + 1)}-${pad(i)}`; if (d < td) continue;
    const ev = dayList(d), full = ev.some(e => e.all_day), st = full ? 'off' : ev.length ? 'part' : 'free';
    const info = ev.map(e => e.kind === 'booking' ? `${t('Pesanan')} ${e.start}–${e.end} · ${esc(t(e.label))}` : e.all_day ? esc(t(e.label)) : `${t('Diblokir')} ${e.start}–${e.end} · ${esc(t(e.label))}`).join('<br>');
    rows.push({ d, st, info });
  }
  const cnt = k => rows.filter(r => r.st === k).length;
  const lbl = { free: t('Tersedia'), part: t('Sebagian terisi'), off: t('Tidak tersedia') };
  const shown = rows.filter(r => AVF === 'semua' || (AVF === 'free' ? r.st === 'free' : r.st !== 'free'));
  $('#avt').textContent = t('Daftar Ketersediaan · {m}', { m: `${(LANG === 'en' ? MONTHS_EN : MONTHS_ID)[m]} ${y}` });
  box.innerHTML = `<div class="seg" style="margin-bottom:12px">${[['semua', t('Semua') + ` (${rows.length})`], ['free', lbl.free + ` (${cnt('free')})`], ['busy', t('Terisi / diblokir') + ` (${cnt('part') + cnt('off')})`]].map(([k, l]) => `<button type="button" data-avf="${k}" class="${AVF === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${shown.length ? `<div class="avail">${shown.map(r => `<div class="av-row ${r.st}"><div class="av-date"><b>${new Date(r.d + 'T00:00').getDate()}</b><span>${new Date(r.d + 'T00:00').toLocaleDateString(locale(), { weekday: 'short' })}</span></div>
      <div class="av-info"><span class="av-chip">${lbl[r.st]}</span>${r.info ? `<small>${r.info}</small>` : ''}</div></div>`).join('')}</div>` : `<p class="muted">${t('Tidak ada tanggal di kategori ini.')}</p>`}`;
  $$('[data-avf]', box).forEach(b => b.onclick = () => { AVF = b.dataset.avf; renderAvail(slots, y, m, dayList); });
}
/* admin: tambah / ubah talent + galeri foto & video */
async function vTalentForm(id) {
  if (!need('admin')) return;
  const isNew = id === 'new', p = isNew ? null : await api('/admin/talents/' + id);
  const v = (k, d = '') => esc(p ? (p[k] ?? d) : d);
  app(`<div class="mid"><a href="#/admin/talent" class="btn ghost sm" style="margin-bottom:14px">${ic('arrow-left')} ${t('Kembali ke daftar talent')}</a>
    <div class="page-head"><div class="eyebrow">${t('Admin ProTalent')}</div><h2 style="margin-top:6px">${isNew ? t('Tambah Talent') : t('Edit Talent · {b}', { b: esc(p.brand) })}</h2>
      ${isNew ? `<p>${t('Isi profil talent. Galeri foto & video dapat diunggah setelah talent disimpan.')}</p>` : `<p><a href="#/profil/${p.id}">${ic('external-link')} ${t('Lihat profil publik')}</a></p>`}</div>
    <div class="card pad-lg"><form id="tf">
      <div class="form-section"><h4><span class="n">1</span>${t('Data Talent')}</h4>
        <div class="two"><div class="field"><label>${t('Kategori')} <span class="req">*</span></label><select name="category" required><option value="">— ${t('Pilih kategori')} —</option>${META.categories.map(c => `<option value="${c}" ${p && p.category === c ? 'selected' : ''}>${catName(c)}</option>`).join('')}</select></div>
          <div class="field"><label>${t('Nama talent / nama panggung')} <span class="req">*</span></label><input name="brand" required value="${v('brand')}" placeholder="${t('Contoh: Duo Senja')}"></div></div>
        <div class="field"><label>${t('Jenis talent')} <span class="req">*</span></label><textarea name="services" id="svc" required style="min-height:80px" placeholder="${t('Contoh: Duo akustik vokal wanita dan gitar untuk wedding ceremony, cocktail hour dan café.')}">${v('services')}</textarea>
          <div class="hint"><span>${t('Maksimal 50 kata · tampil sebagai headline profil')}</span><span id="svcc"></span></div></div>
        <div class="two"><div class="field"><label>${t('Nama penanggung jawab')} <span class="req">*</span></label><input name="name" required minlength="3" value="${v('name')}"></div>
          <div class="field"><label>${t('Kota')}</label><input name="city" value="${v('city', 'Yogyakarta')}"></div></div>
        <div class="field"><label>${t('Tarif per jam')} <span class="req">*</span></label>
          <div class="hint" style="margin:-2px 0 8px">${t('Harga yang dibayar customer mengikuti jenis acara yang dipilih.')}</div>
          <div class="grid-3" style="gap:10px">${TIERS().map(x => { const k = x.key === 'reguler' ? 'rate' : 'rate_' + x.key, val = p ? rateOf(p, x.key) : ''; return `<div class="rate-in"><label>${ic(TIER_ICON[x.key])} ${t(x.label)}</label><input name="${k}" type="number" min="50000" step="1000" required value="${esc(val)}" placeholder="${x.key === 'reguler' ? '500000' : x.key === 'mini' ? '750000' : '1000000'}"><small>${t(x.desc)}</small></div>`; }).join('')}</div></div>
        <label class="check"><input type="checkbox" name="featured" value="1" ${p && p.featured ? 'checked' : ''}> <span>${t('Tampilkan sebagai Talent Unggulan')}</span></label></div>
      <div class="form-section"><h4><span class="n">2</span>${t('Foto Profil & Sampul')}</h4>
        <div class="photo-up"><img class="avatar md" id="pv" src="${p ? esc(p.photo) : 'img/placeholder.svg'}" alt="" style="border-radius:50%">
          <div style="flex:1;min-width:200px"><label>${t('Foto profil')}</label><input type="file" name="photo" id="ph" accept="image/png,image/jpeg,image/webp,image/gif"><div class="hint">${t('Persegi, JPG/PNG/WEBP, maks 10 MB.')}</div></div></div>
        <div class="field" style="margin-top:14px"><label>${t('Foto sampul (opsional)')}</label><div class="cover-pv" id="cpv"${p && p.cover ? ` style="background-image:url('${esc(p.cover)}')"` : ''}></div>
          <input type="file" name="cover" id="cv" accept="image/png,image/jpeg,image/webp"><div class="hint">${t('Lebar ±1584×396 px. Bila kosong, memakai sampul emas bawaan.')}</div>
          ${p && p.cover ? `<label class="check"><input type="checkbox" name="remove_cover" value="1"> <span>${t('Hapus foto sampul')}</span></label>` : ''}</div></div>
      <div class="form-section"><h4><span class="n">3</span>${t('Bio (Tentang)')}</h4>
        <div class="field"><textarea name="bio" id="bio" required style="min-height:240px" placeholder="${t('Ceritakan perjalanan karier, gaya penampilan, formasi, acara/venue yang pernah ditangani, peralatan, dan keunggulan talent.')}">${v('bio')}</textarea>
          <div class="hint"><span>${t('Sekitar 500 kata (10–500 kata). Tampil di bagian Tentang.')}</span><span id="bioc"></span></div></div></div>
      <div class="form-section"><h4><span class="n">4</span>${t('Profil Profesional (opsional)')}</h4>
        <div class="field"><label>${t('Keahlian / genre')}</label><input name="skills" value="${v('skills_raw')}" placeholder="${t('Pisahkan dengan koma: Pop, Jazz, Wedding, Bilingual')}"></div>
        <div class="field"><label>${t('Pengalaman')}</label><textarea name="experience" style="min-height:120px" placeholder="2019 – sekarang | Resident band | Café Prawirotaman | Tampil 3 malam per minggu">${v('experience_raw')}</textarea>
          <div class="hint">${t('Satu baris per pengalaman: Periode | Peran | Tempat/Klien | Keterangan')}</div></div>
        <div class="field"><label>${t('Pendidikan & pelatihan')}</label><textarea name="education" style="min-height:80px" placeholder="2016 | S1 Musik | Institut Seni">${v('education_raw')}</textarea>
          <div class="hint">${t('Satu baris per item: Tahun | Program | Lembaga')}</div></div></div>
      <div class="form-section"><h4><span class="n">5</span>${t('Akun Login Talent')}</h4>
        <p style="font-size:13px;margin-bottom:12px">${t('Talent memakai akun ini untuk melihat pesanan dan mengatur kalender ketersediaan.')}</p>
        <div class="two"><div class="field"><label>${t('Email login')} <span class="req">*</span></label><input name="email" type="email" required value="${v('email')}"></div>
          <div class="field"><label>${t('Nomor telepon / WhatsApp')}</label><input name="phone" type="tel" value="${v('phone')}" placeholder="081234567890"></div></div>
        <div class="field"><label>${t('Kata sandi')} ${isNew ? '<span class="req">*</span>' : ''}</label><input name="password" type="text" ${isNew ? 'required minlength="6"' : ''} autocomplete="new-password" placeholder="${isNew ? t('Minimal 6 karakter') : t('Kosongkan bila tidak diubah')}"></div></div>
      <button class="btn block lg">${ic('save')} ${isNew ? t('Simpan & Lanjut Unggah Galeri') : t('Simpan Perubahan')}</button></form></div>
    ${isNew ? '' : `<div class="card pad-lg section" id="gal"><div class="card-title">${ic('images')}<h3>${t('Galeri Foto & Video')}</h3><small>${p.media.length}/${META.media_limit}</small></div>
      <p style="font-size:13px;margin-bottom:14px">${t('Tampil di bagian Unggulan pada profil talent. Foto maks 10 MB (JPG/PNG/WEBP/GIF), video maks 50 MB (MP4/WEBM/MOV).')}</p>
      <form id="gf"><div class="field"><input type="file" name="file" id="gfile" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" multiple required><div class="hint" id="ginfo"></div></div>
        <div class="field"><label>${t('Keterangan (opsional)')}</label><input name="caption" maxlength="150" placeholder="${t('Contoh: Live at Wedding Royal Ambarrukmo 2026')}"></div>
        <div class="progress" id="gprog" hidden><i></i><span>0%</span></div>
        <button class="btn block" id="gbtn">${ic('upload-cloud')} ${t('Unggah ke Galeri')}</button></form>
      <div style="margin-top:18px">${galleryHTML(p.media, true)}</div></div>`}</div>`);
  counter($('#svc'), $('#svcc'), 50); counter($('#bio'), $('#bioc'), 500);
  $('#ph').onchange = e => { const f = e.target.files[0]; if (f) $('#pv').src = URL.createObjectURL(f); };
  $('#cv').onchange = e => { const f = e.target.files[0]; if (f) $('#cpv').style.backgroundImage = `url('${URL.createObjectURL(f)}')`; };
  $('#tf').onsubmit = e => {
    e.preventDefault();
    if (wc($('#svc').value) > 50) return toast(t('Jenis talent maksimal 50 kata'), true);
    if (wc($('#bio').value) > 500) return toast(t('Bio maksimal 500 kata'), true);
    busy(e.submitter, async () => {
      const r = await api('/admin/talents' + (isNew ? '' : '/' + p.id), { method: 'POST', form: new FormData(e.target) });
      if (isNew) { toast(t('Talent ditambahkan. Sekarang unggah galeri foto & video.')); go('#/admin/talent/' + r.id); setTimeout(() => { const g = $('#gal'); if (g) g.scrollIntoView({ behavior: 'smooth' }); }, 400); }
      else { toast(t('Data talent disimpan')); render(); }
    });
  };
  if (isNew) return;
  bindGallery();
  const inp = $('#gfile'), info = $('#ginfo');
  const validate = () => {
    const fs = [...inp.files]; if (!fs.length) { info.textContent = ''; return true; }
    const bad = fs.filter(f => f.size > (f.type.startsWith('video/') ? META.video_max : META.photo_max));
    info.innerHTML = `<span class="${bad.length ? 'over' : ''}">${t('{n} file dipilih', { n: fs.length })} · ${mb(fs.reduce((a, f) => a + f.size, 0))}${bad.length ? ' — ' + t('{n} file melebihi batas', { n: bad.length }) : ' ✔'}</span>`;
    return !bad.length;
  };
  inp.onchange = validate;
  $('#gf').onsubmit = async e => {
    e.preventDefault(); if (!validate()) return toast(t('Ukuran file melebihi batas'), true);
    const btn = $('#gbtn'), pr = $('#gprog'), fs = [...inp.files], cap = e.target.caption.value; btn.disabled = true; pr.hidden = false;
    try {
      for (let i = 0; i < fs.length; i++) {
        const fd = new FormData(); fd.append('file', fs[i]); fd.append('caption', cap);
        await api(`/admin/talents/${p.id}/media`, { method: 'POST', form: fd });
        $('i', pr).style.width = ((i + 1) / fs.length * 100) + '%'; $('span', pr).textContent = `${i + 1}/${fs.length}`;
      }
      toast(t('Berhasil diunggah ke galeri')); render();
    } catch (er) { toast(er.message, true); btn.disabled = false; pr.hidden = true; }
  };
  $$('[data-mdel]').forEach(b => b.onclick = async () => { if (!(await ask(t('Hapus file ini dari galeri?')))) return; try { await api('/admin/media/' + b.dataset.mdel, { method: 'DELETE' }); toast(t('File dihapus')); render(); } catch (er) { toast(er.message, true); } });
}
function adminAct(id, action) {
  const cfg = { call: ['Catat Panggilan Verifikasi', 'Hasil panggilan verifikasi (wajib)', true], approve: ['Setujui Pengajuan', 'Catatan untuk customer (opsional)', false], reject: ['Tolak Pengajuan', 'Alasan penolakan (wajib)', true] }[action];
  openModal(`<h3>${t(cfg[0])}</h3><form id="af" style="margin-top:14px"><div class="field"><label>${t(cfg[1])}</label><textarea name="note" ${cfg[2] ? 'required' : ''}></textarea></div>
    <div class="row"><button type="button" class="btn ghost" onclick="closeModal()">${t('Batal')}</button><button class="btn ${action === 'reject' ? 'danger' : ''}" style="flex:1">${t('Simpan')}</button></div></form>`);
  $('#af').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => { await api(`/admin/termin/${id}/${action}`, { method: 'POST', body: formObj(e.target) }); closeModal(); toast(t('Pengajuan diperbarui')); render(); }); };
}
async function adminSig(id) { const r = await api(`/admin/termin/${id}/signature`); openModal(`<h3>${t('Tanda tangan')}</h3><img src="${r.signature}" style="width:100%;background:#fff;border-radius:12px;margin-top:12px"><button class="btn ghost block" style="margin-top:14px" onclick="closeModal()">${t('Tutup')}</button>`); }

/* ================= account & static pages ================= */
function vAccount() {
  const links = !ME ? [] : ME.role === 'customer' ? [['#/orders', 'receipt-text', 'Pesanan Saya']] : ME.role === 'admin' ? [['#/admin', 'shield-check', 'Panel Admin'], ['#/admin/talent', 'users', 'Kelola Talent'], ['#/admin/rekening', 'landmark', 'Rekening Perusahaan']]
    : [['#/talent', 'layout-dashboard', 'Dashboard Talent'], ['#/talent/kalender', 'calendar-days', 'Kalender Ketersediaan'], ['#/profil/' + ME.id, 'external-link', 'Profil Publik Saya']];
  const role = !ME ? '' : ME.role === 'customer' ? t('Customer') : ME.role === 'admin' ? t('Admin ProTalent') : `${t('Talent')} · ${esc(catLabel(ME))}`;
  app(`<div class="narrow"><div class="page-head"><div class="eyebrow">${t('Akun')}</div><h2 style="margin-top:6px">${ME ? esc(ME.brand || ME.name) : t('Selamat datang')}</h2>${ME ? `<p>${esc(ME.email)} · ${role}</p>` : ''}</div>
    ${ME ? `<div class="card" style="padding:6px">${links.map(([h, i, l]) => `<a href="${h}" class="row" style="padding:13px 12px;color:var(--text);border-radius:12px">${ic(i)} <span style="flex:1">${t(l)}</span>${ic('chevron-right')}</a>`).join('')}</div>
      <div class="card pad-lg section"><div class="card-title">${ic('key-round')}<h3>${t('Ubah Kata Sandi')}</h3></div>
        <form id="pwf"><div class="field"><label>${t('Kata sandi lama')}</label><input name="old_password" type="password" required autocomplete="current-password"></div>
          <div class="field"><label>${t('Kata sandi baru')}</label><input name="new_password" type="password" minlength="6" required autocomplete="new-password"></div>
          <button class="btn outline block">${ic('save')} ${t('Simpan Kata Sandi')}</button></form></div>`
      : `<div class="card pad-lg"><p style="margin-bottom:14px">${t('Masuk untuk memesan talent dan melihat pesanan Anda.')}</p><a class="btn block" href="#/login">${t('Masuk')}</a><a class="btn ghost block" style="margin-top:8px" href="#/register/customer">${t('Daftar sebagai Customer')}</a></div>`}
    <div class="card pad-lg section"><div class="card-title">${ic('settings-2')}<h3>${t('Tampilan')}</h3></div>
      <div class="row between" style="margin-bottom:14px"><span>${t('Tema')}</span><div class="seg"><button class="${THEME === 'dark' ? 'on' : ''}" onclick="setTheme('dark');render()">${ic('moon')} ${t('Gelap')}</button><button class="${THEME === 'light' ? 'on' : ''}" onclick="setTheme('light');render()">${ic('sun')} ${t('Terang')}</button></div></div>
      <div class="row between"><span>${t('Bahasa')}</span><div class="seg"><button class="${LANG === 'id' ? 'on' : ''}" onclick="setLang('id')">Indonesia</button><button class="${LANG === 'en' ? 'on' : ''}" onclick="setLang('en')">English</button></div></div></div>
    <div class="card pad-lg section"><div class="card-title">${ic('smartphone')}<h3>${t('Data aplikasi')}</h3></div>
      <p style="font-size:13.5px;margin-bottom:14px">${t('Semua data (akun, pesanan, foto & video) tersimpan di perangkat ini. Reset untuk kembali ke data demo awal.')}</p>
      <button class="btn ghost block" onclick="resetDemo()">${ic('refresh-cw')} ${t('Reset data demo')}</button></div>
    ${ME ? `<button class="btn danger block section" onclick="logout()">${ic('log-out')} ${t('Keluar')}</button>` : ''}${footer()}</div>`);
  if ($('#pwf')) $('#pwf').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => { await api('/me/password', { method: 'POST', body: formObj(e.target) }); toast(t('Kata sandi diperbarui')); e.target.reset(); }); };
}
async function resetDemo() {
  if (!(await ask(t('Hapus semua data di perangkat ini dan kembali ke data demo awal?')))) return;
  await PT_SERVER.reset(); LS.removeItem('pt_token'); ME = null; toast(t('Data demo telah dipulihkan')); go('#/');
}
function vAbout() {
  app(`<div class="mid page-text"><div class="eyebrow">About Us</div><h1 style="margin:10px 0 20px">${t('Panggung profesional untuk setiap talenta')}</h1>
    <p>${t('ProTalent adalah entertainment marketplace yang dikelola {c}, mempertemukan penyelenggara acara dengan DJ, MC, band, solois dan grup akustik yang telah dikurasi oleh tim kami.', { c: esc(company()) })}</p>
    <p>${t('Kami membantu talenta mudah ditemukan, dipesan secara transparan, dan dibayar dengan aman, sementara customer mendapatkan jadwal yang pasti, rincian biaya yang jelas, dan opsi pembayaran termin untuk perusahaan.')}</p>
    <div class="grid-3 feat section">
      <div class="card">${ic('search-check')}<h3>${t('Mudah ditemukan')}</h3><p>${t('Portofolio, galeri video & foto, tarif, jadwal dan ulasan dalam satu profil.')}</p></div>
      <div class="card">${ic('shield-check')}<h3>${t('Pembayaran aman')}</h3><p>${t('Pembayaran diverifikasi tim ProTalent. Tersedia pembayaran termin dengan kontrak online.')}</p></div>
      <div class="card">${ic('calendar-check')}<h3>${t('Anti double booking')}</h3><p>${t('Kalender real-time mencegah jadwal bentrok.')}</p></div>
      <div class="card">${ic('landmark')}<h3>${t('Pembayaran resmi')}</h3><p>${t('Customer membayar melalui transfer ke rekening perusahaan yang diverifikasi admin.')}</p></div></div></div>${footer()}`);
}
function vCareer() {
  const jobs = [['Talent Curator', 'Yogyakarta · Full-time', 'Mengkurasi dan memverifikasi talent baru, menjaga kualitas talent di platform.'],
  ['Community & Partnership Manager', 'Yogyakarta · Full-time', 'Membangun relasi dengan sanggar, komunitas musik, venue, dan wedding organizer.'],
  ['Corporate Account Executive', 'Hybrid · Full-time', 'Menangani klien korporat, verifikasi pengajuan termin, dan kontrak kerja sama.'],
  ['Frontend Engineer (PWA)', 'Hybrid · Full-time', 'Mengembangkan pengalaman aplikasi web progresif yang cepat dan nyaman.']];
  app(`<div class="mid"><div class="eyebrow">Career</div><h1 style="margin:10px 0 12px">${t('Bangun ekosistem hiburan bersama kami')}</h1>
    <p style="margin-bottom:24px">${t('Kami mencari orang-orang yang mencintai seni dan teknologi.')}</p>
    <div class="list">${jobs.map(j => `<div class="order"><div class="top"><div><b style="font-size:15px">${j[0]}</b><div class="muted" style="font-size:12.5px">${ic('map-pin')} ${j[1]}</div></div><span class="badge b-done">${t('Dibuka')}</span></div>
      <p style="font-size:13.5px;margin-top:8px">${t(j[2])}</p><div class="act"><a class="btn sm outline" href="mailto:career@protalent.id?subject=${encodeURIComponent(j[0])}">${ic('send')} ${t('Kirim Lamaran')}</a></div></div>`).join('')}</div></div>${footer()}`);
}
function vUpscale() {
  app(`<div class="mid" style="text-align:center;padding-top:20px"><div class="logo-hero"><span class="mark">${LOGO_MARK}</span></div><div class="eyebrow" style="margin-top:20px">Powered by</div>
    <h1 style="margin:8px 0 16px;font-size:clamp(40px,9vw,64px)">Upscale</h1>
    <p>${t('ProTalent dikembangkan dan didukung oleh Upscale — membantu industri kreatif naik kelas lewat teknologi.')}</p>
    <div class="grid-3 feat section" style="text-align:left"><div class="card">${ic('cpu')}<h3>${t('Teknologi')}</h3><p>${t('Platform PWA yang ringan dan bisa di-install di ponsel.')}</p></div>
      <div class="card">${ic('trending-up')}<h3>${t('Pertumbuhan')}</h3><p>${t('Talent unggulan dan insight performa untuk tim ProTalent.')}</p></div>
      <div class="card">${ic('heart-handshake')}<h3>${t('Ekosistem')}</h3><p>${t('Menghubungkan talent dan penyelenggara acara.')}</p></div></div></div>${footer()}`);
}

/* ================= router ================= */
const routes = [
  [/^#?\/?$/, vLanding], [/^#\/login$/, vLogin], [/^#\/register\/customer$/, vRegCustomer],
  [/^#\/home$/, vHome], [/^#\/marketplace(?:\/(.+))?$/, vMarket], [/^#\/(?:profil|partner)\/(\d+)$/, vPartner], [/^#\/book\/(\d+)$/, vBook],
  [/^#\/pay\/(\d+)(?:\/(\d+))?$/, vPay], [/^#\/termin\/(\d+)$/, vTermin], [/^#\/contract\/(\d+)$/, vContract], [/^#\/orders$/, vOrders],
  [/^#\/talent(?:\/(\w+))?$/, vTalentDash], [/^#\/admin\/talent\/(new|\d+)$/, vTalentForm], [/^#\/admin(?:\/(\w+))?$/, vAdmin],
  [/^#\/account$/, vAccount], [/^#\/about$/, vAbout], [/^#\/career$/, vCareer], [/^#\/upscale$/, vUpscale],
];
async function render() {
  const h = location.hash || '#/';
  closeDrawer(); closeModal(); WA_TEXT = '';
  for (const [re, fn] of routes) {
    const m = h.match(re);
    if (m) {
      try { await fn(...m.slice(1).map(x => x && decodeURIComponent(x))); }
      catch (e) { app(`<div class="narrow">${empty(esc(e.message), 'alert-triangle')}<a class="btn block" style="margin-top:14px" href="${home()}">${t('Kembali')}</a></div>`); }
      icons(); updateWaFab(); window.scrollTo(0, 0); return;
    }
  }
  go('#/');
}
window.addEventListener('hashchange', render);
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });
async function installApp() { if (!deferredInstall) return; deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; drawer(); icons(); }

(async function boot() {
  document.documentElement.lang = LANG;
  try { META = await api('/meta'); } catch (e) { $('#app').innerHTML = `<div class="splash">${t('Data aplikasi gagal dimuat.')}</div>`; return; }
  if (LS.getItem('pt_token')) { try { ME = await api('/me'); } catch (e) { ME = null; } }
  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => { });
})();