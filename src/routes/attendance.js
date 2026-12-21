const router = require('express').Router();
const can = require('../middleware/can');
const c = require('../controllers/attendanceController');

router.get('/me', can('attendance.view_own'), c.me);
router.get('/', can('attendance.view_all', 'attendance.mark'), c.list);

module.exports = router;
