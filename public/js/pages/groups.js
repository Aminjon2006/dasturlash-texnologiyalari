// Guruhlar ro'yxati va guruh sahifasi (o'quvchilar, sardor, jadval, imtihon bahosi).
import { can, get, post, patch, del, loadGroups, loadSubjects, loadUsers } from '../api.js';
import {
  html, setHTML, on, pageShell, button, icon, empty, formModal, modal, clean, emptyToNull, toast, toastError, options, confirmDialog,
  fullName, days, money, badge, person, table, utcDay, fmtDay, lessonBadge, GROUP_STATUS, DAY_KEYS, DAY_LABELS, pctBadge, pct, selectHTML, isoDay
} from '../ui.js';
import { lessonForm } from './lessons.js';

const DAY_FULL = { mon: 'Dushanba', tue: 'Seshanba', wed: 'Chorshanba', thu: 'Payshanba', fri: 'Juma', sat: 'Shanba', sun: 'Yakshanba' };

async function groupForm({ group, onDone }) {
  const [subjects, teachers] = await Promise.all([loadSubjects(), loadUsers('TEACHER')]);
  const ids = (list = []) => list.map((x) => x._id || x);
  // Guruhga biriktirilgan, lekin nofaol fan yoki bloklangan o'qituvchi ham ro'yxatda qoladi
  const kept = new Set([...ids(group?.subjects), group?.teacher?._id]);
  formModal({
    title: group ? 'Guruhni tahrirlash' : 'Yangi guruh',
    wide: true,
    values: group
      ? { ...group, subjects: ids(group.subjects), teacher: group.teacher?._id || '', startDate: utcDay(group.startDate) }
      : { days: ['mon', 'wed', 'fri'], startTime: '14:00', endTime: '15:30' },
    fields: [
      { name: 'name', label: 'Guruh nomi', required: true, placeholder: 'Masalan: Matematika A1', half: true },
      { name: 'teacher', label: "Mas'ul o'qituvchi", type: 'select', options: options(teachers.filter((t) => t.isActive || kept.has(t._id)), fullName), half: true },
      { name: 'subjects', label: 'Fanlar', type: 'checks', inline: true, options: options(subjects.filter((s) => s.isActive || kept.has(s._id))) },
      { name: 'days', label: 'Dars kunlari', type: 'checks', inline: true, options: DAY_KEYS.map((d) => ({ value: d, label: DAY_FULL[d] })) },
      { name: 'startTime', label: 'Boshlanish vaqti', type: 'time', half: true },
      { name: 'endTime', label: 'Tugash vaqti', type: 'time', half: true },
      { name: 'room', label: 'Xona', half: true, placeholder: '101' },
      { name: 'monthlyFee', label: "Oylik to'lov (so'm)", type: 'number', min: 0, step: 1000, half: true },
      { name: 'startDate', label: 'Boshlanish sanasi', type: 'date', half: true },
      ...(group
        ? [{ name: 'status', label: 'Holat', type: 'select', placeholder: false, half: true, options: Object.entries(GROUP_STATUS).map(([value, [label]]) => ({ value, label })) }]
        : [])
    ],
    async onSubmit(v) {
      if (group) {
        const data = { ...emptyToNull(v), monthlyFee: v.monthlyFee ?? 0 };
        if (v.teacher === (group.teacher?._id || '')) delete data.teacher; // o'zgarmagan
        await patch(`/groups/${group._id}`, data);
      } else await post('/groups', { ...clean(v), subjects: v.subjects, days: v.days });
      toast(group ? 'Guruh yangilandi' : 'Guruh yaratildi');
      onDone?.();
    }
  });
}

/* ---------- Ro'yxat ---------- */
export async function groupsPage(view) {
  const { body, actions } = pageShell(view, { title: 'Guruhlar' });
  if (can('group.create')) actions.append(button('Yangi guruh', { icon: 'plus', variant: 'primary', onClick: () => groupForm({ onDone: load }) }));

  async function load() {
    const groups = await loadGroups();
    setHTML(
      body,
      groups.length
        ? html`<div class="grid auto">
            ${groups.map(
              (g) => html`<a class="card card-pad" href="#/groups/${g._id}" style="color:inherit;text-decoration:none;display:grid;gap:12px">
                <div class="row" style="justify-content:space-between">
                  <h3 style="font-size:16.5px">${g.name}</h3>${badge(GROUP_STATUS[g.status]?.[0] || g.status, GROUP_STATUS[g.status]?.[1])}
                </div>
                <div class="row wrap" style="gap:6px">${(g.subjects || []).map((s) => badge(s.name, 'primary'))}</div>
                <div class="muted" style="display:grid;gap:5px">
                  <div class="row">${icon('user', 15)} ${fullName(g.teacher)}</div>
                  <div class="row">${icon('clock', 15)} ${days(g.days)} · ${g.startTime || '—'}–${g.endTime || '—'}${g.room ? ` · ${g.room}-xona` : ''}</div>
                  <div class="row">${icon('users', 15)} ${g.studentCount} nafar o'quvchi${g.monthlyFee ? ` · ${money(g.monthlyFee)}` : ''}</div>
                </div>
              </a>`
            )}
          </div>`
        : html`<div class="card">${empty("Guruhlar yo'q", 'layers')}</div>`
    );
  }
  await load();
}

