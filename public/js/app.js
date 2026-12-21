// Kirish nuqtasi: sessiya, kirish sahifasi, asosiy qobiq (menyu, yuqori panel) va hash-router.
import { api, auth, can, get, patch } from './api.js';
import { html, setHTML, el, on, icon, avatar, fullName, roleBadges, toast, toastError, timeAgo, empty, errorBox, selectHTML, options } from './ui.js';

import dashboard from './pages/dashboard.js';
import { lessonsPage, lessonPage } from './pages/lessons.js';
import { groupsPage, groupPage } from './pages/groups.js';
import { attendancePage, gradesPage } from './pages/journal.js';
import { myAttendance, myGrades, myPayments } from './pages/my.js';
import homeworksPage from './pages/homeworks.js';
import announcementsPage from './pages/announcements.js';
import paymentsPage from './pages/payments.js';
import childrenPage from './pages/children.js';
import reportsPage from './pages/reports.js';
import usersPage from './pages/users.js';
import { subjectsPage, centersPage, auditPage, profilePage } from './pages/admin.js';

const app = document.getElementById('app');

/* ---------- Yo'llar va menyu ---------- */
// personal: faqat o'z ma'lumoti bor foydalanuvchilar uchun (Super Admin'da '*' bo'lsa ham ko'rsatilmaydi)
const ROUTES = [
  { path: '', page: dashboard, label: 'Bosh sahifa', icon: 'home' },

  { section: "O'quv jarayoni" },
  { path: 'lessons', page: lessonsPage, label: 'Dars jadvali', icon: 'calendar', perms: ['lesson.view', 'lesson.manage'] },
  { path: 'lessons/:id', page: lessonPage, perms: ['lesson.view', 'lesson.manage', 'attendance.mark'], parent: 'lessons' },
  { path: 'groups', page: groupsPage, label: 'Guruhlar', icon: 'layers', perms: ['group.view', 'group.create'] },
  { path: 'groups/:id', page: groupPage, perms: ['group.view', 'group.create'], parent: 'groups' },
  { path: 'attendance', page: attendancePage, label: 'Davomat jurnali', icon: 'checkCircle', perms: ['attendance.view_all', 'attendance.mark'] },
  { path: 'grades', page: gradesPage, label: 'Baholar jurnali', icon: 'star', perms: ['grade.view_all', 'grade.set'] },
  { path: 'homeworks', page: homeworksPage, label: 'Uyga vazifalar', icon: 'book', perms: ['homework.view', 'homework.create'] },
  { path: 'announcements', page: announcementsPage, label: "E'lonlar", icon: 'megaphone', perms: ['announcement.view', 'announcement.send'] },

  { section: 'Shaxsiy' },
  { path: 'my/attendance', page: myAttendance, label: 'Davomatim', icon: 'checkCircle', perms: ['attendance.view_own'], personal: true },
  { path: 'my/grades', page: myGrades, label: 'Baholarim', icon: 'star', perms: ['grade.view_own'], personal: true },
  { path: 'my/payments', page: myPayments, label: "To'lovlarim", icon: 'wallet', perms: ['payment.view_own'], personal: true },
  { path: 'children', page: childrenPage, label: 'Farzandlarim', icon: 'heart', perms: ['child.view'], personal: true },
  { path: 'children/:id', page: childrenPage, perms: ['child.view'], personal: true, parent: 'children' },

  { section: 'Boshqaruv' },
  { path: 'payments', page: paymentsPage, label: "To'lovlar", icon: 'wallet', perms: ['payment.manage', 'payment.view_all'] },
  { path: 'reports', page: reportsPage, label: 'Hisobotlar', icon: 'chart', perms: ['report.view'] },
  { path: 'users', page: usersPage, label: 'Foydalanuvchilar', icon: 'users', perms: ['user.manage', 'user.view'] },
  { path: 'subjects', page: subjectsPage, label: 'Fanlar', icon: 'tag', perms: ['subject.view', 'subject.manage'] },
  { path: 'centers', page: centersPage, label: () => (can('center.manage') ? 'Markazlar' : 'Markaz'), icon: 'building', perms: ['center.view', 'center.manage'] },
  { path: 'audit', page: auditPage, label: 'Audit log', icon: 'history', perms: ['audit.view'] },

  { path: 'profile', page: profilePage }
];

