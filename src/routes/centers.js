const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const can = require('../middleware/can');
const c = require('../controllers/centerController');

router.get('/', can('center.view', 'center.manage'), c.list);
router.get('/:id', can('center.view', 'center.manage'), c.get);
router.post('/', can('center.manage'), body('name').isString().trim().notEmpty().withMessage('Markaz nomi kerak'), validate, c.create);
router.patch('/:id', can('center.manage'), c.update);

module.exports = router;
