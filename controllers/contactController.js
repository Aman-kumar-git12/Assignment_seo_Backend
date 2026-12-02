const mongoose = require('mongoose');
const Contact = require('../models/Contact');

const { EMAIL_REGEX, PHONE_REGEX, CONTACT_STATUSES } = Contact;

/**
 * Strip HTML tags, control characters, and collapse extra whitespace.
 * @param {unknown} value
 * @returns {string}
 */
const sanitizeText = (value) => {
  if (typeof value !== 'string') return '';
  return value
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim();
};

/**
 * Verify admin API key from x-admin-key header.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {boolean}
 */
const requireAdminKey = (req, res) => {
  const adminKey = process.env.ADMIN_KEY;
  const providedKey = req.get('x-admin-key');

  if (!adminKey || !providedKey || providedKey !== adminKey) {
    res.status(401).json({
      success: false,
      error: 'Unauthorized: invalid or missing x-admin-key header.'
    });
    return false;
  }

  return true;
};

/**
 * @desc    Submit a contact inquiry
 * @route   POST /api/contact
 * @access  Public
 */
const createContact = async (req, res, next) => {
  try {
    const { name, email, phone, message, website } = req.body || {};

    // Honeypot check: hidden field "website" should always remain empty for human visitors
    if (typeof website === 'string' && website.trim().length > 0) {
      console.warn(`[Spam Blocked] Honeypot triggered from IP ${req.ip}`);
      return res.status(400).json({
        success: false,
        error: 'Submission blocked.'
      });
    }

    const cleanName = sanitizeText(name);
    const cleanEmail = sanitizeText(email).toLowerCase();
    const cleanPhone = sanitizeText(phone);
    const cleanMessage = sanitizeText(message);

    if (!cleanName || cleanName.length < 2 || cleanName.length > 100) {
      return res.status(400).json({
        success: false,
        error: 'Please enter your name (between 2 and 100 characters).'
      });
    }

    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail) || cleanEmail.length > 150) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a valid email address.'
      });
    }

    if (cleanPhone && !PHONE_REGEX.test(cleanPhone)) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a valid phone number or leave it blank.'
      });
    }

    if (!cleanMessage || cleanMessage.length < 10) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a message of at least 10 characters.'
      });
    }

    if (cleanMessage.length > 2000) {
      return res.status(400).json({
        success: false,
        error: 'Message cannot exceed 2000 characters.'
      });
    }

    const contact = await Contact.create({
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      message: cleanMessage,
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
 * @desc    List saved contact submissions (admin only)
 * @route   GET /api/contact
 * @access  Protected by x-admin-key header
 */
const getContacts = async (req, res, next) => {
  try {
    if (!requireAdminKey(req, res)) return;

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
 * @desc    Update contact submission status (admin only)
 * @route   PATCH /api/contact/:id
 * @access  Protected by x-admin-key header
 */
const updateContactStatus = async (req, res, next) => {
  try {
    if (!requireAdminKey(req, res)) return;

    const { id } = req.params;
    const { status } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid contact ID.'
      });
    }

    if (!status || !CONTACT_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Status must be one of: ${CONTACT_STATUSES.join(', ')}.`
      });
    }

    const updated = await Contact.updateStatusById(id, status);
    if (!updated) {
      return res.status(404).json({
        success: false,
        error: 'Contact submission not found.'
      });
    }

    return res.status(200).json({
      success: true,
      data: updated
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createContact,
  getContacts,
  updateContactStatus
};
