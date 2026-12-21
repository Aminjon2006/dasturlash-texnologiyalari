// Bosh sahifa: foydalanuvchi ruxsatlariga qarab vidjetlar yig'iladi.
import { auth, can, get } from '../api.js';
import {
  html, setHTML, pageShell, stat, icon, empty, isoDay, longToday, fmtDay, money, pct, fullName, lessonBadge,
  barRow, ring, avatar, timeAgo, thisMonth, fmtMonth, pctBadge
} from '../ui.js';

const card = (title, body, link) =>
  html`<div class="card-head"><h3>${title}</h3>${link ? html`<a class="small" href="${link[1]}">${link[0]}</a>` : ''}</div><div class="card-body">${body}</div>`;

/** Vidjet: joyini darhol egallaydi, ma'lumot kelgach to'ladi; xato bo'lsa jimgina yashirinadi */
function widget(parent, cls, loader) {
  const box = document.createElement('div');
  box.className = `card ${cls}`;
  setHTML(box, html`<div class="card-pad"><div class="skeleton w40"></div><div class="skeleton w80"></div><div class="skeleton w60"></div></div>`);
  parent.append(box);
  loader()
    .then((tpl) => (tpl ? setHTML(box, tpl) : box.remove()))
    .catch(() => box.remove());
}

