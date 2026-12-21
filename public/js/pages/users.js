// Foydalanuvchilar: yaratish (rol shu yerda beriladi), tahrir, bloklash, parolni tiklash.
import { auth, can, get, post, patch, loadSubjects, loadUsers } from '../api.js';
import {
  html, on, pageShell, button, icon, formModal, clean, emptyToNull, toast, toastError, options, selectHTML, confirmDialog,
  fullName, table, fmtDateTime, person, badge, roleBadges, ROLE_LABELS
} from '../ui.js';
import { listPage } from './journal.js';

const ids = (list = []) => list.map((x) => x._id || x);

async function userForm({ user, onDone }) {
  const [subjects, parents, students] = await Promise.all([loadSubjects(), loadUsers('PARENT'), loadUsers('STUDENT')]);
  // LEADER guruhga sardor tayinlanganda avtomatik beriladi; ADMIN ni faqat Super Admin beradi
  const roles = ['STUDENT', 'PARENT', 'TEACHER', 'MANAGER', 'RAHBAR', ...(auth.isSuper ? ['ADMIN'] : [])];
  const has = (role) => (v) => (user ? user.roles : v.roles || []).includes(role);
  const label = (u) => `${fullName(u)}${u.phone ? ` · ${u.phone}` : ''}`;

  formModal({
    title: user ? `Tahrirlash — ${fullName(user)}` : 'Yangi foydalanuvchi',
    wide: true,
    values: user
      ? { ...user, subjects: ids(user.subjects), parents: ids(user.parents), children: ids(user.children) }
      : { roles: ['STUDENT'] },
    fields: [
      { name: 'firstName', label: 'Ism', required: true, half: true },
      { name: 'lastName', label: 'Familiya', required: true, half: true },
      { name: 'phone', label: 'Telefon', type: 'tel', placeholder: '+998901234567', half: true },
      { name: 'email', label: 'Email', type: 'email', half: true, hint: 'Email yoki telefondan biri kerak (login sifatida)' },
      ...(user
        ? []
        : [
            { name: 'password', label: 'Parol', type: 'password', required: true, hint: 'Kamida 6 belgi' },
            { name: 'roles', label: 'Rol', type: 'checks', inline: true, required: true, options: roles.map((r) => ({ value: r, label: ROLE_LABELS[r] })), hint: "Rol keyin o'zgartirilmaydi" }
          ]),
      { name: 'subjects', label: "O'qituvchi fanlari", type: 'checks', inline: true, options: options(subjects.filter((s) => s.isActive || ids(user?.subjects).includes(s._id))), showIf: has('TEACHER') },
      { name: 'parents', label: 'Ota-onasi', type: 'checks', options: options(parents, label), showIf: has('STUDENT') },
      { name: 'children', label: 'Farzandlari', type: 'checks', options: options(students, label), showIf: has('PARENT') }
    ],
    async onSubmit(v) {
      const data = user ? emptyToNull(v) : clean(v);
      if (!data.email && !data.phone) throw new Error('Email yoki telefon kiriting');
      if (user) await patch(`/users/${user._id}`, data);
      else await post('/users', data);
      toast(user ? "Ma'lumot yangilandi" : 'Foydalanuvchi yaratildi');
      onDone?.();
    }
  });
}

export default async function usersPage(view) {
  const { body, actions } = pageShell(view, { title: 'Foydalanuvchilar' });
  const manage = can('user.manage');
  let rows = [];

  const page = listPage(body, {
    state: { role: '', search: '', active: '', page: 1 },
    filters: html`<input class="input" name="search" type="search" placeholder="Ism, telefon yoki email…" style="min-width:230px" />
      ${selectHTML('role', Object.entries(ROLE_LABELS).filter(([r]) => r !== 'SUPER_ADMIN').map(([value, label]) => ({ value, label })), '', 'Barcha rollar')}
      ${selectHTML('active', [{ value: 'true', label: 'Faol' }, { value: 'false', label: 'Bloklangan' }], '', 'Barcha holatlar')}`,
    fetch: (s) => get('/users', { ...s, limit: 20 }),
    render: ({ data }) => {
      rows = data;
      const cols = [
        { label: 'Foydalanuvchi', cell: (u) => person(u, u.email || '') },
        { label: 'Telefon', cls: 'nowrap', cell: (u) => u.phone || '—' },
        { label: 'Rol', cell: (u) => html`<div class="row wrap" style="gap:4px">${roleBadges(u.roles)}</div>` },
        { label: 'Fanlar', cell: (u) => (u.subjects || []).map((s) => s.name).join(', ') },
        { label: 'Holat', cell: (u) => (u.isActive ? badge('Faol', 'green') : badge('Bloklangan', 'red')) },
        { label: 'Oxirgi kirish', cls: 'muted nowrap', cell: (u) => (u.lastLogin ? fmtDateTime(u.lastLogin) : '—') }
      ];
      if (manage)
        cols.push({
          label: '',
          cell: (u) => html`<div class="actions">
            <button class="btn sm ghost icon" data-edit="${u._id}" title="Tahrirlash" type="button">${icon('edit', 16)}</button>
            <button class="btn sm ghost icon" data-reset="${u._id}" title="Parolni tiklash" type="button">${icon('key', 16)}</button>
            ${u._id !== auth.user._id
              ? html`<button class="btn sm ghost icon ${u.isActive ? 'danger' : ''}" data-block="${u._id}" title="${u.isActive ? 'Bloklash' : 'Blokdan chiqarish'}" type="button">${icon(u.isActive ? 'lock' : 'check', 16)}</button>`
              : ''}
          </div>`
        });
      return table(cols, data, 'Foydalanuvchi topilmadi');
    }
  });

  if (can('user.create')) actions.append(button('Yangi foydalanuvchi', { icon: 'plus', variant: 'primary', onClick: () => userForm({ onDone: page.load }) }));

  const find = (id) => rows.find((u) => u._id === id);
  on(body, 'click', '[data-edit]', (e, b) => userForm({ user: find(b.dataset.edit), onDone: page.load }));
  on(body, 'click', '[data-reset]', (e, b) => {
    const u = find(b.dataset.reset);
    formModal({
      title: `Parolni tiklash — ${fullName(u)}`,
      submit: 'Yangilash',
      fields: [{ name: 'password', label: 'Yangi parol', type: 'password', required: true, hint: 'Kamida 6 belgi' }],
      async onSubmit(v) {
        await post(`/users/${u._id}/reset-password`, v);
        toast('Parol yangilandi');
      }
    });
  });
  on(body, 'click', '[data-block]', async (e, b) => {
    const u = find(b.dataset.block);
    if (u.isActive && !(await confirmDialog(`${fullName(u)} bloklansinmi? U tizimga kira olmaydi.`, { ok: 'Bloklash' }))) return;
    try {
      await patch(`/users/${u._id}`, { isActive: !u.isActive });
      toast(u.isActive ? 'Foydalanuvchi bloklandi' : 'Foydalanuvchi blokdan chiqarildi');
      page.load();
    } catch (err) {
      toastError(err);
    }
  });
}
