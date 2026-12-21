const router = require('express').Router();
const can = require('../middleware/can');
const c = require('../controllers/childController');

router.get('/', can('child.view'), c.list);
router.get('/:id/summary', can('child.view'), c.summary);

module.exports = router;
