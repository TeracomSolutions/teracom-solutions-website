// Password validation following NIST SP 800-63B-4 (July 2025).
// - Minimum 15 characters when password is the only factor
// - Minimum 8 characters when two-factor or a passkey is also required
// - Allow at least 64 characters (we allow more)
// - All printable characters and spaces allowed
// - NO composition rules (no "must contain a digit/symbol")
// - NO forced periodic change (only on evidence of compromise)
// - Paste and password managers allowed
// - Blocklist check against common/breached passwords plus context-specific values

import COMMON_PASSWORDS from './passwordBlocklist.js';

/**
 * Validate a password against NIST SP 800-63B-4 rules.
 * @param {string} password - The password to validate
 * @param {object} options
 * @param {boolean} options.hasSecondFactor - Whether two-factor or a passkey is also in use
 * @param {string} [options.email] - User's email (for context-specific blocklist)
 * @param {string} [options.name] - User's name (for context-specific blocklist)
 * @param {string} [options.siteName] - Site name (for context-specific blocklist)
 * @returns {{ valid: boolean, error: string | null }}
 */
export function validatePassword(password, options = {}) {
  const { hasSecondFactor = false, email = '', name = '', siteName = '' } = options;

  // Length checks
  const minLength = hasSecondFactor ? 8 : 15;
  if (password.length < minLength) {
    return { valid: false, error: `Use at least ${minLength} characters${hasSecondFactor ? '' : '; with two-factor or a passkey the minimum is 8'}.` };
  }

  // Maximum length: allow at least 64 (NIST says "at least 64")
  if (password.length > 128) {
    return { valid: false, error: 'That password is too long. Use 128 characters or fewer.' };
  }

  // Only printable ASCII and spaces allowed
  if (/[^ -~]/.test(password)) {
    return { valid: false, error: 'Use only printable characters and spaces.' };
  }

  // Blocklist check: common passwords (case-insensitive)
  const lower = password.toLowerCase();
  if (COMMON_PASSWORDS.has(lower)) {
    return { valid: false, error: 'That password is on a common-password blocklist. Choose something less common.' };
  }

  // Context-specific blocklist: site name
  if (siteName) {
    const siteLower = siteName.toLowerCase();
    if (lower.includes(siteLower)) {
      return { valid: false, error: 'Your password should not contain the site name.' };
    }
  }

  // Context-specific blocklist: user email (check full email and local part)
  if (email) {
    const emailLower = email.toLowerCase();
    const localPart = emailLower.split('@')[0];
    if (lower.includes(emailLower) || lower.includes(localPart)) {
      return { valid: false, error: 'Your password should not contain your email address.' };
    }
  }

  // Context-specific blocklist: user name
  if (name) {
    const nameLower = name.toLowerCase();
    if (lower.includes(nameLower)) {
      return { valid: false, error: 'Your password should not contain your name.' };
    }
  }

  return { valid: true, error: null };
}

/**
 * Check a password against the common-password blocklist only.
 * Useful for quick pre-checks.
 * @param {string} password
 * @returns {boolean} true if the password is on the blocklist
 */
export function isOnBlocklist(password) {
  return COMMON_PASSWORDS.has(password.toLowerCase());
}

/**
 * Get the minimum length requirement based on whether a second factor exists.
 * @param {boolean} hasSecondFactor
 * @returns {number}
 */
export function getMinLength(hasSecondFactor = false) {
  return hasSecondFactor ? 8 : 15;
}
