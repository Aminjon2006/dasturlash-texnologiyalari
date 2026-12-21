const router = require('express').Router();
const can = require('../middleware/can');
const c = require('../controllers/auditController');

router.get('/', can('audit.view'), c.list);

module.exports = router;
