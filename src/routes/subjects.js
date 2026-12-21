const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const can = require('../middleware/can');
const c = require('../controllers/subjectController');

router.get('/', can('subject.view', 'subject.manage'), c.list);
router.get('/:id', can('subject.view', 'subject.manage'), c.get);
router.post('/', can('subject.manage'), body('name').isString().trim().notEmpty().withMessage('Fan nomi kerak'), validate, c.create);
router.patch('/:id', can('subject.manage'), c.update);

module.exports = router;
