const mongoose = require('mongoose');
const Contact = require('../models/Contact');

const { CONTACT_STATUSES } = Contact;

const sanitizeText = (value) => {
  if (typeof value !== 'string') return '';
  return value
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim();
};

/**
 * Submit and store a contact form inquiry.
 * @route POST /api/contact
 */
const createContact = async (req, res, next) => {
  try {
    const { name, email, phone, message, website } = req.body || {};

    // Reject automated bots that fill the hidden honeypot input
    if (typeof website === 'string' && website.trim().length > 0) {
      console.warn(`[Spam Blocked] Honeypot triggered from IP ${req.ip}`);
      return res.status(400).json({
        success: false,
        error: 'Submission blocked.'
      });
    }

    const contact = await Contact.create({
      name: sanitizeText(name),
      email: sanitizeText(email).toLowerCase(),
      phone: sanitizeText(phone),
      message: sanitizeText(message),
      ipAddress: sanitizeText(req.ip).slice(0, 64),
      userAgent: sanitizeText(req.get('user-agent') || '').slice(0, 300)
    });

    console.log(`[Contact Saved] id=${contact._id} email=${contact.email}`);

    return res.status(201).json({
      success: true,
      message: 'Thank you! Your inquiry has been received. We will respond within 1 business day.',
      data: {
        id: contact._id,
        status: contact.status,
        createdAt: contact.createdAt
      }
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * List saved contact submissions with optional status/search filters.
 * @route GET /api/contact | GET /api/admin/requests
 */
const getContacts = async (req, res, next) => {
  try {
    const { status, search, limit } = req.query;
    if (status && !CONTACT_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Invalid status filter. Use one of: ${CONTACT_STATUSES.join(', ')}.`
      });
    }

    const contacts = await Contact.findFiltered({ status, search, limit });

    return res.status(200).json({
      success: true,
      count: contacts.length,
      data: contacts
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Update the lead status of a saved contact submission.
 * @route PATCH /api/contact/:id | PATCH /api/admin/requests/:id
 */
const updateContactStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, error: 'Invalid contact ID.' });
    }

    if (!status || !CONTACT_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Status must be one of: ${CONTACT_STATUSES.join(', ')}.`
      });
    }

    const updated = await Contact.updateStatusById(id, status);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Contact submission not found.' });
    }

    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createContact,
  getContacts,
  updateContactStatus
};
