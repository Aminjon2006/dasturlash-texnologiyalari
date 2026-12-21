/**
 * Hisob-kitoblar. O'rtacha baho va davomat foizi BAZADA SAQLANMAYDI,
 * har safar aggregation bilan hisoblanadi.
 */
const mongoose = require('mongoose');
const { Attendance, Grade } = require('../models');

const oid = (v) => (v instanceof mongoose.Types.ObjectId ? v : new mongoose.Types.ObjectId(String(v)));
const round = (n) => (n == null ? null : Math.round(n * 10) / 10);

/**
 * Davomat statistikasi, guruhlash kaliti bo'yicha (student | group).
 * Davomat foizi = (keldi + kechikdi) / (jami - sababli) * 100
 */
async function attendanceStats(match, by = 'student') {
  const rows = await Attendance.aggregate([
    { $match: match },
    {
      $group: {
        _id: `$${by}`,
        total: { $sum: 1 },
        present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
        late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
        absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
        excused: { $sum: { $cond: [{ $eq: ['$status', 'excused'] }, 1, 0] } }
      }
    }
  ]);
  return rows.map((r) => {
    const counted = r.total - r.excused;
    return { ...r, percent: counted > 0 ? round(((r.present + r.late) / counted) * 100) : null };
  });
}

/**
 * Baho statistikasi. O'rtacha baho foizda (score/maxScore*100) va 5 ballik shkalada.
 * by: 'student' | 'subject' | { student, subject } kabi kalitlar ro'yxati
 */
async function gradeStats(match, by = ['student']) {
  const _id = Object.fromEntries(by.map((k) => [k, `$${k}`]));
  const rows = await Grade.aggregate([
    { $match: match },
    {
      $group: {
        _id,
        count: { $sum: 1 },
        avgPercent: { $avg: { $multiply: [{ $divide: ['$score', '$maxScore'] }, 100] } }
      }
    }
  ]);
  return rows.map((r) => ({
    ...r._id,
    count: r.count,
    avgPercent: round(r.avgPercent),
    avg5: round((r.avgPercent / 100) * 5)
  }));
}

module.exports = { oid, round, attendanceStats, gradeStats };
