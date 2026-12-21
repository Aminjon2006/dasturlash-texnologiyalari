const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const can = require('../middleware/can');
const { ROLE_NAMES } = require('../config/roles');
const c = require('../controllers/userController');

router.get('/', can('user.manage', 'user.view'), c.list);
router.get('/:id', can('user.manage', 'user.view'), c.get);
router.post(
  '/',
  can('user.create'),
  body('firstName').isString().trim().notEmpty().withMessage('Ism kerak'),
  body('lastName').isString().trim().notEmpty().withMessage('Familiya kerak'),
  body('password').isString().isLength({ min: 6 }).withMessage("Parol kamida 6 belgi bo'lsin"),
  body('roles').isArray({ min: 1 }).withMessage('Kamida bitta rol kerak'),
  body('roles.*').isIn(ROLE_NAMES).withMessage("Noma'lum rol"),
  body('email').optional({ values: 'falsy' }).isEmail().withMessage("Email noto'g'ri"),
  body().custom((b) => b.email || b.phone).withMessage('Email yoki telefon kerak'),
  validate,
  c.create
);
router.patch(
  '/:id',
  can('user.manage'),
  body('email').optional({ values: 'falsy' }).isEmail().withMessage("Email noto'g'ri"),
  body('roles').not().exists().withMessage("Rol faqat yaratishda beriladi"),
  validate,
  c.update
);
router.post(
  '/:id/reset-password',
  can('user.manage'),
  body('password').isString().isLength({ min: 6 }).withMessage("Parol kamida 6 belgi bo'lsin"),
  validate,
  c.resetPassword
);

module.exports = router;
