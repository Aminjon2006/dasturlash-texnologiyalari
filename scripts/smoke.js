/**
 * API tekshiruvi (smoke test). Avval: npm run seed -- --fresh && npm run dev
 * Keyin boshqa terminalda: npm run smoke
 */
require('dotenv').config({ quiet: true });
const BASE = process.env.API_URL || `http://localhost:${process.env.PORT || 3000}/api`;

let passed = 0;
let failed = 0;
const tokens = {};

async function call(method, path, who, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(who ? { Authorization: `Bearer ${tokens[who]}` } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  const type = res.headers.get('content-type') || '';
  return { status: res.status, body: type.includes('json') ? await res.json() : await res.arrayBuffer() };
}

function check(name, cond, extra) {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✗ ${name}`, extra !== undefined ? JSON.stringify(extra).slice(0, 300) : ''); }
}

async function login(who, login, password = '123456') {
  const r = await call('POST', '/auth/login', null, { login, password });
  tokens[who] = r.body.data?.token;
  check(`login: ${who}`, r.status === 200 && tokens[who], r.body);
}

(async () => {
  console.log('Auth');
  await login('super', process.env.SUPER_ADMIN_EMAIL || 'admin@codestart.uz', process.env.SUPER_ADMIN_PASSWORD || 'ozgartiring');
  for (const w of ['admin', 'manager', 'rahbar', 'teacher', 'teacher2', 'student', 'student2', 'parent']) await login(w, `${w}@demo.uz`);
  check("noto'g'ri parol -> 401", (await call('POST', '/auth/login', null, { login: 'admin@demo.uz', password: 'x' })).status === 401);
  check('tokensiz -> 401', (await call('GET', '/groups')).status === 401);
  const me = await call('GET', '/auth/me', 'student2');
  check('me: sardor ruxsatlari birlashgan', me.body.data.permissions.includes('attendance.mark') && me.body.data.permissions.includes('homework.view'));

  console.log('Ruxsatlar');
  check("o'quvchi foydalanuvchi yarata olmaydi -> 403", (await call('POST', '/users', 'student', {})).status === 403);
  check("o'qituvchi hisobot ko'ra olmaydi -> 403", (await call('GET', '/reports/grades', 'teacher')).status === 403);
  check('admin ADMIN rolini bera olmaydi -> 403', (await call('POST', '/users', 'admin', { firstName: 'A', lastName: 'B', email: 'x@demo.uz', password: '123456', roles: ['ADMIN'] })).status === 403);
  check('faqat super admin markaz yaratadi', (await call('POST', '/centers', 'admin', { name: 'X' })).status === 403);
  const newCenter = await call('POST', '/centers', 'super', { name: 'Ikkinchi markaz' });
  check('super admin markaz yaratdi', newCenter.status === 201);

  console.log('Guruhlar va egalik');
  const groups = (await call('GET', '/groups', 'admin')).body.data;
  check("admin markazdagi 2 guruhni ko'radi", groups.length === 2, groups);
  const math = groups.find((g) => g.name.startsWith('Matematika'));
  const eng = groups.find((g) => g.name.startsWith('Ingliz'));
  const tGroups = (await call('GET', '/groups', 'teacher')).body.data;
  check("o'qituvchi faqat o'z guruhini ko'radi", tGroups.length === 1 && tGroups[0]._id === math._id, tGroups);
  check("o'qituvchi begona guruhni ocha olmaydi -> 403", (await call('GET', `/groups/${eng._id}`, 'teacher')).status === 403);
  check("boshqa markaz admini guruhni ko'rmaydi (super centerda)", (await call('GET', `/groups?center=${newCenter.body.data._id}`, 'super')).body.data.length === 0);

  console.log('Darslar va davomat');
  const subjects = (await call('GET', '/subjects', 'teacher')).body.data;
  const mathSub = subjects.find((s) => s.name === 'Matematika');
  const engSub = subjects.find((s) => s.name === 'Ingliz tili');
  const lesson = await call('POST', '/lessons', 'teacher', { group: math._id, subject: mathSub._id, date: new Date().toISOString().slice(0, 10), topic: 'Kasrlar' });
  check("o'qituvchi o'z guruhiga dars qo'shdi", lesson.status === 201, lesson.body);
  check("o'qituvchi begona guruhga dars qo'sha olmaydi", (await call('POST', '/lessons', 'teacher', { group: eng._id, subject: engSub._id, date: '2026-12-30' })).status === 403);
  const gen = await call('POST', '/lessons/generate', 'admin', { group: math._id, subject: mathSub._id, from: '2027-01-01', to: '2027-01-31' });
  check('jadval generatsiyasi (yanvar, du-chor-ju)', gen.status === 201 && gen.body.data.created === 13, gen.body);

  const groupFull = (await call('GET', `/groups/${math._id}`, 'teacher')).body.data;
  const studentIds = groupFull.students.map((s) => s._id);
  const lessonId = lesson.body.data._id;
  const mark = await call('POST', `/lessons/${lessonId}/attendance`, 'teacher', {
    records: studentIds.map((s, i) => ({ student: s, status: i === 0 ? 'absent' : 'present' }))
  });
  check('davomat belgilandi', mark.status === 200 && mark.body.data.length === studentIds.length, mark.body);
  const remark = await call('POST', `/lessons/${lessonId}/attendance`, 'student2', { records: [{ student: studentIds[0], status: 'late' }] });
  check('sinf sardori davomatni tahrirladi', remark.status === 200, remark.body);
  check("oddiy o'quvchi davomat qila olmaydi -> 403", (await call('POST', `/lessons/${lessonId}/attendance`, 'student', { records: [{ student: studentIds[0], status: 'present' }] })).status === 403);
  check("teacher2 begona darsga davomat qila olmaydi -> 403", (await call('POST', `/lessons/${lessonId}/attendance`, 'teacher2', { records: [{ student: studentIds[0], status: 'present' }] })).status === 403);
  const myAtt = await call('GET', '/attendance/me', 'student');
  check("o'quvchi o'z davomati va foizini ko'radi", myAtt.status === 200 && myAtt.body.data.summary?.percent != null, myAtt.body);

  console.log('Baholar');
  const g = await call('POST', '/grades', 'teacher', { student: studentIds[0], type: 'lesson', lesson: lessonId, score: 4 });
  check("baho qo'yildi (fan darsdan olindi)", g.status === 201 && g.body.data.subject === mathSub._id, g.body);
  check("baho maxScore dan oshmaydi", (await call('POST', '/grades', 'teacher', { student: studentIds[0], type: 'lesson', lesson: lessonId, score: 9 })).status === 400);
  check("sardor baho qo'ya olmaydi -> 403", (await call('POST', '/grades', 'student2', { student: studentIds[0], type: 'lesson', lesson: lessonId, score: 5 })).status === 403);
  const bulk = await call('POST', '/grades/bulk', 'teacher', { type: 'exam', group: math._id, subject: mathSub._id, maxScore: 100, grades: studentIds.map((s, i) => ({ student: s, score: 60 + i * 8 })) });
  check("imtihon baholari (bulk)", bulk.status === 201 && bulk.body.data.length === studentIds.length, bulk.body);
  const edit = await call('PATCH', `/grades/${g.body.data._id}`, 'teacher', { score: 5 });
  check('baho tahrirlandi', edit.status === 200 && edit.body.data.score === 5);
  check("teacher2 begona bahoni o'zgartira olmaydi", (await call('PATCH', `/grades/${g.body.data._id}`, 'teacher2', { score: 1 })).status === 403);
  const logs = await call('GET', '/audit-logs?action=grade.edit', 'admin');
  check('baho tahriri audit logda', logs.body.data.length >= 1, logs.body);
  const myGrades = await call('GET', '/grades/me', 'student');
  check("o'quvchi baholari va fan bo'yicha o'rtacha", myGrades.status === 200 && myGrades.body.data.bySubject.length >= 1, myGrades.body);

  console.log('Uyga vazifa, e\'lon, bildirishnoma');
  const hw = await call('POST', '/homeworks', 'teacher', { group: math._id, lesson: lessonId, title: 'Kasrlar 1-20', dueDate: '2027-01-05' });
  check('uyga vazifa yaratildi', hw.status === 201, hw.body);
  check("o'quvchi vazifani ko'radi", (await call('GET', '/homeworks', 'student')).body.data.some((h) => h._id === hw.body.data._id));
  check("o'qituvchi markazga e'lon bera olmaydi", (await call('POST', '/announcements', 'teacher', { title: 'X', body: 'Y' })).status === 403);
  check("o'qituvchi o'z guruhiga e'lon berdi", (await call('POST', '/announcements', 'teacher', { title: 'Ertaga imtihon', body: 'Tayyorlaning', group: math._id })).status === 201);
  check("teacher2 begona guruhga e'lon bera olmaydi", (await call('POST', '/announcements', 'teacher2', { title: 'X', body: 'Y', group: math._id })).status === 403);
  const notes = await call('GET', '/notifications?unread=true', 'parent');
  check('ota-onaga bildirishnoma keldi (kechikish, baho, e\'lon)', notes.body.meta.unread >= 3, notes.body.meta);
  check("o'qilgan deb belgilash", (await call('PATCH', '/notifications/read-all', 'parent')).body.data.updated >= 3);

  console.log("To'lovlar");
  const pay = await call('POST', '/payments', 'manager', { student: studentIds[2], group: math._id, amount: 100000, month: new Date().toISOString().slice(0, 7) });
  check("qisman to'lov (status=partial)", pay.status === 201 && pay.body.data.status === 'partial' && pay.body.data.debt === 200000, pay.body);
  check("o'qituvchi to'lov qabul qila olmaydi", (await call('POST', '/payments', 'teacher', { student: studentIds[2], group: math._id, amount: 1, month: '2026-12' })).status === 403);
  const debt = await call('GET', '/payments/debtors', 'manager');
  check('qarzdorlar ro\'yxati', debt.status === 200 && debt.body.meta.count > 0, debt.body.meta);
  check("o'quvchi o'z to'lovlarini ko'radi", (await call('GET', '/payments/me', 'student')).status === 200);

  console.log('Hisobotlar');
  const rep = await call('GET', `/reports/attendance?group=${math._id}`, 'rahbar');
  check('davomat hisoboti', rep.status === 200 && rep.body.data.students.length === studentIds.length, rep.body);
  const rating = await call('GET', `/reports/rating?group=${math._id}`, 'rahbar');
  check('reyting', rating.status === 200 && rating.body.data[0].rank === 1, rating.body);
  const xlsx = await call('GET', '/reports/export?type=grades', 'admin');
  check('Excel eksport', xlsx.status === 200 && xlsx.body.byteLength > 1000);
  const csv = await call('GET', '/reports/export?type=debtors&format=csv', 'manager');
  check('CSV eksport', csv.status === 200);

  console.log('Ota-ona paneli');
  const kids = (await call('GET', '/children', 'parent')).body.data;
  check('ota-ona farzandini ko\'radi', kids.length === 1);
  const sum = await call('GET', `/children/${kids[0]._id}/summary`, 'parent');
  check('farzand xulosasi', sum.status === 200 && sum.body.data.groups.length === 2, sum.body);
  check("begona bolani ko'ra olmaydi -> 403", (await call('GET', `/children/${studentIds[1]}/summary`, 'parent')).status === 403);

  console.log('Foydalanuvchilar');
  const nu = await call('POST', '/users', 'admin', { firstName: 'Yangi', lastName: "O'quvchi", phone: '+998977777777', password: '123456', roles: ['STUDENT'], parents: [kids[0]._id] });
  check("parents faqat PARENT roli bo'lishi kerak", nu.status === 400, nu.body);
  const parentId = me.body.data && (await call('GET', '/users?role=PARENT', 'admin')).body.data[0]._id;
  const nu2 = await call('POST', '/users', 'admin', { firstName: 'Yangi', lastName: "O'quvchi", phone: '+998977777777', password: '123456', roles: ['STUDENT'], parents: [parentId] });
  check("o'quvchi yaratildi va ota-onaga bog'landi", nu2.status === 201);
  check('ota-onada 2 farzand', (await call('GET', '/children', 'parent')).body.data.length === 2);
  check('rolni PATCH bilan o\'zgartirib bo\'lmaydi', (await call('PATCH', `/users/${nu2.body.data._id}`, 'admin', { roles: ['ADMIN'] })).status === 400);
  check('bloklash', (await call('PATCH', `/users/${nu2.body.data._id}`, 'admin', { isActive: false })).body.data.isActive === false);
  check('bloklangan kira olmaydi', (await call('POST', '/auth/login', null, { login: '+998977777777', password: '123456' })).status === 403);

  console.log(`\nNatija: ${passed} o'tdi, ${failed} xato`);
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
