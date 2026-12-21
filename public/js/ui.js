// UI yordamchilari: xavfsiz HTML shablon, formatlash, modal, forma, jadval, toast.

/* ---------- Xavfsiz HTML ---------- */
export const esc = (v) =>
  String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Qiymatni escape qilmasdan qo'yish (faqat o'zimiz yasagan HTML uchun) */
export const raw = (s) => ({ __raw: String(s) });

function render(v) {
  if (v == null || v === false || v === true) return '';
  if (Array.isArray(v)) return v.map(render).join('');
  if (v.__raw !== undefined) return v.__raw;
  return esc(v);
}

/** html`<b>${userInput}</b>` — har bir qiymat avtomatik escape qilinadi (XSS dan himoya) */
export function html(strings, ...vals) {
  let out = '';
  strings.forEach((s, i) => {
    out += s;
    if (i < vals.length) out += render(vals[i]);
  });
  return raw(out);
}

export function setHTML(el, tpl) {
  el.innerHTML = render(tpl);
  return el;
}

export function el(tpl) {
  const t = document.createElement('template');
  t.innerHTML = render(tpl).trim();
  return t.content.firstElementChild;
}

/** Hodisalarni delegatsiya bilan ushlash: on(root, 'click', '[data-act]', (e, target) => ...) */
export function on(root, type, selector, handler) {
  root.addEventListener(type, (e) => {
    const t = e.target.closest(selector);
    if (t && root.contains(t)) handler(e, t);
  });
}

/* ---------- Ikonkalar (Lucide uslubida) ---------- */
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="17" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.7a3.5 3.5 0 0 1 0 6.6M18 14.3c2.1.7 3.5 2.6 3.5 5.7"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.200 9.500l6.100-.9z"/>',
  book: '<path d="M4 4.5A2.500 2.500 0 0 1 6.500 2H20v17H6.500A2.500 2.500 0 0 0 4 21.500zM4 21.500A2.500 2.500 0 0 0 6.500 24"/><path d="M8 7h8M8 11h6"/>',
  megaphone: '<path d="M3 10v4a1 1 0 0 0 1 1h2l4 4V5L6 9H4a1 1 0 0 0-1 1zM14 8.500a4 4 0 0 1 0 7M17 5.500a8 8 0 0 1 0 13"/>',
  wallet: '<path d="M3 7.500A2.500 2.500 0 0 1 5.500 5H18v4M3 7.500V18a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1H5.500A2.500 2.500 0 0 1 3 7.500z"/><circle cx="16.500" cy="14.500" r="1.200"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  heart: '<path d="M12 20.500s-8-4.700-8-10.700A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8 2.800c0 6-8 10.700-8 10.700z"/>',
  building: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 21v-4h6v4M8.500 7.500h2M13.500 7.500h2M8.500 11.500h2M13.500 11.500h2"/>',
  shield: '<path d="M12 3 4.500 6v5.500c0 4.600 3.200 8 7.500 9.500 4.300-1.500 7.500-4.900 7.500-9.500V6z"/><path d="m9 12 2.200 2.200L15 10"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.500" cy="7.500" r="1.300"/>',
  bell: '<path d="M6 9a6 6 0 1 1 12 0c0 5 2 6.500 2 6.500H4S6 14 6 9zM10 19.500a2.200 2.200 0 0 0 4 0"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  edit: '<path d="M4 20h4L19.500 8.500a2.100 2.100 0 0 0-3-3L5 17z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13"/>',
  lock: '<rect x="5" y="10.500" width="14" height="10" rx="2"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8.500-8.500M16 7l2.500 2.500"/>',
  download: '<path d="M12 4v11M7.500 11 12 15.500 16.500 11M5 20h14"/>',
  moon: '<path d="M20 14.500A8 8 0 0 1 9.500 4a8 8 0 1 0 10.500 10.500z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  logout: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h10"/>',
  arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  chevronRight: '<path d="m9 6 6 6-6 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.500l3.500 2"/>',
  inbox: '<path d="M3 13.500 6 5h12l3 8.500V19a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM3 13.500h5l1.500 2.500h5l1.500-2.500h5"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.500v5.500M12 16.500v.100"/>',
  code: '<path d="m9 7-5 5 5 5M15 7l5 5-5 5"/>',
  history: '<path d="M3.500 12a8.500 8.500 0 1 0 2.600-6.100L3.500 8.500M3.500 4v4.500H8M12 7.500v5l3 2"/>',
  wand: '<path d="m4 20 11-11M14 4l.800 2.200L17 7l-2.200.800L14 10l-.800-2.200L11 7l2.200-.800zM19 12l.500 1.500L21 14l-1.500.500L19 16l-.500-1.500L17 14l1.500-.500z"/>'
};

