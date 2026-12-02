const express = require('express');
const {
  createContact,
  getContacts,
  updateContactStatus
} = require('../controllers/contactController');
const contactRateLimiter = require('../middleware/rateLimiter');
const requireAdminKey = require('../middleware/adminAuth');

const router = express.Router();

router.post('/', contactRateLimiter, createContact);
router.get('/', requireAdminKey, getContacts);
router.patch('/:id', requireAdminKey, updateContactStatus);

module.exports = router;
