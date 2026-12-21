const { Payment, Group } = require('../models');

const currentMonth = () => new Date().toISOString().slice(0, 7);

/**
 * Berilgan guruhlar bo'yicha oy uchun qarzdorlik ro'yxati.
 * Har bir o'quvchi uchun: kerak (monthlyFee), to'langan, qarz.
 */
async function monthBalances(groupFilter, month, studentFilter) {
  const groups = await Group.find({ ...groupFilter, status: 'active', monthlyFee: { $gt: 0 } })
    .select('name monthlyFee students')
    .populate('students', 'firstName lastName phone');

  const groupIds = groups.map((g) => g._id);
  const sums = await Payment.aggregate([
    { $match: { group: { $in: groupIds }, month } },
    { $group: { _id: { student: '$student', group: '$group' }, paid: { $sum: '$amount' } } }
  ]);
  const paidMap = new Map(sums.map((s) => [`${s._id.student}_${s._id.group}`, s.paid]));

  const rows = [];
  for (const g of groups) {
    for (const s of g.students) {
      if (studentFilter && !studentFilter(s._id)) continue;
      const paid = paidMap.get(`${s._id}_${g._id}`) || 0;
      rows.push({
        student: s,
        group: { _id: g._id, name: g.name },
        month,
        fee: g.monthlyFee,
        paid,
        debt: Math.max(g.monthlyFee - paid, 0)
      });
    }
  }
  return rows;
}

module.exports = { currentMonth, monthBalances };
