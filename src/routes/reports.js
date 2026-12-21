const router = require('express').Router();
const can = require('../middleware/can');
const c = require('../controllers/reportController');

router.use(can('report.view'));
router.get('/attendance', c.attendance);
router.get('/grades', c.grades);
router.get('/rating', c.rating);
router.get('/export', c.export);

module.exports = router;
