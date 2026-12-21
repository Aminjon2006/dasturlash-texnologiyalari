const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const can = require('../middleware/can');
const c = require('../controllers/gradeController');

const TYPES = ['lesson', 'homework', 'exam'];

router.get('/me', can('grade.view_own'), c.me);
router.get('/', can('grade.view_all', 'grade.set'), c.list);
router.post(
  '/',
  can('grade.set'),
  body('student').isMongoId().withMessage('student kerak'),
  body('type').isIn(TYPES).withMessage('type: lesson, homework yoki exam'),
  body('score').isFloat({ min: 0 }).withMessage('score musbat son'),
  body('maxScore').optional().isFloat({ min: 1 }).withMessage("maxScore kamida 1"),
  validate,
  c.create
);
router.post(
  '/bulk',
  can('grade.set'),
  body('type').isIn(TYPES).withMessage('type: lesson, homework yoki exam'),
  body('grades').isArray({ min: 1 }).withMessage("grades ro'yxati kerak"),
  body('grades.*.student').isMongoId().withMessage("student noto'g'ri"),
  body('grades.*.score').isFloat({ min: 0 }).withMessage('score musbat son'),
  validate,
  c.bulkCreate
);
router.patch(
  '/:id',
  can('grade.set'),
  body('score').optional().isFloat({ min: 0 }).withMessage('score musbat son'),
  body('maxScore').optional().isFloat({ min: 1 }).withMessage('maxScore kamida 1'),
  validate,
  c.update
);
router.delete('/:id', can('grade.set'), c.remove);

module.exports = router;
