// Ota-ona paneli: farzandning davomati, baholari, vazifalari va to'lovi.
import { get } from '../api.js';
import {
  html, setHTML, pageShell, empty, table, ring, barRow, stat, fmtDay, fmtDate, fmtMonth, fullName, days, attBadge, scoreBadge, badge, icon, GRADE_TYPE
} from '../ui.js';
import { balanceCards } from './my.js';

export default async function childrenPage(view, { id } = {}) {
  const { body, setTitle } = pageShell(view, { title: 'Farzandlarim' });
  const { data: children } = await get('/children');
  if (!children.length) return setHTML(body, html`<div class="card">${empty('Farzand biriktirilmagan. Administratorga murojaat qiling.', 'heart')}</div>`);

  const childId = children.some((c) => c._id === id) ? id : children[0]._id;
  const { data: s } = await get(`/children/${childId}/summary`);
  const att = s.attendance.summary;
  setTitle(fullName(s.child), "Farzandingizning o'qishdagi holati");

  setHTML(
    body,
    html`<div class="stack">
      ${children.length > 1
        ? html`<div class="tabs" style="margin:0">${children.map(
            (c) => html`<button type="button" class="${c._id === childId ? 'active' : ''}" onclick="location.hash='#/children/${c._id}'">${fullName(c)}</button>`
          )}</div>`
        : ''}

      <div class="grid c3">
        <div class="card card-pad row" style="gap:20px">
          ${ring(att?.percent)}
          <div><b style="font-size:16px">Davomat</b>
            <div class="muted small">${att ? `${att.present} keldi · ${att.late} kechikdi · ${att.absent} kelmadi` : 'Hali belgilanmagan'}</div></div>
        </div>
        <div class="card span2">
          <div class="card-head"><h3>Fanlar bo'yicha o'rtacha baho</h3></div>
          <div class="card-body">${s.grades.bySubject.length
            ? s.grades.bySubject.map((g) => barRow(g.subject?.name || 'Fan', g.avgPercent, `${g.avg5}`))
            : empty("Hali baho yo'q", 'star')}</div>
        </div>
      </div>

      <h3>${fmtMonth(s.payments.month)} to'lovi</h3>
      ${balanceCards(s.payments.balances)}

      <div class="grid c2">
        <div class="card">
          <div class="card-head"><h3>Guruhlar</h3></div>
          <div class="card-body list">${s.groups.length
            ? s.groups.map(
                (g) => html`<div class="list-item"><span class="stat-icon" style="width:38px;height:38px">${icon('layers', 18)}</span>
                  <div class="grow"><div class="title">${g.name}</div>
                    <div class="muted small">${days(g.days)} · ${g.startTime || ''}–${g.endTime || ''}${g.room ? ` · ${g.room}-xona` : ''}</div>
                    <div class="muted small">O'qituvchi: ${fullName(g.teacher)}${g.teacher?.phone ? ` · ${g.teacher.phone}` : ''}</div></div></div>`
              )
            : empty("Faol guruh yo'q", 'layers')}</div>
        </div>
        <div class="card">
          <div class="card-head"><h3>Uyga vazifalar</h3></div>
          <div class="card-body list">${s.homeworks.length
            ? s.homeworks.map(
                (h) => html`<div class="list-item" style="align-items:flex-start"><span class="stat-icon amber" style="width:38px;height:38px">${icon('book', 18)}</span>
                  <div class="grow"><div class="title">${h.title}</div><div class="muted small">${h.group?.name} · muddat: ${fmtDay(h.dueDate)}</div>
                  ${h.description ? html`<div class="small" style="margin-top:4px;white-space:pre-wrap">${h.description}</div>` : ''}</div></div>`
              )
            : empty("Vazifa yo'q", 'book')}</div>
        </div>
        <div class="card">
          <div class="card-head"><h3>So'nggi baholar</h3></div>
          <div style="padding-top:8px">${table(
            [
              { label: 'Sana', cls: 'nowrap', cell: (g) => fmtDate(g.createdAt) },
              { label: 'Fan', cell: (g) => g.subject?.name || '—' },
              { label: 'Turi', cell: (g) => GRADE_TYPE[g.type] || g.type },
              { label: 'Baho', cell: (g) => scoreBadge(g) }
            ],
            s.grades.recent,
            "Hali baho yo'q"
          )}</div>
        </div>
        <div class="card">
          <div class="card-head"><h3>So'nggi davomat</h3></div>
          <div style="padding-top:8px">${table(
            [
              { label: 'Sana', cls: 'nowrap', cell: (a) => fmtDay(a.lesson?.date || a.markedAt) },
              { label: 'Fan', cell: (a) => a.lesson?.subject?.name || '—' },
              { label: 'Holat', cell: (a) => attBadge(a.status) }
            ],
            s.attendance.recent,
            'Hali davomat belgilanmagan'
          )}</div>
        </div>
      </div>
    </div>`
  );
}
