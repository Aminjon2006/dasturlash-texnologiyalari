const ExcelJS = require('exceljs');
const ApiError = require('../utils/ApiError');
const { ok } = require('../utils/response');
const reports = require('../services/reports');
const { monthBalances, currentMonth } = require('../services/payments');
const { assertId } = require('../utils/query');

exports.attendance = async (req, res) => ok(res, await reports.attendanceReport(req));
exports.grades = async (req, res) => ok(res, await reports.gradesReport(req));
exports.rating = async (req, res) => ok(res, await reports.ratingReport(req));

const EXPORTS = {
  attendance: {
    title: 'Davomat',
    load: async (req) => (await reports.attendanceReport(req)).students,
    columns: [
      ['student', "O'quvchi"], ['total', 'Jami'], ['present', 'Keldi'], ['late', 'Kechikdi'],
      ['absent', 'Kelmadi'], ['excused', 'Sababli'], ['percent', 'Davomat %']
    ]
  },
  grades: {
    title: 'Baholar',
    load: async (req) => (await reports.gradesReport(req)).students,
    columns: [['student', "O'quvchi"], ['count', 'Baholar soni'], ['avgPercent', "O'rtacha %"], ['avg5', "O'rtacha (5 ball)"]]
  },
  rating: {
    title: 'Reyting',
    load: reports.ratingReport,
    columns: [
      ['rank', "O'rin"], ['student', "O'quvchi"], ['avgPercent', "O'rtacha %"], ['avg5', '5 ball'],
      ['attendancePercent', 'Davomat %']
    ]
  },
  debtors: {
    title: 'Qarzdorlar',
    load: async (req) => {
      const f = req.centerFilter();
      if (req.query.group) f._id = assertId(req.query.group, 'group');
      const rows = await monthBalances(f, req.query.month || currentMonth());
      return rows
        .filter((r) => r.debt > 0)
        .map((r) => ({ ...r, student: `${r.student.firstName} ${r.student.lastName}`, phone: r.student.phone, group: r.group.name }));
    },
    columns: [['student', "O'quvchi"], ['phone', 'Telefon'], ['group', 'Guruh'], ['month', 'Oy'], ['fee', "To'lov"], ['paid', "To'langan"], ['debt', 'Qarz']]
  }
};

const csvCell = (v) => {
  const s = v == null ? '' : String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** GET /api/reports/export?type=grades|attendance|rating|debtors&format=xlsx|csv&group=&from=&to= */
exports.export = async (req, res) => {
  const def = EXPORTS[req.query.type];
  if (!def) throw ApiError.badRequest('type: attendance, grades, rating yoki debtors');
  const rows = await def.load(req);
  const filename = `${req.query.type}-${new Date().toISOString().slice(0, 10)}`;

  if (req.query.format === 'csv') {
    const lines = [def.columns.map((c) => csvCell(c[1])).join(',')];
    for (const r of rows) lines.push(def.columns.map((c) => csvCell(r[c[0]])).join(','));
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`);
    return res.send('\uFEFF' + lines.join('\n')); // BOM: Excel o'zbek harflarini to'g'ri ko'rsatadi
  }

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(def.title);
  ws.columns = def.columns.map(([key, header]) => ({ key, header, width: Math.max(header.length + 4, 14) }));
  ws.getRow(1).font = { bold: true };
  rows.forEach((r) => ws.addRow(Object.fromEntries(def.columns.map(([k]) => [k, r[k] ?? '']))));

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}.xlsx"`);
  await wb.xlsx.write(res);
  res.end();
};