const allowed = (r) => (!r.perms || can(...r.perms)) && !(r.personal && auth.isSuper);

function matchRoute(path) {
  const parts = path.split('/').filter(Boolean);
  for (const r of ROUTES) {
    if (r.section) continue;
    const rp = r.path.split('/').filter(Boolean);
    if (rp.length !== parts.length) continue;
    const params = {};
    if (rp.every((seg, i) => (seg[0] === ':' ? ((params[seg.slice(1)] = decodeURIComponent(parts[i])), true) : seg === parts[i]))) return { route: r, params };
  }
  return null;
}

/* ---------- Mavzu ---------- */
function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem('cs_theme', next);
  document.querySelectorAll('[data-theme-icon]').forEach((b) => setHTML(b, icon(next === 'dark' ? 'sun' : 'moon')));
}
const themeIcon = () => icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon');

/* ---------- Kirish sahifasi ---------- */
const DEMO = [
  ['Admin', 'admin@demo.uz'],
  ['Menejer', 'manager@demo.uz'],
  ['Rahbar', 'rahbar@demo.uz'],
  ["O'qituvchi", 'teacher@demo.uz'],
  ["O'quvchi", 'student@demo.uz'],
  ['Sardor', 'student2@demo.uz'],
  ['Ota-ona', 'parent@demo.uz']
];

function renderLogin() {
  stopPolling();
  setHTML(
    app,
    html`<div class="login">
      <section class="login-art">
        <div class="brand"><span class="brand-mark">${icon('code', 19)}</span> CodeStart</div>
        <div>
          <h1>Davomat va baholar — bitta joyda, bir qarashda.</h1>
          <p>O'quv markazlari uchun platforma: o'qituvchi darsni yuritadi, o'quvchi va ota-ona natijani ko'radi, rahbariyat hisobotlarni kuzatadi.</p>
          <div class="login-feats">
            <div>${icon('checkCircle', 20)} Bir necha soniyada davomat va baho</div>
            <div>${icon('bell', 20)} Ota-onaga avtomatik bildirishnoma</div>
            <div>${icon('chart', 20)} Reyting, hisobot va Excel eksport</div>
          </div>
        </div>
        <div style="opacity:.7" class="small">Dasturlash texnologiyalari · kurs loyihasi</div>
      </section>
      <section class="login-form">
        <form class="login-card" novalidate>
          <div>
            <h2>Tizimga kirish</h2>
            <p class="muted">Email yoki telefon raqamingiz bilan kiring</p>
          </div>
          <div class="form-error hidden"></div>
          <div class="field"><label for="login">Email yoki telefon</label>
            <input class="input" id="login" name="login" autocomplete="username" placeholder="teacher@demo.uz" required /></div>
          <div class="field"><label for="password">Parol</label>
            <input class="input" id="password" name="password" type="password" autocomplete="current-password" placeholder="••••••" required /></div>
          <button class="btn primary block" type="submit" style="height:44px">Kirish</button>
          <div class="field">
            <span class="label">Demo hisoblar (bosing — maydonlar to'ladi)</span>
            <div class="demo">${DEMO.map(([label, email]) => html`<button type="button" class="chip" data-demo="${email}">${label}</button>`)}</div>
          </div>
          <div class="row" style="justify-content:space-between">
            <span class="muted small">© CodeStart</span>
            <button type="button" class="btn ghost icon sm" data-theme-icon aria-label="Mavzu">${themeIcon()}</button>
          </div>
        </form>
      </section>
    </div>`
  );
  const form = app.querySelector('form');
  const err = form.querySelector('.form-error');
  // Tinglovchilar har safar yangidan chiziladigan ildizga bog'lanadi (app ga emas), aks holda takrorlanib qoladi
  on(app.firstElementChild, 'click', '[data-demo]', (e, b) => {
    form.login.value = b.dataset.demo;
    form.password.value = '123456'; // README dagi demo parol (npm run seed)
    form.password.focus();
  });
  app.querySelector('[data-theme-icon]').addEventListener('click', toggleTheme);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('[type=submit]');
    err.classList.add('hidden');
    btn.disabled = true;
    try {
      const { data } = await api('/auth/login', { method: 'POST', body: { login: form.login.value.trim(), password: form.password.value } });
      auth.token = data.token;
      await start();
    } catch (ex) {
      err.textContent = ex.message;
      err.classList.remove('hidden');
      btn.disabled = false;
    }
  });
}

