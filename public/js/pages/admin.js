// Kichik boshqaruv sahifalari: fanlar, markazlar, audit log, profil.
import { auth, can, get, post, patch } from '../api.js';
import {
  html, raw, setHTML, on, pageShell, button, icon, empty, formModal, clean, toast, toastError, selectHTML,
  fullName, table, fmtDate, fmtDateTime, badge, avatar, roleBadges, person
} from '../ui.js';
import { listPage } from './journal.js';

/* ---------- Fanlar ---------- */
export async function subjectsPage(view) {
  const { body, actions } = pageShell(view, { title: 'Fanlar', sub: "O'qituvchiga fan «Foydalanuvchilar» sahifasida biriktiriladi" });
  const manage = can('subject.manage');
  let rows = [];

  const form = (subject) =>
    formModal({
      title: subject ? 'Fanni tahrirlash' : 'Yangi fan',
      values: subject || {},
      fields: [
        { name: 'name', label: 'Fan nomi', required: true, placeholder: 'Masalan: Fizika' },
        { name: 'description', label: 'Tavsif', type: 'textarea' }
      ],
      async onSubmit(v) {
        if (subject) await patch(`/subjects/${subject._id}`, v);
        else await post('/subjects', clean(v));
        toast(subject ? 'Fan yangilandi' : "Fan qo'shildi");
        load();
      }
    });
  if (manage) actions.append(button('Yangi fan', { icon: 'plus', variant: 'primary', onClick: () => form() }));

  async function load() {
    rows = (await get('/subjects')).data;
    const cols = [
      { label: 'Fan', cell: (s) => html`<b>${s.name}</b>` },
      { label: 'Tavsif', cls: 'muted', cell: (s) => s.description || '' },
      { label: 'Holat', cell: (s) => (s.isActive ? badge('Faol', 'green') : badge('Nofaol')) }
    ];
    if (manage)
      cols.push({
        label: '',
        cell: (s) => html`<div class="actions">
          <button class="btn sm ghost icon" data-edit="${s._id}" title="Tahrirlash" type="button">${icon('edit', 16)}</button>
          <button class="btn sm ghost" data-toggle="${s._id}" type="button">${s.isActive ? "O'chirib qo'yish" : 'Yoqish'}</button>
        </div>`
      });
    setHTML(body, html`<div class="card">${table(cols, rows, "Fanlar yo'q")}</div>`);
  }
  on(body, 'click', '[data-edit]', (e, b) => form(rows.find((s) => s._id === b.dataset.edit)));
  on(body, 'click', '[data-toggle]', async (e, b) => {
    const s = rows.find((x) => x._id === b.dataset.toggle);
    try {
      await patch(`/subjects/${s._id}`, { isActive: !s.isActive });
      load();
    } catch (err) {
      toastError(err);
    }
  });
  await load();
}

/* ---------- Markazlar ---------- */
export async function centersPage(view) {
  const manage = can('center.manage');
  const { body, actions } = pageShell(view, { title: manage ? 'Markazlar' : 'Markaz' });
  let rows = [];

  const form = (center) =>
    formModal({
      title: center ? 'Markazni tahrirlash' : 'Yangi markaz',
      values: center || {},
      fields: [
        { name: 'name', label: 'Markaz nomi', required: true, placeholder: 'CodeStart Chilonzor' },
        { name: 'address', label: 'Manzil', half: true },
        { name: 'phone', label: 'Telefon', type: 'tel', half: true }
      ],
      async onSubmit(v) {
        if (center) await patch(`/centers/${center._id}`, v);
        else await post('/centers', clean(v));
        toast(center ? 'Markaz yangilandi' : 'Markaz yaratildi');
        // Yuqori paneldagi markaz tanlovi ham yangilansin
        location.reload();
      }
    });
  if (manage) actions.append(button('Yangi markaz', { icon: 'plus', variant: 'primary', onClick: () => form() }));

  rows = (await get('/centers')).data;
  setHTML(
    body,
    rows.length
      ? html`<div class="grid auto">${rows.map(
          (c) => html`<div class="card card-pad" style="display:grid;gap:12px">
            <div class="row" style="justify-content:space-between">
              <div class="row"><span class="stat-icon">${icon('building', 20)}</span><h3 style="font-size:16.5px">${c.name}</h3></div>
              ${c.isActive ? badge('Faol', 'green') : badge('Nofaol', 'red')}
            </div>
            <dl class="kv"><dt>Manzil</dt><dd>${c.address || '—'}</dd><dt>Telefon</dt><dd>${c.phone || '—'}</dd><dt>Ochilgan</dt><dd>${fmtDate(c.createdAt)}</dd></dl>
            ${manage
              ? html`<div class="row"><button class="btn sm" data-edit="${c._id}" type="button">${icon('edit', 15)} Tahrirlash</button>
                  <button class="btn sm ghost" data-toggle="${c._id}" type="button">${c.isActive ? "O'chirib qo'yish" : 'Yoqish'}</button></div>`
              : ''}
          </div>`
        )}</div>`
      : html`<div class="card">${empty("Markazlar yo'q", 'building')}</div>`
  );
  on(body, 'click', '[data-edit]', (e, b) => form(rows.find((c) => c._id === b.dataset.edit)));
  on(body, 'click', '[data-toggle]', async (e, b) => {
    const c = rows.find((x) => x._id === b.dataset.toggle);
    try {
      await patch(`/centers/${c._id}`, { isActive: !c.isActive });
      centersPage(view);
    } catch (err) {
      toastError(err);
    }
  });
}

