const express = require('express');
const {
  createContact,
  getContacts,
  updateContactStatus
} = require('../controllers/contactController');
const contactRateLimiter = require('../middleware/rateLimiter');

const router = express.Router();

router.post('/', contactRateLimiter, createContact);
router.get('/', getContacts);
router.patch('/:id', updateContactStatus);

module.exports = router;
