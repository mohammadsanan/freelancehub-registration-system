/**
 * FreelanceHub – Client-Side Form Validation (Vanilla JavaScript)
 * Works alongside jQuery UI helpers in js/jquery-functions.js and mirrors
 * all server-side rules enforced by process.php.
 */
(function (window) {
  'use strict';

  var MAX_BIO_LENGTH = 1000;
  var MAX_RESUME_BYTES = 2 * 1024 * 1024; // 2 MB
  var ALLOWED_RESUME_EXTENSIONS = ['pdf', 'doc', 'docx'];

  var EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
  var NAME_REGEX = /^[A-Za-z][A-Za-z\s'.-]*$/;
  var PHONE_CHARS_REGEX = /^[+\d()\s.-]+$/;
  var RATE_REGEX = /^\d+(\.\d{1,2})?$/;

  /**
   * Maps each field name to its form section number (1-4).
   */
  var FIELD_SECTIONS = {
    full_name: 1,
    email: 1,
    phone: 1,
    dob: 1,
    gender: 1,
    professional_title: 2,
    primary_skill: 2,
    additional_skills: 2,
    experience: 2,
    education: 2,
    hourly_rate: 3,
    work_type: 3,
    availability: 3,
    portfolio_url: 3,
    linkedin_url: 3,
    biography: 4,
    address: 4,
    resume: 4,
    terms: 4,
  };

  /**
   * Check whether a URL uses http/https and includes a valid hostname.
   */
  function isValidWebUrl(rawValue) {
    try {
      var parsed = new URL(rawValue);
      return (
        (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
        Boolean(parsed.hostname) &&
        parsed.hostname.indexOf('.') !== -1
      );
    } catch (err) {
      return false;
    }
  }

  /**
   * Check whether a URL belongs to linkedin.com.
   */
  function isValidLinkedInUrl(rawValue) {
    if (!isValidWebUrl(rawValue)) return false;
    try {
      var host = new URL(rawValue).hostname.toLowerCase();
      return host === 'linkedin.com' || host.slice(-13) === '.linkedin.com';
    } catch (err) {
      return false;
    }
  }

  /**
   * Format byte count into a human-readable string.
   */
  function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  /**
   * Validate a single field by name and return an error message or empty string.
   */
  function validateField(name, formEl) {
    var field = formEl.elements[name];
    if (!field) return '';

    var value = typeof field.value === 'string' ? field.value.trim() : '';

    switch (name) {
      case 'full_name':
        if (!value) return 'Full name is required.';
        if (value.length < 2 || value.length > 100) {
          return 'Full name must be between 2 and 100 characters.';
        }
        if (!NAME_REGEX.test(value)) {
          return 'Use letters, spaces, apostrophes, periods, or hyphens only.';
        }
        return '';

      case 'email':
        if (!value) return 'Email address is required.';
        if (value.length > 150 || !EMAIL_REGEX.test(value)) {
          return 'Please enter a valid email address (e.g., name@domain.com).';
        }
        return '';

      case 'phone': {
        if (!value) return 'Phone number is required.';
        var digits = value.replace(/\D/g, '');
        if (
          value.length < 7 ||
          value.length > 20 ||
          !PHONE_CHARS_REGEX.test(value) ||
          digits.length < 7 ||
          digits.length > 15
        ) {
          return 'Enter a valid phone number containing 7 to 15 digits.';
        }
        return '';
      }

      case 'dob': {
        if (!value) return '';
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
          return 'Please enter a valid date in YYYY-MM-DD format.';
        }
        var parts = value.split('-');
        var year = Number(parts[0]);
        var month = Number(parts[1]);
        var day = Number(parts[2]);
        var dobDate = new Date(Date.UTC(year, month - 1, day));
        var now = new Date();
        var validCalendar =
          dobDate.getUTCFullYear() === year &&
          dobDate.getUTCMonth() === month - 1 &&
          dobDate.getUTCDate() === day;
        if (!validCalendar || dobDate > now) {
          return 'Date of birth must be a valid date in the past.';
        }
        var age = now.getUTCFullYear() - year;
        var beforeBirthday =
          now.getUTCMonth() + 1 < month ||
          (now.getUTCMonth() + 1 === month && now.getUTCDate() < day);
        if (beforeBirthday) age -= 1;
        if (age < 16 || age > 100) {
          return 'Freelancers must be between 16 and 100 years old.';
        }
        return '';
      }

      case 'professional_title':
        if (!value) return 'Professional title is required.';
        if (value.length < 2 || value.length > 120) {
          return 'Professional title must be between 2 and 120 characters.';
        }
        return '';

      case 'primary_skill':
        if (!value) return 'Please select your primary skill.';
        return '';

      case 'additional_skills':
        if (value.length > 300) {
          return 'Additional skills must be 300 characters or fewer.';
        }
        return '';

      case 'hourly_rate': {
        if (!value) return 'Hourly rate is required.';
        if (!RATE_REGEX.test(value)) {
          return 'Enter a valid numeric rate with up to 2 decimal places.';
        }
        var rate = Number(value);
        if (!isFinite(rate) || rate < 1 || rate > 10000) {
          return 'Hourly rate must be between $1 and $10,000 per hour.';
        }
        return '';
      }

      case 'portfolio_url':
        if (!value) return '';
        if (value.length > 255 || !isValidWebUrl(value)) {
          return 'Enter a valid URL starting with http:// or https://.';
        }
        return '';

      case 'linkedin_url':
        if (!value) return '';
        if (value.length > 255 || !isValidLinkedInUrl(value)) {
          return 'Enter a valid LinkedIn URL (https://linkedin.com/in/...).';
        }
        return '';

      case 'biography':
        if (value.length > MAX_BIO_LENGTH) {
          return 'Professional biography cannot exceed ' + MAX_BIO_LENGTH + ' characters.';
        }
        return '';

      case 'address':
        if (value.length > 300) {
          return 'Address must be 300 characters or fewer.';
        }
        return '';

      case 'resume': {
        if (!field.files || field.files.length === 0) return '';
        var file = field.files[0];
        var dotIdx = file.name.lastIndexOf('.');
        var ext = dotIdx !== -1 ? file.name.slice(dotIdx + 1).toLowerCase() : '';
        if (ALLOWED_RESUME_EXTENSIONS.indexOf(ext) === -1) {
          return 'Invalid file type. Upload a PDF, DOC, or DOCX resume.';
        }
        if (file.size > MAX_RESUME_BYTES) {
          return 'File exceeds the 2 MB limit (' + formatFileSize(file.size) + ').';
        }
        return '';
      }

      case 'terms':
        if (!field.checked) {
          return 'Please accept the Terms and Conditions to continue.';
        }
        return '';

      default:
        return '';
    }
  }

  /**
   * Validate all fields belonging to a specific section (1-4).
   */
  function validateSection(sectionNumber, formEl) {
    var errors = {};
    Object.keys(FIELD_SECTIONS).forEach(function (fieldName) {
      if (FIELD_SECTIONS[fieldName] === sectionNumber) {
        var msg = validateField(fieldName, formEl);
        if (msg) errors[fieldName] = msg;
      }
    });
    return {
      valid: Object.keys(errors).length === 0,
      errors: errors,
    };
  }

  /**
   * Validate the entire registration form.
   */
  function validateAll(formEl) {
    var errors = {};
    var firstInvalidSection = null;
    var firstInvalidField = null;

    Object.keys(FIELD_SECTIONS).forEach(function (fieldName) {
      var msg = validateField(fieldName, formEl);
      if (msg) {
        errors[fieldName] = msg;
        var sec = FIELD_SECTIONS[fieldName];
        if (firstInvalidSection === null || sec < firstInvalidSection) {
          firstInvalidSection = sec;
          firstInvalidField = fieldName;
        }
      }
    });

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors,
      firstInvalidSection: firstInvalidSection,
      firstInvalidField: firstInvalidField,
    };
  }

  window.FreelanceValidation = {
    MAX_BIO_LENGTH: MAX_BIO_LENGTH,
    MAX_RESUME_BYTES: MAX_RESUME_BYTES,
    FIELD_SECTIONS: FIELD_SECTIONS,
    formatFileSize: formatFileSize,
    validateField: validateField,
    validateSection: validateSection,
    validateAll: validateAll,
  };
})(window);