/* ---------- Imtihon baholari ---------- */
function examModal(group) {
  const m = modal({
    title: 'Imtihon baholari',
    wide: true,
    body: html`<div class="form-error hidden"></div>
      <div class="form-grid">
        <div class="field"><label>Fan *</label>${selectHTML('subject', options(group.subjects))}</div>
        <div class="field"><label>Maksimal ball *</label><input class="input" name="maxScore" type="number" min="1" value="100" /></div>
      </div>
      <div class="table-wrap"><table class="table"><tbody>
        ${group.students.map(
          (s) => html`<tr><td>${person(s)}</td><td class="right"><input class="input sm num" data-score="${s._id}" type="number" min="0" placeholder="—" style="width:96px;text-align:right" /></td></tr>`
        )}
      </tbody></table></div>`,
    footer: html`<button class="btn" data-close type="button">Bekor qilish</button><button class="btn primary" data-save type="button">Saqlash</button>`
  });
  const err = m.el.querySelector('.form-error');
  on(m.el, 'click', '[data-save]', async (e, btn) => {
    const maxScore = Number(m.el.querySelector('[name=maxScore]').value);
    const grades = [...m.el.querySelectorAll('[data-score]')].filter((i) => i.value !== '').map((i) => ({ student: i.dataset.score, score: Number(i.value) }));
    err.classList.add('hidden');
    btn.disabled = true;
    try {
      if (!grades.length) throw new Error("Kamida bitta o'quvchiga ball kiriting");
      if (grades.some((g) => g.score > maxScore)) throw new Error('Ball maksimal balldan oshmasin');
      await post('/grades/bulk', { type: 'exam', group: group._id, subject: m.el.querySelector('[name=subject]').value, maxScore, grades });
      toast(`${grades.length} ta imtihon bahosi saqlandi`);
      m.close();
    } catch (ex) {
      err.textContent = ex.message;
      err.classList.remove('hidden');
      btn.disabled = false;
    }
  });
}

