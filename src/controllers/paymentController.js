const { Payment } = require('../models');
const ApiError = require('../utils/ApiError');
const { ok } = require('../utils/response');
const { assertId, includesId, dateRange, paginate, sameId } = require('../utils/query');
const access = require('../services/access');
const notify = require('../services/notify');
const audit = require('../services/audit');
const { oid } = require('../services/stats');
const { currentMonth, monthBalances } = require('../services/payments');

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const monthOf = (q) => {
  const m = q.month || currentMonth();
  if (!MONTH.test(m)) throw ApiError.badRequest('month "2026-12" formatida bo\'lsin');
  return m;
};

/** GET /api/payments?student=&group=&month=&from=&to= */
exports.list = async (req, res) => {
  const filter = req.centerFilter();
  if (filter.center) filter.center = oid(filter.center);
  if (req.query.student) filter.student = oid(assertId(req.query.student, 'student'));
  if (req.query.group) filter.group = oid(assertId(req.query.group, 'group'));
  if (req.query.month) filter.month = monthOf(req.query);
  if (req.query.method) filter.method = req.query.method;
  const range = dateRange(req.query.from, req.query.to);
  if (range) filter.paidAt = range;

  const { page, limit, skip } = paginate(req.query);
  const [items, total, sum] = await Promise.all([
    Payment.find(filter)
      .sort({ paidAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('student', 'firstName lastName')
      .populate('group', 'name')
      .populate('receivedBy', 'firstName lastName'),
    Payment.countDocuments(filter),
    Payment.aggregate([{ $match: filter }, { $group: { _id: null, amount: { $sum: '$amount' } } }])
  ]);
  ok(res, items, 200, { page, limit, total, totalAmount: sum[0]?.amount || 0 });
};

/** POST /api/payments { student, group, amount, month, method } - status avtomatik hisoblanadi */
exports.create = async (req, res) => {
  const group = await access.loadGroup(req, req.body.group);
  if (!includesId(group.students, req.body.student)) throw ApiError.badRequest("O'quvchi bu guruhda emas");

  const prev = await Payment.aggregate([
    { $match: { student: oid(req.body.student), group: group._id, month: req.body.month } },
    { $group: { _id: null, paid: { $sum: '$amount' } } }
  ]);
  const totalPaid = (prev[0]?.paid || 0) + Number(req.body.amount);

  const payment = await Payment.create({
    student: req.body.student,
    group: group._id,
    center: group.center,
    amount: req.body.amount,
    month: req.body.month,
    method: req.body.method,
    status: totalPaid >= group.monthlyFee ? 'paid' : 'partial',
    receivedBy: req.user._id
  });

  await audit.log(req, { action: 'payment.create', entity: 'Payment', entityId: payment._id, after: payment });
  await notify.toStudentAndParents(payment.student, {
    type: 'payment',
    message: `${payment.month} oyi uchun ${payment.amount} so'm to'lov qabul qilindi`,
    link: `/payments/${payment._id}`
  });
  ok(res, { ...payment.toObject(), totalPaid, debt: Math.max(group.monthlyFee - totalPaid, 0) }, 201);
};

/** GET /api/payments/debtors?month=2026-12&group= */
exports.debtors = async (req, res) => {
  const month = monthOf(req.query);
  const gFilter = req.centerFilter();
  if (req.query.group) gFilter._id = assertId(req.query.group, 'group');
  const rows = (await monthBalances(gFilter, month)).filter((r) => r.debt > 0).sort((a, b) => b.debt - a.debt);
  ok(res, rows, 200, { month, count: rows.length, totalDebt: rows.reduce((s, r) => s + r.debt, 0) });
};

/** GET /api/payments/me?month= - o'quvchining o'z to'lovlari va joriy oy qarzi */
exports.me = async (req, res) => {
  const month = monthOf(req.query);
  const [payments, balances] = await Promise.all([
    Payment.find({ student: req.user._id }).sort({ paidAt: -1 }).limit(100).populate('group', 'name'),
    monthBalances({ students: req.user._id }, month, (id) => sameId(id, req.user._id))
  ]);
  ok(res, { month, balances, payments });
};