/* ---------- Asosiy qobiq ---------- */
function navHTML() {
  const out = [];
  let pending = null;
  for (const r of ROUTES) {
    if (r.section) pending = r.section;
    else if (r.label && allowed(r)) {
      if (pending) out.push(html`<div class="nav-title">${pending}</div>`);
      pending = null;
      out.push(html`<a href="#/${r.path}" data-nav="${r.path}">${icon(r.icon)}<span>${typeof r.label === 'function' ? r.label() : r.label}</span></a>`);
    }
  }
  return out;
}

async function renderShell() {
  const u = auth.user;
  let centers = [];
  if (auth.isSuper) {
    centers = await get('/centers').then((r) => r.data).catch(() => []);
    const lost = auth.center && !centers.some((c) => c._id === auth.center);
    if ((lost || !auth.centerChosen) && centers[0]) auth.center = centers[0]._id;
  }
  setHTML(
    app,
    html`<div class="shell">
      <aside class="sidebar">
        <a class="brand" href="#/" style="color:inherit;text-decoration:none"><span class="brand-mark">${icon('code', 19)}</span> CodeStart</a>
        <nav class="nav">${navHTML()}</nav>
        <a class="side-user" href="#/profile">
          ${avatar(u)}
          <div class="grow"><div style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${fullName(u)}</div>
          <div class="row wrap" style="gap:4px;margin-top:3px">${roleBadges(u.roles)}</div></div>
        </a>
      </aside>
      <div class="backdrop"></div>
      <div class="main">
        <div class="topbar">
          <button class="btn ghost icon menu-btn" data-menu aria-label="Menyu">${icon('menu')}</button>
          <div class="crumb grow">${u.center?.name || ''}</div>
          ${auth.isSuper && centers.length
            ? html`<span data-center>${selectHTML('center', options(centers), auth.center, 'Barcha markazlar')}</span>`
            : ''}
          <button class="btn ghost icon" data-theme-icon aria-label="Mavzuni almashtirish">${themeIcon()}</button>
          <div class="pop-wrap">
            <button class="btn ghost icon" data-bell aria-label="Bildirishnomalar" style="position:relative">${icon('bell')}<span class="dot hidden"></span></button>
          </div>
          <button class="btn ghost icon" data-logout aria-label="Chiqish" title="Chiqish">${icon('logout')}</button>
        </div>
        <main class="view" id="view"></main>
      </div>
    </div>`
  );
  const shell = app.querySelector('.shell');
  const closeNav = () => shell.classList.remove('nav-open');
  on(shell, 'click', '[data-menu]', () => shell.classList.toggle('nav-open'));
  on(shell, 'click', '.backdrop, .nav a, .side-user', closeNav);
  on(shell, 'click', '[data-theme-icon]', toggleTheme);
  on(shell, 'click', '[data-logout]', logout);
  on(shell, 'click', '[data-bell]', toggleNotifications);
  const centerSel = app.querySelector('[data-center] select');
  if (centerSel) {
    centerSel.addEventListener('change', () => {
      auth.center = centerSel.value;
      route();
    });
  }
}

/* ---------- Bildirishnomalar ---------- */
let pollTimer = null;
const NOTIF_ICON = { absence: 'alert', grade: 'star', announcement: 'megaphone', payment: 'wallet' };

async function refreshUnread() {
  try {
    const { meta } = await get('/notifications', { limit: 1, unread: true });
    const dot = app.querySelector('[data-bell] .dot');
    if (!dot) return;
    dot.textContent = meta.unread > 99 ? '99+' : meta.unread;
    dot.classList.toggle('hidden', !meta.unread);
  } catch {
    /* jim: keyingi so'rovda qayta uriniladi */
  }
}
function startPolling() {
  stopPolling();
  refreshUnread();
  pollTimer = setInterval(refreshUnread, 60000);
}
function stopPolling() {
  clearInterval(pollTimer);
}

function notifTarget(n) {
  const l = n.link || '';
  const own = (p) => !auth.isSuper && can(p);
  if (l.startsWith('/lessons/')) return can('lesson.view', 'lesson.manage') ? '#' + l : can('child.view') ? '#/children' : '#/';
  if (l.startsWith('/grades/')) return own('grade.view_own') ? '#/my/grades' : own('child.view') ? '#/children' : '#/grades';
  if (l.startsWith('/payments/')) return own('payment.view_own') ? '#/my/payments' : own('child.view') ? '#/children' : '#/payments';
  if (l.startsWith('/homeworks/')) return can('homework.view', 'homework.create') ? '#/homeworks' : '#/';
  if (l.startsWith('/announcements/')) return '#/announcements';
  return null;
}

