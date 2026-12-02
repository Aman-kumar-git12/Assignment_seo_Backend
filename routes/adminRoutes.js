const express = require('express');
const {
  getContacts,
  updateContactStatus
} = require('../controllers/contactController');

const router = express.Router();

router.get('/requests', getContacts);
router.patch('/requests/:id', updateContactStatus);

module.exports = router;