export function icon(name, size = 18) {
  return raw(
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`
  );
}

/* ---------- Formatlash ---------- */
const MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
const MONTHS_FULL = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
const WEEKDAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
export const DAY_LABELS = { mon: 'Du', tue: 'Se', wed: 'Cho', thu: 'Pa', fri: 'Ju', sat: 'Sha', sun: 'Ya' };
export const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

const pad = (n) => String(n).padStart(2, '0');

/** Dars sanalari UTC yarim tunda saqlanadi, shuning uchun ular UTC bo'yicha o'qiladi */
export function fmtDay(d, { weekday = false, year = true } = {}) {
  if (!d) return '—';
  const x = new Date(d);
  const s = `${x.getUTCDate()}-${MONTHS[x.getUTCMonth()]}${year ? ' ' + x.getUTCFullYear() : ''}`;
  return weekday ? `${WEEKDAYS[x.getUTCDay()]}, ${s}` : s;
}
/** Hodisa vaqti (yaratilgan, to'langan): mahalliy vaqt bo'yicha */
export function fmtDate(d) {
  if (!d) return '—';
  const x = new Date(d);
  return `${x.getDate()}-${MONTHS[x.getMonth()]} ${x.getFullYear()}`;
}
export function fmtDateTime(d) {
  if (!d) return '—';
  const x = new Date(d);
  return `${fmtDate(x)}, ${pad(x.getHours())}:${pad(x.getMinutes())}`;
}
export function fmtMonth(m) {
  if (!m) return '—';
  const [y, mm] = m.split('-');
  return `${MONTHS_FULL[Number(mm) - 1]} ${y}`;
}
export function timeAgo(d) {
  const s = Math.max(0, (Date.now() - new Date(d)) / 1000);
  if (s < 60) return 'hozirgina';
  if (s < 3600) return `${Math.floor(s / 60)} daqiqa oldin`;
  if (s < 86400) return `${Math.floor(s / 3600)} soat oldin`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} kun oldin`;
  return fmtDate(d);
}
/** Mahalliy sana "YYYY-MM-DD" (input[type=date] va API filtrlari uchun) */
export function isoDay(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export const utcDay = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
export function addDays(n, from = new Date()) {
  const d = new Date(from);
  d.setDate(d.getDate() + n);
  return d;
}
export const thisMonth = () => isoDay().slice(0, 7);
export const longToday = () => {
  const d = new Date();
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()}-${MONTHS_FULL[d.getMonth()].toLowerCase()} ${d.getFullYear()}`;
};

export const money = (n) => `${Math.round(Number(n) || 0).toLocaleString('ru-RU').replace(/,/g, ' ')} so'm`;
export const pct = (n) => (n == null ? '—' : `${n}%`);
export const fullName = (u) => (u && u.firstName ? `${u.firstName} ${u.lastName || ''}`.trim() : typeof u === 'string' ? u : '—');
export const days = (list = []) => DAY_KEYS.filter((d) => list.includes(d)).map((d) => DAY_LABELS[d]).join(', ') || '—';

/* ---------- Kichik komponentlar ---------- */
const AVATAR_COLORS = ['#4f46e5', '#0f9d6b', '#c2410c', '#2477d6', '#be185d', '#7c3aed', '#0e7490', '#a16207'];
export function avatar(u, cls = '') {
  const name = fullName(u);
  const initials = name.split(' ').map((p) => p[0] || '').slice(0, 2).join('').toUpperCase();
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 997;
  return html`<span class="avatar ${cls}" style="background:${AVATAR_COLORS[h % AVATAR_COLORS.length]}">${initials}</span>`;
}
export const person = (u, sub) =>
  html`<div class="row">${avatar(u, 'sm')}<div><div style="font-weight:600">${fullName(u)}</div>${sub ? html`<div class="muted small">${sub}</div>` : ''}</div></div>`;

export const badge = (text, color = '') => html`<span class="badge ${color}">${text}</span>`;

export const ATT = {
  present: ['Keldi', 'green'],
  late: ['Kechikdi', 'amber'],
  absent: ['Kelmadi', 'red'],
  excused: ['Sababli', 'blue']
};
export const attBadge = (s) => (s ? badge(ATT[s]?.[0] || s, ATT[s]?.[1]) : badge('Belgilanmagan'));

export const LESSON_STATUS = { planned: ['Rejada', 'blue'], done: ["O'tildi", 'green'], cancelled: ['Bekor qilingan', 'red'] };
export const lessonBadge = (s) => badge(LESSON_STATUS[s]?.[0] || s, LESSON_STATUS[s]?.[1]);

export const GROUP_STATUS = { active: ['Faol', 'green'], finished: ['Tugagan', 'blue'], archived: ['Arxiv', ''] };
export const GRADE_TYPE = { lesson: 'Dars', homework: 'Uyga vazifa', exam: 'Imtihon' };

export const ROLE_LABELS = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  MANAGER: 'Menejer',
  RAHBAR: 'Rahbar',
  TEACHER: "O'qituvchi",
  LEADER: 'Sardor',
  STUDENT: "O'quvchi",
  PARENT: 'Ota-ona'
};
export const roleBadges = (roles = []) => roles.map((r) => badge(ROLE_LABELS[r] || r, r === 'LEADER' ? 'amber' : 'primary'));

const scoreColor = (p) => (p >= 80 ? 'green' : p >= 60 ? 'amber' : 'red');
export const scoreBadge = (g) => badge(`${g.score} / ${g.maxScore}`, scoreColor((g.score / g.maxScore) * 100));
export const pctBadge = (p) => (p == null ? badge('—') : badge(`${p}%`, scoreColor(p)));

export function bar(percent, color) {
  const p = Math.max(0, Math.min(100, percent || 0));
  return html`<div class="bar"><i class="${color || scoreColor(p)}" style="width:${p}%"></i></div>`;
}
export const barRow = (label, percent, value) =>
  html`<div class="bar-row"><span class="grow" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${label}</span>${bar(percent)}<b>${value ?? pct(percent)}</b></div>`;

export function ring(percent, label) {
  const p = Math.max(0, Math.min(100, percent || 0));
  const r = 50;
  const c = 2 * Math.PI * r;
  const color = `var(--${scoreColor(p)})`;
  return html`<div class="ring">
    <svg width="116" height="116" viewBox="0 0 116 116">
      <circle cx="58" cy="58" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="10" />
      <circle cx="58" cy="58" r="${r}" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round"
        stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p / 100)}" />
    </svg>
    <div class="val">${label ?? (percent == null ? '—' : `${percent}%`)}</div>
  </div>`;
}

export const stat = (ic, value, label, color = '') =>
  html`<div class="card stat"><div class="stat-icon ${color}">${icon(ic, 21)}</div><div><b>${value}</b><span>${label}</span></div></div>`;

export const empty = (text = "Hozircha ma'lumot yo'q", ic = 'inbox') =>
  html`<div class="empty">${icon(ic, 38)}<div>${text}</div></div>`;
export const skeleton = () =>
  html`<div class="card card-pad"><div class="skeleton w40"></div><div class="skeleton w80"></div><div class="skeleton w60"></div></div>`;
export const errorBox = (err) =>
  html`<div class="card"><div class="empty">${icon('alert', 38)}<div>${err?.message || 'Xatolik yuz berdi'}</div></div></div>`;

/* ---------- Sahifa qobig'i ---------- */
export function pageShell(view, { title, sub, back } = {}) {
  setHTML(
    view,
    html`<header class="page-head">
        <div>
          ${back ? html`<a href="${back}" class="row small muted" style="margin-bottom:6px">${icon('arrowLeft', 15)} Orqaga</a>` : ''}
          <h1>${title}</h1>
          ${sub ? html`<p>${sub}</p>` : ''}
        </div>
        <div class="page-actions"></div>
      </header>
      <div class="page-body">${skeleton()}</div>`
  );
  return {
    body: view.querySelector('.page-body'),
    actions: view.querySelector('.page-actions'),
    setTitle(t, s) {
      view.querySelector('h1').textContent = t;
      if (s !== undefined) {
        let p = view.querySelector('.page-head p');
        if (!p) view.querySelector('.page-head > div').append((p = document.createElement('p')));
        p.textContent = s;
      }
    }
  };
}

export function button(label, { icon: ic, variant = '', onClick, title } = {}) {
  const b = el(html`<button class="btn ${variant}" type="button" title="${title || ''}">${ic ? icon(ic, 17) : ''}${label ? html`<span>${label}</span>` : ''}</button>`);
  if (onClick) b.addEventListener('click', onClick);
  return b;
}

/* ---------- Jadval va sahifalash ---------- */
/** cols: [{ label, cell: (row) => qiymat | html, cls }] */
export function table(cols, rows, emptyText) {
  if (!rows.length) return empty(emptyText);
  return html`<div class="table-wrap"><table class="table">
    <thead><tr>${cols.map((c) => html`<th class="${c.cls || ''}">${c.label}</th>`)}</tr></thead>
    <tbody>${rows.map((r, i) => html`<tr>${cols.map((c) => html`<td class="${c.cls || ''}">${c.cell(r, i)}</td>`)}</tr>`)}</tbody>
  </table></div>`;
}

export function pager(meta) {
  if (!meta || meta.total <= meta.limit) return '';
  const pages = Math.ceil(meta.total / meta.limit);
  return html`<div class="pager">
    <span>Jami: ${meta.total} ta · ${meta.page} / ${pages}-sahifa</span>
    <div class="row">
      <button class="btn sm" data-page="${meta.page - 1}" ${meta.page <= 1 ? raw('disabled') : ''}>Oldingi</button>
      <button class="btn sm" data-page="${meta.page + 1}" ${meta.page >= pages ? raw('disabled') : ''}>Keyingi</button>
    </div>
  </div>`;
}

export const options = (list, label = (x) => x.name, value = (x) => x._id) => list.map((x) => ({ value: value(x), label: label(x) }));
export const selectHTML = (name, opts, selected, placeholder) =>
  html`<select class="input" name="${name}">
    ${placeholder ? html`<option value="">${placeholder}</option>` : ''}
    ${opts.map((o) => html`<option value="${o.value}" ${String(o.value) === String(selected ?? '') ? raw('selected') : ''}>${o.label}</option>`)}
  </select>`;

/* ---------- Toast ---------- */
export function toast(message, type = 'success') {
  const t = el(html`<div class="toast ${type}">${icon(type === 'error' ? 'alert' : 'checkCircle')}<span>${message}</span></div>`);
  document.getElementById('toasts').append(t);
  setTimeout(() => t.remove(), type === 'error' ? 5000 : 3000);
}
export const toastError = (err) => toast(err?.message || 'Xatolik yuz berdi', 'error');

/* ---------- Modal ---------- */
export function modal({ title, body, footer, wide } = {}) {
  const back = el(html`<div class="modal-back">
    <div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">
      <div class="modal-head"><h3>${title}</h3><button class="btn ghost icon sm" data-close type="button" aria-label="Yopish">${icon('x')}</button></div>
      <div class="modal-body">${body}</div>
      ${footer ? html`<div class="modal-foot">${footer}</div>` : ''}
    </div>
  </div>`);
  const onKey = (e) => e.key === 'Escape' && close();
  function close() {
    back.remove();
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('hashchange', close);
  }
  back.addEventListener('mousedown', (e) => e.target === back && close());
  on(back, 'click', '[data-close]', close);
  document.addEventListener('keydown', onKey);
  window.addEventListener('hashchange', close); // "Orqaga" bosilsa oyna ochiq qolmasin
  document.body.append(back);
  return { el: back, close };
}

export function confirmDialog(text, { ok = 'Ha, davom etish', danger = true } = {}) {
  return new Promise((resolve) => {
    const m = modal({
      title: 'Tasdiqlang',
      body: html`<p>${text}</p>`,
      footer: html`<button class="btn" data-close type="button">Bekor qilish</button>
        <button class="btn ${danger ? 'danger' : 'primary'}" data-ok type="button">${ok}</button>`
    });
    let done = false;
    on(m.el, 'click', '[data-ok]', () => {
      done = true;
      m.close();
      resolve(true);
    });
    new MutationObserver(() => !document.body.contains(m.el) && !done && resolve(false)).observe(document.body, { childList: true });
  });
}

/* ---------- Forma modali ---------- */
function fieldHTML(f, v) {
  const val = v ?? f.value ?? '';
  const req = f.required ? raw('required') : '';
  let control;
  if (f.type === 'select') {
    control = html`<select class="input" name="${f.name}" ${req}>
      ${f.placeholder !== false ? html`<option value="">${f.placeholder || 'Tanlang'}</option>` : ''}
      ${(f.options || []).map((o) => html`<option value="${o.value}" ${String(o.value) === String(val) ? raw('selected') : ''}>${o.label}</option>`)}
    </select>`;
  } else if (f.type === 'checks') {
    const set = new Set((Array.isArray(val) ? val : []).map(String));
    control = (f.options || []).length
      ? html`<div class="checks ${f.inline ? 'inline' : ''}" data-checks="${f.name}">
          ${f.options.map(
            (o) => html`<label class="check"><input type="checkbox" value="${o.value}" ${set.has(String(o.value)) ? raw('checked') : ''} /><span>${o.label}</span></label>`
          )}
        </div>`
      : html`<div class="hint" data-checks="${f.name}">Tanlash uchun ma'lumot yo'q</div>`;
  } else if (f.type === 'textarea') {
    control = html`<textarea class="input" name="${f.name}" placeholder="${f.placeholder || ''}" ${req}>${val}</textarea>`;
  } else {
    control = html`<input class="input" type="${f.type || 'text'}" name="${f.name}" value="${val}" placeholder="${f.placeholder || ''}"
      ${f.min != null ? raw(`min="${esc(f.min)}"`) : ''} ${f.max != null ? raw(`max="${esc(f.max)}"`) : ''}
      ${f.step != null ? raw(`step="${esc(f.step)}"`) : ''} ${f.type === 'password' ? raw('autocomplete="new-password"') : ''} ${req} />`;
  }
  return html`<div class="field ${f.half ? '' : 'full'}" data-field="${f.name}">
    <label>${f.label}${f.required ? ' *' : ''}</label>${control}${f.hint ? html`<div class="hint">${f.hint}</div>` : ''}
  </div>`;
}

/**
 * fields: [{ name, label, type, options, required, half, hint, showIf(values) }]
 * type: text | email | tel | password | number | date | time | month | textarea | select | checks
 * onSubmit(values) xato tashlasa forma ichida ko'rsatiladi; muvaffaqiyatda modal yopiladi.
 */
export function formModal({ title, fields, values = {}, submit = 'Saqlash', onSubmit, wide, intro }) {
  const m = modal({
    title,
    wide,
    body: html`<form class="form-grid" novalidate>
      ${intro ? html`<div class="full muted">${intro}</div>` : ''}
      <div class="form-error full hidden"></div>
      ${fields.map((f) => fieldHTML(f, values[f.name]))}
      <button type="submit" class="hidden"></button>
    </form>`,
    footer: html`<button class="btn" data-close type="button">Bekor qilish</button><button class="btn primary" data-submit type="button">${submit}</button>`
  });
  const form = m.el.querySelector('form');
  const errBox = form.querySelector('.form-error');
  const submitBtn = m.el.querySelector('[data-submit]');

  const visible = (f) => !form.querySelector(`[data-field="${f.name}"]`).classList.contains('hidden');
  function collect(all = false) {
    const out = {};
    for (const f of fields) {
      if (!all && !visible(f)) continue;
      if (f.type === 'checks') {
        out[f.name] = [...form.querySelectorAll(`[data-checks="${f.name}"] input:checked`)].map((i) => i.value);
      } else {
        const v = form.elements[f.name].value;
        out[f.name] = f.type === 'number' ? (v === '' ? undefined : Number(v)) : typeof v === 'string' ? v.trim() : v;
      }
    }
    return out;
  }
  function refresh() {
    const vals = collect(true);
    for (const f of fields) if (f.showIf) form.querySelector(`[data-field="${f.name}"]`).classList.toggle('hidden', !f.showIf(vals));
  }
  form.addEventListener('change', refresh);
  refresh();

  async function send() {
    const data = collect();
    const missing = fields.find((f) => f.required && visible(f) && (data[f.name] === '' || data[f.name] == null || (Array.isArray(data[f.name]) && !data[f.name].length)));
    errBox.classList.add('hidden');
    if (missing) {
      errBox.textContent = `"${missing.label}" maydonini to'ldiring`;
      errBox.classList.remove('hidden');
      return;
    }
    submitBtn.disabled = true;
    try {
      await onSubmit(data);
      m.close();
    } catch (err) {
      errBox.textContent = err.details?.length ? err.details.map((d) => d.message).join('. ') : err.message;
      errBox.classList.remove('hidden');
      submitBtn.disabled = false;
    }
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    send();
  });
  submitBtn.addEventListener('click', send);
  setTimeout(() => form.querySelector('input:not([type=checkbox]), select, textarea')?.focus(), 50);
  return m;
}