async function toggleNotifications() {
  const wrap = app.querySelector('.pop-wrap');
  const open = wrap.querySelector('.pop');
  if (open) return open.remove();
  const pop = el(html`<div class="pop">
    <div class="pop-head"><b>Bildirishnomalar</b><button class="btn ghost sm" data-read-all type="button">Hammasini o'qildi</button></div>
    <div class="pop-list"><div class="card-pad"><div class="skeleton w80"></div><div class="skeleton w60"></div></div></div>
  </div>`);
  wrap.append(pop);
  const list = pop.querySelector('.pop-list');
  const close = (e) => {
    if (!wrap.contains(e.target)) {
      pop.remove();
      document.removeEventListener('mousedown', close);
    }
  };
  document.addEventListener('mousedown', close);

  let items = [];
  const draw = () =>
    setHTML(
      list,
      items.length
        ? items.map(
            (n) => html`<div class="notif ${n.isRead ? '' : 'unread'}" data-notif="${n._id}">
              <span class="stat-icon" style="width:34px;height:34px;border-radius:10px">${icon(NOTIF_ICON[n.type] || 'bell', 17)}</span>
              <div class="grow"><div>${n.message}</div><div class="muted small">${timeAgo(n.createdAt)}</div></div>
            </div>`
          )
        : empty("Bildirishnomalar yo'q", 'bell')
    );
  try {
    items = (await get('/notifications', { limit: 30 })).data;
    draw();
  } catch (err) {
    setHTML(list, errorBox(err));
  }
  on(pop, 'click', '[data-read-all]', async () => {
    try {
      await patch('/notifications/read-all');
      items.forEach((n) => (n.isRead = true));
      draw();
      refreshUnread();
    } catch (err) {
      toastError(err);
    }
  });
  on(pop, 'click', '[data-notif]', async (e, row) => {
    const n = items.find((x) => x._id === row.dataset.notif);
    if (!n.isRead) patch(`/notifications/${n._id}/read`).then(refreshUnread).catch(() => {});
    const target = notifTarget(n);
    pop.remove();
    if (target) location.hash = target;
  });
}

/* ---------- Router ---------- */
async function route() {
  if (!auth.user) return;
  const path = location.hash.replace(/^#\/?/, '').split('?')[0];
  const found = matchRoute(path);
  const host = document.getElementById('view');
  // Har o'tishda yangi konteyner: eski sahifaning kechikkan javobi yangisini buzmaydi
  const view = document.createElement('div');
  host.replaceChildren(view);
  window.scrollTo(0, 0);

  const active = found?.route.parent ?? found?.route.path;
  app.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === active));

  if (!found || !allowed(found.route)) {
    setHTML(view, html`<div class="card">${empty(found ? "Bu sahifaga ruxsatingiz yo'q" : 'Sahifa topilmadi', 'lock')}
      <div style="text-align:center;padding-bottom:28px"><a class="btn primary" href="#/">Bosh sahifaga</a></div></div>`);
    return;
  }
  try {
    await found.route.page(view, found.params);
  } catch (err) {
    console.error(err);
    if (view.isConnected) setHTML(view, errorBox(err));
  }
}

/* ---------- Sessiya ---------- */
async function logout() {
  api('/auth/logout', { method: 'POST' }).catch(() => {});
  auth.token = null;
  auth.user = null;
  location.hash = '#/';
  renderLogin();
}

async function start() {
  try {
    auth.user = (await get('/auth/me')).data;
  } catch (err) {
    auth.token = null;
    auth.user = null;
    renderLogin();
    if (err.status !== 401) toast(err.message, 'error');
    return;
  }
  await renderShell();
  startPolling();
  route();
}

window.addEventListener('hashchange', route);
window.addEventListener('app:reload', route);
window.addEventListener('auth:expired', () => {
  if (!auth.user) return;
  auth.user = null;
  renderLogin();
  toast('Sessiya muddati tugadi. Qaytadan kiring.', 'error');
});

if (auth.token) start();
else renderLogin();
