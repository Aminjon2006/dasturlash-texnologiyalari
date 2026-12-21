const router = require('express').Router();
const c = require('../controllers/notificationController');

// Faqat tizimga kirish kerak: har kim o'z bildirishnomalarini ko'radi
router.get('/', c.list);
router.patch('/read-all', c.markAllRead);
router.patch('/:id/read', c.markRead);

module.exports = router;