/* ---------- Audit log ---------- */
const ACTIONS = {
  'grade.edit': "Baho o'zgartirildi",
  'grade.delete': "Baho o'chirildi",
  'attendance.edit': "Davomat o'zgartirildi",
  'lesson.edit': "Dars o'zgartirildi",
  'payment.create': "To'lov qabul qilindi",
  'user.create': 'Foydalanuvchi yaratildi',
  'user.edit': 'Foydalanuvchi tahrirlandi',
  'user.block': 'Foydalanuvchi bloklandi',
  'user.reset_password': 'Parol tiklandi',
  'group.add_students': "Guruhga o'quvchi qo'shildi",
  'group.remove_student': "Guruhdan o'quvchi chiqarildi"
};
const SKIP = new Set(['_id', '__v', 'createdAt', 'updatedAt', 'markedAt', 'markedBy', 'lastLogin', 'fullName', 'passwordHash']);
const short = (v) => {
  const s = typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v ?? '—');
  return s.length > 38 ? s.slice(0, 38) + '…' : s;
};
/** Oldingi va yangi qiymat orasidagi farqni qisqa ko'rsatadi */
function diff(before, after) {
  const b = before || {};
  const a = after || {};
  const keys = [...new Set([...Object.keys(b), ...Object.keys(a)])].filter((k) => !SKIP.has(k) && JSON.stringify(b[k]) !== JSON.stringify(a[k]));
  if (!keys.length) return raw('<span class="muted">—</span>');
  const both = before && after;
  return html`<div class="diff">${keys.slice(0, 4).map(
    (k) => html`<div>${k}: ${both ? html`<del>${short(b[k])}</del> → <ins>${short(a[k])}</ins>` : short(a[k] ?? b[k])}</div>`
  )}${keys.length > 4 ? html`<div class="muted">+${keys.length - 4} ta maydon</div>` : ''}</div>`;
}

export async function auditPage(view) {
  const { body } = pageShell(view, { title: 'Audit log', sub: "Kim, qachon, nimani o'zgartirgan" });
  listPage(body, {
    state: { action: '', from: '', to: '', page: 1 },
    filters: html`${selectHTML('action', Object.entries(ACTIONS).map(([value, label]) => ({ value, label })), '', 'Barcha amallar')}
      <input class="input" type="date" name="from" aria-label="Dan" /><input class="input" type="date" name="to" aria-label="Gacha" />`,
    fetch: (s) => get('/audit-logs', { ...s, limit: 20 }),
    render: ({ data }) =>
      table(
        [
          { label: 'Vaqt', cls: 'muted nowrap', cell: (l) => fmtDateTime(l.createdAt) },
          { label: 'Kim', cell: (l) => (l.user ? person(l.user) : '—') },
          { label: 'Amal', cell: (l) => html`<b>${ACTIONS[l.action] || l.action}</b><div class="muted small">${l.entity}</div>` },
          { label: "O'zgarish", cell: (l) => diff(l.before, l.after) }
        ],
        data,
        "Audit yozuvlari yo'q"
      )
  });
}

/* ---------- Profil ---------- */
export async function profilePage(view) {
  const { body } = pageShell(view, { title: 'Profil' });
  const u = (await get('/auth/me')).data;
  setHTML(
    body,
    html`<div class="grid c2" style="max-width:920px">
      <div class="card card-pad" style="display:grid;gap:18px;align-content:start">
        <div class="row" style="gap:16px">${avatar(u, 'lg')}
          <div><h3 style="font-size:19px">${fullName(u)}</h3><div class="row wrap" style="gap:4px;margin-top:6px">${roleBadges(u.roles)}</div></div></div>
        <dl class="kv">
          <dt>Markaz</dt><dd>${u.center?.name || '—'}</dd>
          <dt>Email</dt><dd>${u.email || '—'}</dd>
          <dt>Telefon</dt><dd>${u.phone || '—'}</dd>
          ${u.subjects?.length ? html`<dt>Fanlar</dt><dd>${u.subjects.map((s) => s.name).join(', ')}</dd>` : ''}
          ${u.children?.length ? html`<dt>Farzandlar</dt><dd>${u.children.map(fullName).join(', ')}</dd>` : ''}
          <dt>Ro'yxatdan o'tgan</dt><dd>${fmtDate(u.createdAt)}</dd>
        </dl>
        <button class="btn danger" data-logout type="button" style="justify-self:start">${icon('logout', 17)} Tizimdan chiqish</button>
      </div>
      <form class="card card-pad" style="display:grid;gap:14px;align-content:start" novalidate>
        <h3>Parolni o'zgartirish</h3>
        <div class="form-error hidden"></div>
        <div class="field"><label>Joriy parol</label><input class="input" type="password" name="currentPassword" autocomplete="current-password" required /></div>
        <div class="field"><label>Yangi parol</label><input class="input" type="password" name="newPassword" autocomplete="new-password" required /><div class="hint">Kamida 6 belgi</div></div>
        <div class="field"><label>Yangi parolni takrorlang</label><input class="input" type="password" name="repeat" autocomplete="new-password" required /></div>
        <button class="btn primary" type="submit" style="justify-self:start">Saqlash</button>
      </form>
    </div>`
  );
  const form = body.querySelector('form');
  const err = form.querySelector('.form-error');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.classList.add('hidden');
    try {
      if (form.newPassword.value !== form.repeat.value) throw new Error('Yangi parollar bir xil emas');
      await patch('/auth/password', { currentPassword: form.currentPassword.value, newPassword: form.newPassword.value });
      form.reset();
      toast("Parol o'zgartirildi");
    } catch (ex) {
      err.textContent = ex.details?.[0]?.message || ex.message;
      err.classList.remove('hidden');
    }
  });
}
