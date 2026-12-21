// Jurnallar: markaz/guruh bo'yicha davomat va baholar ro'yxati.
import { can, get, patch, del, loadGroups } from '../api.js';
import {
  html, setHTML, on, pageShell, errorBox, skeleton, formModal, toast, toastError, options, selectHTML, confirmDialog, icon,
  fullName, table, pager, fmtDay, fmtDate, fmtDateTime, attBadge, scoreBadge, ATT, GRADE_TYPE, person, isoDay, addDays
} from '../ui.js';

/** Filtrli, sahifalanadigan jadval uchun umumiy qolip */
function listPage(body, { filters, state, fetch, render }) {
  setHTML(body, html`<div class="filters">${filters}</div><div class="card" data-list></div>`);
  const list = body.querySelector('[data-list]');
  async function load() {
    setHTML(list, skeleton());
    try {
      const res = await fetch(state);
      setHTML(list, html`${render(res)}${pager(res.meta)}`);
    } catch (err) {
      setHTML(list, errorBox(err));
    }
  }
  on(body, 'change', '.filters .input', (e, input) => {
    state[input.name] = input.value;
    state.page = 1;
    load();
  });
  on(body, 'click', '[data-page]', (e, b) => {
    state.page = Number(b.dataset.page);
    load();
  });
  load();
  return { load, list };
}
export { listPage };

export async function attendancePage(view) {
  const { body } = pageShell(view, { title: 'Davomat jurnali', sub: 'Davomat qilish uchun dars jadvalidan darsni oching' });
  const groups = await loadGroups();
  listPage(body, {
    state: { group: '', status: '', from: isoDay(addDays(-30)), to: '', page: 1 },
    filters: html`${selectHTML('group', options(groups), '', 'Barcha guruhlar')}
      ${selectHTML('status', Object.entries(ATT).map(([value, [label]]) => ({ value, label })), '', 'Barcha holatlar')}
      <input class="input" type="date" name="from" value="${isoDay(addDays(-30))}" aria-label="Dan" />
      <input class="input" type="date" name="to" aria-label="Gacha" />`,
    fetch: (s) => get('/attendance', { ...s, limit: 25 }),
    render: ({ data }) =>
      table(
        [
          { label: "O'quvchi", cell: (a) => person(a.student) },
          { label: 'Guruh', cell: (a) => a.group?.name || '—' },
          { label: 'Dars', cell: (a) => (a.lesson ? html`<a href="#/lessons/${a.lesson._id}">${fmtDay(a.lesson.date)}</a>${a.lesson.topic ? html` <span class="muted">· ${a.lesson.topic}</span>` : ''}` : '—') },
          { label: 'Holat', cell: (a) => attBadge(a.status) },
          { label: 'Izoh', cell: (a) => a.note || '' },
          { label: 'Belgilangan', cls: 'muted nowrap', cell: (a) => fmtDateTime(a.markedAt) }
        ],
        data,
        "Davomat yozuvlari yo'q"
      )
  });
}

export async function gradesPage(view) {
  const { body } = pageShell(view, { title: 'Baholar jurnali', sub: "Baho qo'yish: dars sahifasida yoki guruh sahifasidagi «Imtihon bahosi»" });
  const groups = await loadGroups();
  const editable = can('grade.set');
  let rows = [];
  const page = listPage(body, {
    state: { group: '', type: '', from: '', to: '', page: 1 },
    filters: html`${selectHTML('group', options(groups), '', 'Barcha guruhlar')}
      ${selectHTML('type', Object.entries(GRADE_TYPE).map(([value, label]) => ({ value, label })), '', 'Barcha turlar')}
      <input class="input" type="date" name="from" aria-label="Dan" />
      <input class="input" type="date" name="to" aria-label="Gacha" />`,
    fetch: (s) => get('/grades', { ...s, limit: 25 }),
    render: ({ data }) => {
      rows = data;
      const cols = [
        { label: "O'quvchi", cell: (g) => person(g.student) },
        { label: 'Fan', cell: (g) => g.subject?.name || '—' },
        { label: 'Turi', cell: (g) => GRADE_TYPE[g.type] || g.type },
        { label: 'Baho', cell: (g) => scoreBadge(g) },
        { label: 'Izoh', cell: (g) => g.comment || '' },
        { label: "Qo'ygan", cls: 'muted', cell: (g) => fullName(g.gradedBy) },
        { label: 'Sana', cls: 'muted nowrap', cell: (g) => fmtDate(g.createdAt) }
      ];
      if (editable)
        cols.push({
          label: '',
          cell: (g) => html`<div class="actions">
            <button class="btn sm ghost icon" data-edit="${g._id}" title="Tahrirlash" type="button">${icon('edit', 16)}</button>
            <button class="btn sm ghost icon danger" data-del="${g._id}" title="O'chirish" type="button">${icon('trash', 16)}</button>
          </div>`
        });
      return table(cols, data, "Baholar yo'q");
    }
  });

  on(body, 'click', '[data-edit]', (e, b) => {
    const g = rows.find((x) => x._id === b.dataset.edit);
    formModal({
      title: `Bahoni tahrirlash — ${fullName(g.student)}`,
      values: g,
      intro: "O'zgarish audit logga yoziladi.",
      fields: [
        { name: 'score', label: 'Baho', type: 'number', min: 0, step: 0.5, required: true, half: true },
        { name: 'maxScore', label: 'Maksimal ball', type: 'number', min: 1, required: true, half: true },
        { name: 'comment', label: 'Izoh', type: 'textarea' }
      ],
      async onSubmit(v) {
        await patch(`/grades/${g._id}`, v);
        toast('Baho yangilandi');
        page.load();
      }
    });
  });
  on(body, 'click', '[data-del]', async (e, b) => {
    const g = rows.find((x) => x._id === b.dataset.del);
    if (!(await confirmDialog(`${fullName(g.student)}ning ${g.score}/${g.maxScore} bahosi o'chirilsinmi?`, { ok: "O'chirish" }))) return;
    try {
      await del(`/grades/${g._id}`);
      toast("Baho o'chirildi");
      page.load();
    } catch (err) {
      toastError(err);
    }
  });
}
