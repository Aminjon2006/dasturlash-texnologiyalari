// Server bilan aloqa: token, ruxsatlar va fetch o'rami.

const TOKEN_KEY = 'cs_token';
const CENTER_KEY = 'cs_center';

export const auth = {
  user: null,
  get token() {
    return localStorage.getItem(TOKEN_KEY);
  },
  set token(v) {
    if (v) localStorage.setItem(TOKEN_KEY, v);
    else localStorage.removeItem(TOKEN_KEY);
  },
  // Super Admin tanlagan markaz (?center=...). Bo'sh = barcha markazlar, u 'all' bo'lib saqlanadi
  get center() {
    const v = localStorage.getItem(CENTER_KEY);
    return !v || v === 'all' ? '' : v;
  },
  set center(v) {
    localStorage.setItem(CENTER_KEY, v || 'all');
  },
  get centerChosen() {
    return localStorage.getItem(CENTER_KEY) !== null;
  },
  get isSuper() {
    return !!this.user?.roles?.includes('SUPER_ADMIN');
  }
};

/** Ruxsat bormi? Bir nechta berilsa, BIRI yetarli. Menyu va tugmalar rolga emas, shunga qaraydi. */
export function can(...perms) {
  const list = auth.user?.permissions || [];
  return list.includes('*') || perms.some((p) => list.includes(p));
}

function buildUrl(path, query) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(query || {})) if (v !== '' && v != null) q.set(k, v);
  if (auth.isSuper && auth.center && !q.has('center')) q.set('center', auth.center);
  const qs = q.toString();
  return '/api' + path + (qs ? '?' + qs : '');
}

/** JSON so'rov. Javobning o'zini ({ data, meta }) qaytaradi, xato bo'lsa Error tashlaydi. */
export async function api(path, { method = 'GET', body, query } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth.token) headers.Authorization = `Bearer ${auth.token}`;

  let res;
  try {
    res = await fetch(buildUrl(path, query), { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error("Server bilan aloqa yo'q. Internet yoki serverni tekshiring.");
  }
  const json = await res.json().catch(() => ({ success: false, message: `Server xatosi (${res.status})` }));
  if (res.status === 401 && path !== '/auth/login') {
    auth.token = null;
    window.dispatchEvent(new Event('auth:expired'));
  }
  if (!res.ok || !json.success) {
    const err = new Error(json.message || `Xato (${res.status})`);
    err.status = res.status;
    err.details = json.details;
    throw err;
  }
  return json;
}

export const get = (path, query) => api(path, { query });
export const post = (path, body, query) => api(path, { method: 'POST', body, query });
export const patch = (path, body = {}) => api(path, { method: 'PATCH', body });
export const del = (path) => api(path, { method: 'DELETE' });

/** Hisobot faylini (xlsx/csv) yuklab olish */
export async function download(path, query, fallbackName) {
  const res = await fetch(buildUrl(path, query), { headers: { Authorization: `Bearer ${auth.token}` } });
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    throw new Error(j.message || 'Faylni yuklab bo\'lmadi');
  }
  const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') || '')?.[1] || fallbackName;
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Tanlov ro'yxatlari uchun qisqa yuklagichlar (ruxsat bo'lmasa bo'sh ro'yxat)
const safe = (allowed, load) => (allowed ? load().then((r) => r.data).catch(() => []) : Promise.resolve([]));
export const loadGroups = (query) => safe(can('group.view', 'group.create'), () => get('/groups', query));
export const loadSubjects = () => safe(can('subject.view', 'subject.manage'), () => get('/subjects'));
// API bir sahifada ko'pi bilan 100 ta beradi, shuning uchun hamma sahifalar yig'iladi
export const loadUsers = (role) =>
  safe(can('user.view', 'user.manage'), async () => {
    const data = [];
    for (let page = 1; ; page++) {
      const res = await get('/users', { role, limit: 100, page });
      data.push(...res.data);
      if (!res.data.length || data.length >= res.meta.total) return { data };
    }
  });
