const express = require('express');
const {
  getContacts,
  updateContactStatus
} = require('../controllers/contactController');
const requireAdminKey = require('../middleware/adminAuth');

const router = express.Router();

router.use(requireAdminKey);
router.get('/requests', getContacts);
router.patch('/requests/:id', updateContactStatus);

module.exports = router;
