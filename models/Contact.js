const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[+\d\s\-()]{7,25}$/;
const CONTACT_STATUSES = ['new', 'contacted', 'archived'];

const contactSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters']
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      match: [EMAIL_REGEX, 'Please provide a valid email address'],
      maxlength: [150, 'Email cannot exceed 150 characters']
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: [25, 'Phone number cannot exceed 25 characters'],
      validate: {
        validator: (value) => !value || PHONE_REGEX.test(value),
        message: 'Please provide a valid phone number or leave it blank'
      }
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
      minlength: [10, 'Message must be at least 10 characters'],
      maxlength: [2000, 'Message cannot exceed 2000 characters']
    },
    status: {
      type: String,
      enum: {
        values: CONTACT_STATUSES,
        message: `Status must be one of: ${CONTACT_STATUSES.join(', ')}`
      },
      default: 'new'
    },
    source: {
      type: String,
      trim: true,
      default: 'website-contact-form',
      maxlength: [60, 'Source cannot exceed 60 characters']
    },
    ipAddress: {
      type: String,
      trim: true,
      default: '',
      maxlength: [64, 'IP address cannot exceed 64 characters'],
      select: false
    },
    userAgent: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'User agent cannot exceed 300 characters'],
      select: false
    }
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
    versionKey: false,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.ipAddress;
        delete ret.userAgent;
        return ret;
      }
    }
  }
);

contactSchema.index({ createdAt: -1 });
contactSchema.index({ status: 1, createdAt: -1 });
contactSchema.index({ email: 1, createdAt: -1 });

/**
 * Escape special regex characters in user search strings.
 * @param {string} str
 * @returns {string}
 */
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Find recent contact submissions with optional status, search, and safe limit.
 * @param {{ status?: string, search?: string, limit?: number }} options
 */
contactSchema.statics.findFiltered = function findFiltered({ status, search, limit = 50 } = {}) {
  const query = {};
  if (status && CONTACT_STATUSES.includes(status)) {
    query.status = status;
  }

  if (typeof search === 'string' && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim().slice(0, 100)), 'i');
    query.$or = [{ name: rx }, { email: rx }, { phone: rx }, { message: rx }];
  }

  const parsedLimit = Number.isFinite(Number(limit))
    ? Math.min(Math.max(parseInt(limit, 10), 1), 100)
    : 50;

  return this.find(query).sort({ createdAt: -1 }).limit(parsedLimit).lean();
};

/**
 * Update lead status for a contact submission by ID.
 * @param {string} id
 * @param {string} status
 */
contactSchema.statics.updateStatusById = function updateStatusById(id, status) {
  return this.findByIdAndUpdate(
    id,
    { status },
    { new: true, runValidators: true }
  );
};

contactSchema.statics.EMAIL_REGEX = EMAIL_REGEX;
contactSchema.statics.PHONE_REGEX = PHONE_REGEX;
contactSchema.statics.CONTACT_STATUSES = CONTACT_STATUSES;

module.exports = mongoose.model('Contact', contactSchema);