export default async function dashboard(view) {
  const u = auth.user;
  const own = (p) => !auth.isSuper && can(p); // shaxsiy ma'lumot (Super Admin'da yo'q)
  const { body } = pageShell(view, { title: `Salom, ${u.firstName}!`, sub: longToday() });
  setHTML(body, html`<div class="stack"><div class="grid c4" data-stats></div><div class="grid c2" data-widgets></div></div>`);
  const statsEl = body.querySelector('[data-stats]');
  const grid = body.querySelector('[data-widgets]');
  const today = isoDay();

  /* ----- Ko'rsatkichlar ----- */
  const stats = [];
  const add = (promise) => stats.push(promise.catch(() => null));

  if (can('group.view', 'group.create'))
    add(get('/groups', { status: 'active' }).then((r) => {
      const out = [stat('layers', r.data.length, can('user.view') || auth.isSuper ? 'Faol guruhlar' : 'Guruhlarim')];
      if (can('grade.set') && !can('user.view')) out.push(stat('users', r.data.reduce((s, g) => s + g.studentCount, 0), "O'quvchilarim", 'blue'));
      return out;
    }));
  if (can('user.view', 'user.manage'))
    add(get('/users', { role: 'STUDENT', active: true, limit: 1 }).then((r) => stat('users', r.meta.total, "O'quvchilar", 'blue')));
  if (can('lesson.view', 'lesson.manage'))
    add(get('/lessons', { from: today, to: today, limit: 1 }).then((r) => stat('calendar', r.meta.total, 'Bugungi darslar', 'amber')));
  if (can('report.view'))
    add(get('/reports/attendance', { from: isoDay(new Date(Date.now() - 30 * 86400000)) }).then((r) => {
      const t = r.data.groups.reduce((a, g) => ({ ok: a.ok + g.present + g.late, n: a.n + g.total - g.excused }), { ok: 0, n: 0 });
      return stat('checkCircle', t.n ? `${Math.round((t.ok / t.n) * 100)}%` : '—', 'Davomat (30 kun)', 'green');
    }));
  if (can('payment.manage', 'payment.view_all'))
    add(get('/payments/debtors').then((r) => stat('wallet', money(r.meta.totalDebt), `Qarzdorlik · ${r.meta.count} kishi`, 'red')));
  if (own('attendance.view_own'))
    add(get('/attendance/me').then((r) => stat('checkCircle', pct(r.data.summary?.percent), 'Davomatim', 'green')));
  if (own('grade.view_own'))
    add(get('/grades/me').then((r) => stat('star', r.data.overall ? `${r.data.overall.avg5} / 5` : '—', "O'rtacha bahom", 'blue')));
  if (own('payment.view_own'))
    add(get('/payments/me').then((r) => {
      const debt = r.data.balances.reduce((s, b) => s + b.debt, 0);
      return stat('wallet', debt ? money(debt) : "To'langan", `${fmtMonth(thisMonth())} to'lovi`, debt ? 'red' : 'green');
    }));

  Promise.all(stats).then((list) => {
    const items = list.flat().filter(Boolean);
    if (items.length) setHTML(statsEl, items);
    else statsEl.remove();
  });

  /* ----- Vidjetlar ----- */
  if (own('child.view'))
    widget(grid, 'span2', async () => {
      const { data } = await get('/children');
      return card(
        'Farzandlarim',
        data.length
          ? html`<div class="grid auto">${data.map(
              (c) => html`<a class="list-item card card-pad" href="#/children/${c._id}" style="border-bottom:1px solid var(--border)">
                ${avatar(c)}<div class="grow"><div class="title">${fullName(c)}</div><div class="muted small">Davomat, baholar va to'lovlarni ko'rish</div></div>${icon('chevronRight')}
              </a>`
            )}</div>`
          : empty('Farzand biriktirilmagan. Administratorga murojaat qiling.')
      );
    });

  if (can('lesson.view', 'lesson.manage'))
    widget(grid, '', async () => {
      const { data } = await get('/lessons', { from: today, to: today, limit: 20 });
      const list = [...data].sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
      return card(
        'Bugungi darslar',
        list.length
          ? html`<div class="list">${list.map(
              (l) => html`<a class="list-item" href="#/lessons/${l._id}">
                <div class="timebox">${l.startTime || '—'}<small>${l.endTime || ''}</small></div>
                <div class="grow"><div class="title">${l.group?.name} · ${l.subject?.name}</div><div class="muted small">${fullName(l.teacher)}${l.topic ? ` · ${l.topic}` : ''}</div></div>
                ${lessonBadge(l.status)}
              </a>`
            )}</div>`
          : empty("Bugun dars yo'q", 'calendar'),
        ['Jadval', '#/lessons']
      );
    });

  if (own('attendance.view_own'))
    widget(grid, '', async () => {
      const s = (await get('/attendance/me')).data.summary;
      if (!s) return card('Davomatim', empty('Hali davomat belgilanmagan', 'checkCircle'));
      return card(
        'Davomatim',
        html`<div class="row" style="gap:22px">${ring(s.percent)}
          <dl class="kv grow"><dt>Keldi</dt><dd>${s.present}</dd><dt>Kechikdi</dt><dd>${s.late}</dd><dt>Kelmadi</dt><dd>${s.absent}</dd><dt>Sababli</dt><dd>${s.excused}</dd></dl></div>`,
        ['Batafsil', '#/my/attendance']
      );
    });

  if (own('grade.view_own'))
    widget(grid, '', async () => {
      const { bySubject } = (await get('/grades/me')).data;
      return card(
        'Fanlar bo\'yicha baholarim',
        bySubject.length ? bySubject.map((s) => barRow(s.subject?.name || 'Fan', s.avgPercent, `${s.avg5}`)) : empty('Hali baho qo\'yilmagan', 'star'),
        ['Batafsil', '#/my/grades']
      );
    });

  if (can('report.view')) {
    widget(grid, '', async () => {
      const { data } = await get('/reports/rating');
      return card(
        "Eng yaxshi o'quvchilar",
        data.length
          ? html`<div class="list">${data.slice(0, 5).map(
              (r) => html`<div class="list-item"><span class="rank r${r.rank}">${r.rank}</span>
                <div class="grow"><div class="title">${r.student}</div><div class="muted small">Davomat: ${pct(r.attendancePercent)}</div></div>${pctBadge(r.avgPercent)}</div>`
            )}</div>`
          : empty('Reyting uchun baholar yetarli emas', 'star'),
        ['Hisobotlar', '#/reports']
      );
    });
    widget(grid, '', async () => {
      const { groups } = (await get('/reports/attendance')).data;
      return card(
        "Guruhlar bo'yicha davomat",
        groups.length ? groups.map((g) => barRow(g.group || 'Guruh', g.percent)) : empty("Davomat ma'lumoti yo'q", 'checkCircle')
      );
    });
  }

  if (can('homework.view', 'homework.create'))
    widget(grid, '', async () => {
      const { data } = await get('/homeworks', { upcoming: true, limit: 5 });
      const list = [...data].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
      return card(
        'Yaqin uyga vazifalar',
        list.length
          ? html`<div class="list">${list.map(
              (h) => html`<div class="list-item"><span class="stat-icon amber" style="width:36px;height:36px">${icon('book', 17)}</span>
                <div class="grow"><div class="title">${h.title}</div><div class="muted small">${h.group?.name} · muddat: ${fmtDay(h.dueDate)}</div></div></div>`
            )}</div>`
          : empty("Yaqin muddatli vazifa yo'q", 'book'),
        ['Hammasi', '#/homeworks']
      );
    });

  if (can('announcement.view', 'announcement.send'))
    widget(grid, '', async () => {
      const { data } = await get('/announcements', { limit: 4 });
      return card(
        "So'nggi e'lonlar",
        data.length
          ? html`<div class="list">${data.map(
              (a) => html`<div class="list-item" style="align-items:flex-start"><span class="stat-icon" style="width:36px;height:36px">${icon('megaphone', 17)}</span>
                <div class="grow"><div class="title">${a.title}</div><div class="muted small">${a.group?.name || 'Butun markaz'} · ${timeAgo(a.createdAt)}</div></div></div>`
            )}</div>`
          : empty("E'lonlar yo'q", 'megaphone'),
        ['Hammasi', '#/announcements']
      );
    });
}
