const sanitizeHtml = require('sanitize-html');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Min 8 chars, at least 1 uppercase, 1 lowercase, 1 number
const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;

// Sanitize input to prevent XSS
const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  return sanitizeHtml(input.trim(), {
    allowedTags: [],
    allowedAttributes: {}
  });
};

// Each rule returns the message to send, or null when the value is valid.
// Register and profile update share these so the same input gets the same message.

const displayNameError = (displayName) => {
  if (displayName.length < 2 || displayName.length > 50) {
    return 'Display name must be between 2 and 50 characters';
  }
  return null;
};

const emailError = (email) => (
  EMAIL_PATTERN.test(email) ? null : 'Please provide a valid email address'
);

const passwordError = (password) => {
  if (password.length < 8) return 'Password must be at least 8 characters';
  if (password.length > 128) return 'Password must not exceed 128 characters';
  if (!PASSWORD_PATTERN.test(password)) {
    return 'Password must contain at least one uppercase letter, one lowercase letter, and one number';
  }
  return null;
};

module.exports = {
  EMAIL_PATTERN,
  sanitizeInput,
  displayNameError,
  emailError,
  passwordError
};