/* ---------- Bitta guruh ---------- */
export async function groupPage(view, { id }) {
  const shell = pageShell(view, { title: 'Guruh', back: '#/groups' });
  const reload = () => groupPage(view, { id });
  const { data: g } = await get(`/groups/${id}`);
  shell.setTitle(g.name, (g.subjects || []).map((s) => s.name).join(', '));

  if (can('grade.set') && g.students.length && g.subjects.length)
    shell.actions.append(button('Imtihon bahosi', { icon: 'star', onClick: () => examModal(g) }));
  if (can('lesson.manage'))
    shell.actions.append(button('Jadval tuzish', { icon: 'wand', onClick: () => lessonForm({ groups: [g], generate: true, presetGroup: g._id, onDone: reload }) }));
  if (can('group.create')) shell.actions.append(button('Tahrirlash', { icon: 'edit', onClick: () => groupForm({ group: g, onDone: reload }) }));
  if (can('group.assign_student'))
    shell.actions.append(
      button("O'quvchi qo'shish", {
        icon: 'plus',
        variant: 'primary',
        onClick: async () => {
          const inGroup = new Set(g.students.map((s) => s._id));
          const candidates = (await loadUsers('STUDENT')).filter((s) => s.isActive && !inGroup.has(s._id));
          formModal({
            title: "Guruhga o'quvchi qo'shish",
            submit: "Qo'shish",
            fields: [{ name: 'students', label: "O'quvchilar", type: 'checks', required: true, options: options(candidates, (s) => `${fullName(s)}${s.phone ? ` · ${s.phone}` : ''}`) }],
            async onSubmit(v) {
              await post(`/groups/${id}/students`, v);
              toast(`${v.students.length} nafar o'quvchi qo'shildi`);
              reload();
            }
          });
        }
      })
    );

  const leaderId = g.leader?._id;
  const seePhones = can('user.view', 'grade.set', 'group.assign_student'); // o'quvchilar bir-birining raqamini ko'rmaydi
  const cols = [
    { label: '#', cell: (s, i) => html`<span class="muted">${i + 1}</span>` },
    { label: "O'quvchi", cell: (s) => html`<div class="row">${person(s, seePhones ? s.phone : '')}${s._id === leaderId ? badge('Sardor', 'amber') : ''}${s.isActive === false ? badge('Bloklangan', 'red') : ''}</div>` }
  ];
  if (can('group.create', 'group.assign_student'))
    cols.push({
      label: '',
      cls: 'right',
      cell: (s) => html`<div class="actions">
        ${can('group.create') && s._id !== leaderId ? html`<button class="btn sm ghost" data-leader="${s._id}" type="button">Sardor qilish</button>` : ''}
        ${can('group.assign_student') ? html`<button class="btn sm ghost danger icon" data-remove="${s._id}" title="Guruhdan chiqarish" type="button">${icon('x', 16)}</button>` : ''}
      </div>`
    });

  setHTML(
    shell.body,
    html`<div class="grid c3">
      <div class="stack span2">
        <div class="card">
          <div class="card-head"><h3>O'quvchilar · ${g.students.length}</h3></div>
          <div style="padding-top:8px">${table(cols, g.students, "Guruhda o'quvchi yo'q")}</div>
        </div>
        <div class="card hidden" data-rating></div>
      </div>
      <div class="stack" style="align-content:start">
        <div class="card card-pad">
          <dl class="kv">
            <dt>Holat</dt><dd>${badge(GROUP_STATUS[g.status]?.[0] || g.status, GROUP_STATUS[g.status]?.[1])}</dd>
            <dt>O'qituvchi</dt><dd>${fullName(g.teacher)}</dd>
            ${g.teacher?.phone ? html`<dt>Telefon</dt><dd>${g.teacher.phone}</dd>` : ''}
            <dt>Sardor</dt><dd>${g.leader ? fullName(g.leader) : '—'}</dd>
            <dt>Kunlar</dt><dd>${(g.days || []).map((d) => DAY_LABELS[d]).join(', ') || '—'}</dd>
            <dt>Vaqt</dt><dd>${g.startTime || '—'}–${g.endTime || '—'}</dd>
            <dt>Xona</dt><dd>${g.room || '—'}</dd>
            <dt>Oylik to'lov</dt><dd>${g.monthlyFee ? money(g.monthlyFee) : '—'}</dd>
            <dt>Boshlangan</dt><dd>${fmtDay(g.startDate)}</dd>
          </dl>
        </div>
        <div class="card hidden" data-lessons></div>
      </div>
    </div>`
  );

  on(shell.body, 'click', '[data-leader]', async (e, b) => {
    try {
      await patch(`/groups/${id}`, { leader: b.dataset.leader });
      toast('Sardor tayinlandi');
      reload();
    } catch (err) {
      toastError(err);
    }
  });
  on(shell.body, 'click', '[data-remove]', async (e, b) => {
    const s = g.students.find((x) => x._id === b.dataset.remove);
    if (!(await confirmDialog(`${fullName(s)} guruhdan chiqarilsinmi?`, { ok: 'Chiqarish' }))) return;
    try {
      await del(`/groups/${id}/students/${s._id}`);
      toast("O'quvchi guruhdan chiqarildi");
      reload();
    } catch (err) {
      toastError(err);
    }
  });

  // Yon vidjetlar: so'nggi darslar va guruh reytingi
  if (can('lesson.view', 'lesson.manage'))
    get('/lessons', { group: id, to: isoDay(), limit: 6 })
      .then(({ data }) => {
        const box = shell.body.querySelector('[data-lessons]');
        box.classList.remove('hidden');
        setHTML(
          box,
          html`<div class="card-head"><h3>So'nggi darslar</h3></div>
            <div class="card-body list">${data.length
              ? data.map(
                  (l) => html`<a class="list-item" href="#/lessons/${l._id}"><div class="grow"><div class="title">${fmtDay(l.date, { year: false })} · ${l.startTime || ''}</div>
                    <div class="muted small">${l.topic || l.subject?.name || ''}</div></div>${lessonBadge(l.status)}</a>`
                )
              : empty("Darslar yo'q", 'calendar')}</div>`
        );
      })
      .catch(() => {});
  if (can('report.view'))
    get('/reports/rating', { group: id })
      .then(({ data }) => {
        if (!data.length) return;
        const box = shell.body.querySelector('[data-rating]');
        box.classList.remove('hidden');
        setHTML(
          box,
          html`<div class="card-head"><h3>Guruh reytingi</h3></div><div style="padding-top:8px">${table(
            [
              { label: "O'rin", cell: (r) => html`<span class="rank r${r.rank}">${r.rank}</span>` },
              { label: "O'quvchi", cell: (r) => html`<b>${r.student}</b>` },
              { label: "O'rtacha", cls: 'right', cell: (r) => pctBadge(r.avgPercent) },
              { label: 'Davomat', cls: 'right num', cell: (r) => pct(r.attendancePercent) }
            ],
            data
          )}</div>`
        );
      })
      .catch(() => {});
}
