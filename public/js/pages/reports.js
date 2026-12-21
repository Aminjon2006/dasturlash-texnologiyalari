// Hisobotlar: davomat, baholar, reyting + Excel/CSV eksport.
import { get, download, loadGroups } from '../api.js';
import { html, setHTML, on, pageShell, button, table, tabs, options, selectHTML, barRow, pct, pctBadge, toastError, empty, isoDay, addDays } from '../ui.js';

export default async function reportsPage(view) {
  const { body, actions } = pageShell(view, { title: 'Hisobotlar', sub: "Markaz bo'yicha davomat, o'zlashtirish va reyting" });
  const groups = await loadGroups();
  const state = { group: '', from: isoDay(addDays(-30)), to: '' };
  let tab = 'attendance';

  const exportAs = (format) => () => download('/reports/export', { type: tab, format, ...state }, `${tab}.${format}`).catch(toastError);
  actions.append(button('CSV', { icon: 'download', onClick: exportAs('csv') }), button('Excel', { icon: 'download', variant: 'primary', onClick: exportAs('xlsx') }));

  setHTML(
    body,
    html`<div class="filters">
        ${selectHTML('group', options(groups), '', 'Barcha guruhlar')}
        <input class="input" type="date" name="from" value="${state.from}" aria-label="Dan" />
        <input class="input" type="date" name="to" aria-label="Gacha" />
      </div>
      <div data-tabs></div>`
  );

  const t = tabs(
    body.querySelector('[data-tabs]'),
    [
      { id: 'attendance', label: 'Davomat' },
      { id: 'grades', label: 'Baholar' },
      { id: 'rating', label: 'Reyting' }
    ],
    async (id, pane) => {
      tab = id;
      const { data } = await get(`/reports/${id}`, state);

      if (id === 'attendance')
        return setHTML(
          pane,
          html`<div class="grid c3">
            <div class="card">
              <div class="card-head"><h3>Guruhlar bo'yicha</h3></div>
              <div class="card-body">${data.groups.length ? data.groups.map((g) => barRow(g.group || 'Guruh', g.percent)) : empty("Ma'lumot yo'q", 'checkCircle')}</div>
            </div>
            <div class="card span2">${table(
              [
                { label: "O'quvchi", cell: (r) => html`<b>${r.student}</b>` },
                { label: 'Jami', cls: 'right num', cell: (r) => r.total },
                { label: 'Keldi', cls: 'right num', cell: (r) => r.present },
                { label: 'Kechikdi', cls: 'right num', cell: (r) => r.late },
                { label: 'Kelmadi', cls: 'right num', cell: (r) => r.absent },
                { label: 'Sababli', cls: 'right num', cell: (r) => r.excused },
                { label: 'Davomat', cls: 'right', cell: (r) => pctBadge(r.percent) }
              ],
              data.students,
              "Bu oraliqda davomat yo'q"
            )}</div>
          </div>`
        );

      if (id === 'grades')
        return setHTML(
          pane,
          html`<div class="grid c3">
            <div class="card">
              <div class="card-head"><h3>Fanlar bo'yicha</h3></div>
              <div class="card-body">${data.subjects.length ? data.subjects.map((s) => barRow(s.name || 'Fan', s.avgPercent, `${s.avg5}`)) : empty("Ma'lumot yo'q", 'star')}</div>
            </div>
            <div class="card span2">${table(
              [
                { label: "O'quvchi", cell: (r) => html`<b>${r.student}</b>` },
                { label: 'Baholar soni', cls: 'right num', cell: (r) => r.count },
                { label: '5 ballik', cls: 'right num', cell: (r) => r.avg5 },
                { label: "O'rtacha", cls: 'right', cell: (r) => pctBadge(r.avgPercent) }
              ],
              data.students,
              "Bu oraliqda baho yo'q"
            )}</div>
          </div>`
        );

      setHTML(
        pane,
        html`<div class="card">${table(
          [
            { label: "O'rin", cell: (r) => html`<span class="rank r${r.rank}">${r.rank}</span>` },
            { label: "O'quvchi", cell: (r) => html`<b>${r.student}</b>` },
            { label: 'Baholar soni', cls: 'right num', cell: (r) => r.count },
            { label: '5 ballik', cls: 'right num', cell: (r) => r.avg5 },
            { label: "O'rtacha baho", cls: 'right', cell: (r) => pctBadge(r.avgPercent) },
            { label: 'Davomat', cls: 'right num', cell: (r) => pct(r.attendancePercent) }
          ],
          data,
          'Reyting uchun baholar yetarli emas'
        )}</div>`
      );
    }
  );

  on(body, 'change', '.filters .input', (e, input) => {
    state[input.name] = input.value;
    t.select();
  });
}
