const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const can = require('../middleware/can');
const c = require('../controllers/announcementController');

router.get('/', can('announcement.view', 'announcement.send'), c.list);
router.get('/:id', can('announcement.view', 'announcement.send'), c.get);
router.post(
  '/',
  can('announcement.send'),
  body('title').isString().trim().notEmpty().withMessage('Sarlavha kerak'),
  body('body').isString().trim().notEmpty().withMessage('Matn kerak'),
  body('group').optional({ values: 'null' }).isMongoId().withMessage("group noto'g'ri"),
  validate,
  c.create
);

module.exports = router;
