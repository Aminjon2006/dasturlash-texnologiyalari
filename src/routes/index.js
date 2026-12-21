const router = require('express').Router();
const auth = require('../middleware/auth');
const center = require('../middleware/center');

// Ochiq va o'z ichida himoyalangan
router.use('/auth', require('./auth'));

// Quyidagi hamma manzillar: JWT + markaz filtri
router.use(auth, center);
router.use('/centers', require('./centers'));
router.use('/users', require('./users'));
router.use('/subjects', require('./subjects'));
router.use('/groups', require('./groups'));
router.use('/lessons', require('./lessons'));
router.use('/attendance', require('./attendance'));
router.use('/grades', require('./grades'));
router.use('/homeworks', require('./homeworks'));
router.use('/announcements', require('./announcements'));
router.use('/notifications', require('./notifications'));
router.use('/payments', require('./payments'));
router.use('/reports', require('./reports'));
router.use('/children', require('./children'));
router.use('/audit-logs', require('./auditLogs'));

module.exports = router;
