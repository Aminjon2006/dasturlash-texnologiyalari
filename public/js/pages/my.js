// Shaxsiy kabinet (o'quvchi): davomatim, baholarim, to'lovlarim.
import { get } from '../api.js';
import {
  html, setHTML, pageShell, stat, empty, table, ring, barRow, fmtDay, fmtDate, fmtMonth, money, attBadge, scoreBadge, badge, GRADE_TYPE, pct
} from '../ui.js';

export async function myAttendance(view) {
  const { body } = pageShell(view, { title: 'Davomatim' });
  const { summary: s, records } = (await get('/attendance/me')).data;
  setHTML(
    body,
    html`<div class="stack">
      ${s
        ? html`<div class="grid c3">
            <div class="card card-pad row" style="gap:20px">${ring(s.percent)}<div><b style="font-size:16px">Davomat foizi</b><div class="muted small">Sababli darslar hisobga olinmaydi</div></div></div>
            <div class="grid c2 span2">
              ${stat('checkCircle', s.present, 'Keldi', 'green')}${stat('clock', s.late, 'Kechikdi', 'amber')}
              ${stat('alert', s.absent, 'Kelmadi', 'red')}${stat('inbox', s.excused, 'Sababli', 'blue')}
            </div>
          </div>`
        : ''}
      <div class="card">
        <div class="card-head"><h3>Darslar bo'yicha</h3></div>
        <div style="padding-top:8px">${table(
          [
            { label: 'Sana', cls: 'nowrap', cell: (a) => fmtDay(a.lesson?.date || a.markedAt) },
            { label: 'Fan', cell: (a) => a.lesson?.subject?.name || '—' },
            { label: 'Guruh', cell: (a) => a.group?.name || '—' },
            { label: 'Mavzu', cell: (a) => a.lesson?.topic || '' },
            { label: 'Holat', cell: (a) => attBadge(a.status) },
            { label: 'Izoh', cell: (a) => a.note || '' }
          ],
          records,
          'Hali davomat belgilanmagan'
        )}</div>
      </div>
    </div>`
  );
}

export async function myGrades(view) {
  const { body } = pageShell(view, { title: 'Baholarim' });
  const { overall, bySubject, grades } = (await get('/grades/me')).data;
  setHTML(
    body,
    html`<div class="stack">
      <div class="grid c3">
        <div class="card card-pad row" style="gap:20px">
          ${ring(overall?.avgPercent, overall ? `${overall.avg5}` : '—')}
          <div><b style="font-size:16px">O'rtacha baho</b><div class="muted small">5 ballik shkalada · ${overall?.count || 0} ta baho · ${pct(overall?.avgPercent)}</div></div>
        </div>
        <div class="card span2">
          <div class="card-head"><h3>Fanlar bo'yicha</h3></div>
          <div class="card-body">${bySubject.length ? bySubject.map((s) => barRow(s.subject?.name || 'Fan', s.avgPercent, `${s.avg5}`)) : empty("Hali baho yo'q", 'star')}</div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>Barcha baholar</h3></div>
        <div style="padding-top:8px">${table(
          [
            { label: 'Sana', cls: 'nowrap', cell: (g) => (g.lesson?.date ? fmtDay(g.lesson.date) : fmtDate(g.createdAt)) },
            { label: 'Fan', cell: (g) => g.subject?.name || '—' },
            { label: 'Turi', cell: (g) => GRADE_TYPE[g.type] || g.type },
            { label: 'Mavzu', cell: (g) => g.lesson?.topic || '' },
            { label: 'Baho', cell: (g) => scoreBadge(g) },
            { label: 'Izoh', cell: (g) => g.comment || '' }
          ],
          grades,
          "Hali baho qo'yilmagan"
        )}</div>
      </div>
    </div>`
  );
}

/** Oy balanslari kartalari — ota-ona panelida ham ishlatiladi */
export const balanceCards = (balances) =>
  balances.length
    ? html`<div class="grid auto">${balances.map(
        (b) => html`<div class="card card-pad" style="display:grid;gap:10px">
          <div class="row" style="justify-content:space-between"><b>${b.group?.name}</b>${b.debt ? badge(`Qarz: ${money(b.debt)}`, 'red') : badge("To'langan", 'green')}</div>
          <div class="bar"><i class="${b.debt ? 'amber' : 'green'}" style="width:${b.fee ? Math.min(100, (b.paid / b.fee) * 100) : 0}%"></i></div>
          <div class="muted small">${money(b.paid)} / ${money(b.fee)}</div>
        </div>`
      )}</div>`
    : html`<div class="card">${empty("To'lovli guruh yo'q", 'wallet')}</div>`;

export async function myPayments(view) {
  const { body } = pageShell(view, { title: "To'lovlarim" });
  const { month, balances, payments } = (await get('/payments/me')).data;
  setHTML(
    body,
    html`<div class="stack">
      <h3>${fmtMonth(month)} holati</h3>
      ${balanceCards(balances)}
      <div class="card">
        <div class="card-head"><h3>To'lovlar tarixi</h3></div>
        <div style="padding-top:8px">${table(
          [
            { label: 'Sana', cls: 'nowrap', cell: (p) => fmtDate(p.paidAt) },
            { label: 'Guruh', cell: (p) => p.group?.name || '—' },
            { label: 'Oy', cell: (p) => fmtMonth(p.month) },
            { label: 'Usul', cell: (p) => (p.method === 'card' ? 'Karta' : 'Naqd') },
            { label: 'Summa', cls: 'right num', cell: (p) => html`<b>${money(p.amount)}</b>` }
          ],
          payments,
          "Hali to'lov qilinmagan"
        )}</div>
      </div>
    </div>`
  );
}
