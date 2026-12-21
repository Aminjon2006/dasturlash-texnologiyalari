const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const can = require('../middleware/can');
const c = require('../controllers/groupController');

router.get('/', can('group.view', 'group.create'), c.list);
router.get('/:id', can('group.view', 'group.create', 'child.view'), c.get);
router.post('/', can('group.create'), body('name').isString().trim().notEmpty().withMessage('Guruh nomi kerak'), validate, c.create);
router.patch('/:id', can('group.create'), c.update);
router.post('/:id/students', can('group.assign_student'), c.addStudents);
router.delete('/:id/students/:studentId', can('group.assign_student'), c.removeStudent);

module.exports = router;
