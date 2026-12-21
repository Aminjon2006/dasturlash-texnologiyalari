/**
 * Super Admin va test ma'lumotlarini yaratadi.
 *   npm run seed            -> Super Admin + demo markaz (mavjud bo'lsa o'tkazib yuboradi)
 *   npm run seed -- --fresh -> bazani TOZALAB, qaytadan to'ldiradi
 *
 * Demo parollar hammasi: 123456
 */
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const M = require('../src/models');

const PASSWORD = '123456';

async function makeUser(data, password = PASSWORD) {
  const u = new M.User(data);
  await u.setPassword(password);
  return u.save();
}

function lastDays(group, count) {
  const keys = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const out = [];
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  while (out.length < count) {
    d.setUTCDate(d.getUTCDate() - 1);
    if (group.days.includes(keys[d.getUTCDay()])) out.unshift(new Date(d));
  }
  return out;
}

async function run() {
  await connectDB();
  const fresh = process.argv.includes('--fresh');
  if (fresh) {
    await mongoose.connection.dropDatabase();
    console.log('Baza tozalandi');
  }
  await Promise.all(Object.values(M).map((m) => m.syncIndexes()));

  // 1) Super Admin
  const email = (process.env.SUPER_ADMIN_EMAIL || 'admin@codestart.uz').toLowerCase();
  let superAdmin = await M.User.findOne({ email });
  if (!superAdmin) {
    superAdmin = await makeUser(
      { firstName: 'Super', lastName: 'Admin', email, roles: ['SUPER_ADMIN'], center: null },
      process.env.SUPER_ADMIN_PASSWORD || 'ozgartiring'
    );
    console.log(`Super Admin yaratildi: ${email}`);
  } else {
    console.log(`Super Admin mavjud: ${email}`);
  }

  // 2) Demo markaz
  if (await M.Center.exists({ name: 'CodeStart Demo' })) {
    console.log("Demo markaz allaqachon bor. Qaytadan to'ldirish: npm run seed -- --fresh");
    return mongoose.disconnect();
  }

  const center = await M.Center.create({ name: 'CodeStart Demo', address: 'Toshkent, Chilonzor', phone: '+998901234567' });
  const c = center._id;

  const [math, eng, prog] = await M.Subject.insertMany([
    { center: c, name: 'Matematika' },
    { center: c, name: 'Ingliz tili' },
    { center: c, name: 'Dasturlash' }
  ]);

  const admin = await makeUser({ center: c, firstName: 'Aziz', lastName: 'Adminov', email: 'admin@demo.uz', phone: '+998900000001', roles: ['ADMIN'] });
  const manager = await makeUser({ center: c, firstName: 'Malika', lastName: 'Menejerova', email: 'manager@demo.uz', phone: '+998900000002', roles: ['MANAGER'] });
  await makeUser({ center: c, firstName: 'Rustam', lastName: 'Rahbarov', email: 'rahbar@demo.uz', phone: '+998900000003', roles: ['RAHBAR'] });
  const teacher1 = await makeUser({ center: c, firstName: 'Olim', lastName: 'Ustozov', email: 'teacher@demo.uz', phone: '+998900000004', roles: ['TEACHER'], subjects: [math._id, prog._id] });
  const teacher2 = await makeUser({ center: c, firstName: 'Nodira', lastName: 'Karimova', email: 'teacher2@demo.uz', phone: '+998900000005', roles: ['TEACHER'], subjects: [eng._id] });

  const names = [
    ['Ali', 'Valiyev'], ['Dilnoza', 'Rahimova'], ['Jasur', 'Tursunov'], ['Madina', 'Yusupova'],
    ['Bekzod', 'Qodirov'], ['Sevara', 'Aliyeva'], ['Sardor', 'Ergashev'], ['Zarina', 'Nazarova']
  ];
  const students = [];
  for (let i = 0; i < names.length; i++) {
    students.push(
      await makeUser({
        center: c,
        firstName: names[i][0],
        lastName: names[i][1],
        email: i === 0 ? 'student@demo.uz' : `student${i + 1}@demo.uz`,
        phone: `+99891000000${i + 1}`,
        roles: i === 1 ? ['STUDENT', 'LEADER'] : ['STUDENT']
      })
    );
  }

  const parent = await makeUser({ center: c, firstName: 'Vali', lastName: 'Valiyev', email: 'parent@demo.uz', phone: '+998930000001', roles: ['PARENT'], children: [students[0]._id] });
  await M.User.updateOne({ _id: students[0]._id }, { $addToSet: { parents: parent._id } });

  const today = new Date();
  const g1 = await M.Group.create({
    center: c, name: 'Matematika A1', subjects: [math._id], teacher: teacher1._id, leader: students[1]._id,
    students: students.slice(0, 5).map((s) => s._id), days: ['mon', 'wed', 'fri'], startTime: '14:00', endTime: '15:30',
    room: '101', startDate: new Date(today.getFullYear(), today.getMonth() - 1, 1), monthlyFee: 300000
  });
  const g2 = await M.Group.create({
    center: c, name: 'Ingliz tili B1', subjects: [eng._id], teacher: teacher2._id,
    students: [students[0], ...students.slice(4)].map((s) => s._id), days: ['tue', 'thu', 'sat'], startTime: '16:00', endTime: '17:30',
    room: '202', startDate: new Date(today.getFullYear(), today.getMonth() - 1, 1), monthlyFee: 250000
  });

  // O'tgan darslar, davomat va baholar
  const statuses = ['present', 'present', 'present', 'present', 'late', 'absent', 'excused'];
  for (const [group, subject, teacher] of [[g1, math, teacher1], [g2, eng, teacher2]]) {
    const dates = lastDays(group, 6);
    for (const [i, date] of dates.entries()) {
      const lesson = await M.Lesson.create({
        group: group._id, subject: subject._id, teacher: teacher._id, center: c, date,
        startTime: group.startTime, endTime: group.endTime, status: 'done', topic: `${i + 1}-mavzu`, createdBy: teacher._id
      });
      await M.Attendance.insertMany(
        group.students.map((s, k) => ({
          lesson: lesson._id, group: group._id, student: s, status: statuses[(i + k) % statuses.length], markedBy: teacher._id, markedAt: date
        }))
      );
      await M.Grade.insertMany(
        group.students.map((s, k) => ({
          student: s, group: group._id, subject: subject._id, lesson: lesson._id, type: 'lesson',
          score: 3 + ((i + k) % 3), maxScore: 5, gradedBy: teacher._id, createdAt: date
        }))
      );
    }
    await M.Homework.create({
      group: group._id, title: `${subject.name}: mashqlar`, description: 'Darslikdagi 1-10 mashqlarni bajaring.',
      dueDate: new Date(Date.now() + 3 * 86400000), createdBy: teacher._id
    });
  }

  // To'lovlar (joriy oy): ba'zilari to'liq, ba'zilari qisman, qolganlari qarzdor
  const month = today.toISOString().slice(0, 7);
  await M.Payment.insertMany([
    { student: students[0]._id, group: g1._id, center: c, amount: 300000, month, method: 'card', status: 'paid', receivedBy: manager._id },
    { student: students[1]._id, group: g1._id, center: c, amount: 150000, month, method: 'cash', status: 'partial', receivedBy: manager._id },
    { student: students[4]._id, group: g2._id, center: c, amount: 250000, month, method: 'cash', status: 'paid', receivedBy: manager._id }
  ]);

  await M.Announcement.create({ center: c, title: 'Xush kelibsiz!', body: 'CodeStart platformasi ishga tushdi.', author: admin._id });

  console.log('\nDemo ma\'lumotlar tayyor. Hamma demo parollar: 123456');
  console.table([
    { rol: 'ADMIN', email: 'admin@demo.uz' },
    { rol: 'MANAGER', email: 'manager@demo.uz' },
    { rol: 'RAHBAR', email: 'rahbar@demo.uz' },
    { rol: 'TEACHER', email: 'teacher@demo.uz' },
    { rol: 'TEACHER', email: 'teacher2@demo.uz' },
    { rol: 'STUDENT + LEADER', email: 'student2@demo.uz' },
    { rol: 'STUDENT', email: 'student@demo.uz' },
    { rol: 'PARENT', email: 'parent@demo.uz' }
  ]);
  await mongoose.disconnect();
}

run().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
