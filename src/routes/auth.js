const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const c = require('../controllers/authController');

router.post(
  '/login',
  body('login').isString().trim().notEmpty().withMessage('Email yoki telefon kiriting'),
  body('password').isString().notEmpty().withMessage('Parol kiriting'),
  validate,
  c.login
);
router.get('/me', auth, c.me);
router.post('/logout', auth, c.logout);
router.patch(
  '/password',
  auth,
  body('currentPassword').isString().notEmpty().withMessage('Joriy parol kerak'),
  body('newPassword').isString().isLength({ min: 6 }).withMessage("Yangi parol kamida 6 belgi bo'lsin"),
  validate,
  c.changePassword
);

module.exports = router;
