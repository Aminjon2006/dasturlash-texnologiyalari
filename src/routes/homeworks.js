const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const can = require('../middleware/can');
const c = require('../controllers/homeworkController');

router.get('/', can('homework.view', 'homework.create'), c.list);
router.get('/:id', can('homework.view', 'homework.create'), c.get);
router.post(
  '/',
  can('homework.create'),
  body('group').isMongoId().withMessage('group kerak'),
  body('title').isString().trim().notEmpty().withMessage('Sarlavha kerak'),
  body('dueDate').optional().isISO8601().withMessage("dueDate noto'g'ri"),
  validate,
  c.create
);
router.patch('/:id', can('homework.create'), c.update);
router.delete('/:id', can('homework.create'), c.remove);

module.exports = router;
