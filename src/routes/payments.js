const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const can = require('../middleware/can');
const c = require('../controllers/paymentController');

router.get('/me', can('payment.view_own'), c.me);
router.get('/debtors', can('payment.manage', 'payment.view_all'), c.debtors);
router.get('/', can('payment.manage', 'payment.view_all'), c.list);
router.post(
  '/',
  can('payment.manage'),
  body(['student', 'group']).isMongoId().withMessage('student va group kerak'),
  body('amount').isFloat({ gt: 0 }).withMessage("amount musbat son bo'lsin"),
  body('month').matches(/^\d{4}-(0[1-9]|1[0-2])$/).withMessage('month "2026-12" formatida'),
  body('method').optional().isIn(['cash', 'card']).withMessage('method: cash yoki card'),
  validate,
  c.create
);

module.exports = router;