/** Bo'sh satr va undefined maydonlarni olib tashlaydi (ixtiyoriy maydonlar uchun) */
export function clean(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) if (v !== '' && v !== undefined && v !== null) out[k] = v;
  return out;
}

/** Tahrirlashda: bo'shatilgan maydon null bo'lib yuboriladi, shunda server uni tozalaydi */
export const emptyToNull = (obj) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, v === '' || v === undefined ? null : v]));

/** Tablar: tabs(container, [{ id, label }], (id, pane) => ...) */
export function tabs(container, items, onSelect, initial) {
  setHTML(container, html`<div class="tabs">${items.map((t) => html`<button type="button" data-tab="${t.id}">${t.label}</button>`)}</div><div class="tab-pane"></div>`);
  let pane = container.querySelector('.tab-pane');
  let current;
  function select(id = current) {
    current = id;
    container.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === id));
    // Har safar yangi panel: oldingi tabning hodisa tinglovchilari qolib ketmaydi
    const fresh = document.createElement('div');
    fresh.className = 'tab-pane';
    pane.replaceWith(fresh);
    pane = fresh;
    setHTML(fresh, skeleton());
    Promise.resolve(onSelect(id, fresh)).catch((err) => setHTML(fresh, errorBox(err)));
  }
  on(container.querySelector('.tabs'), 'click', '[data-tab]', (e, b) => select(b.dataset.tab));
  select(initial || items[0].id);
  return { select };
}
