const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const can = require('../middleware/can');
const c = require('../controllers/lessonController');

router.get('/', can('lesson.view', 'lesson.manage'), c.list);
router.post(
  '/generate',
  can('lesson.manage'),
  body(['group', 'subject']).isMongoId().withMessage('group va subject kerak'),
  body(['from', 'to']).isISO8601().withMessage('from va to sanalari kerak (YYYY-MM-DD)'),
  validate,
  c.generate
);
router.get('/:id', can('lesson.view', 'lesson.manage', 'attendance.mark'), c.get);
router.post(
  '/',
  can('lesson.manage'),
  body(['group', 'subject']).isMongoId().withMessage('group va subject kerak'),
  body('date').isISO8601().withMessage('date kerak (YYYY-MM-DD)'),
  validate,
  c.create
);
router.patch('/:id', can('lesson.manage'), c.update);

router.get('/:id/attendance', can('lesson.view', 'lesson.manage', 'attendance.mark'), c.getAttendance);
router.post(
  '/:id/attendance',
  can('attendance.mark'),
  body('records').isArray({ min: 1 }).withMessage("records ro'yxati kerak"),
  body('records.*.student').isMongoId().withMessage("student noto'g'ri"),
  body('records.*.status').isIn(['present', 'absent', 'late', 'excused']).withMessage('status: present, absent, late, excused'),
  validate,
  c.markAttendance
);

module.exports = router;
