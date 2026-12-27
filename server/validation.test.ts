import test from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeHtml,
  isValidEmail,
  isValidLinkedInUrl,
  isValidPhone,
  isValidSafeUrl,
  validateRegistrationInput,
  validateResumeFile,
} from './validation';

const baseValidInput = {
  full_name: 'Aarav Kulkarni',
  email: 'aarav.kulkarni@example.com',
  phone: '+91 98765 43210',
  dob: '1998-05-14',
  gender: 'Male',
  professional_title: 'Senior Full-Stack Web Developer',
  primary_skill: 'Full-Stack Web Development',
  additional_skills: 'PHP, MySQL, JavaScript, jQuery, REST APIs',
  experience: '3–5 years',
  education: 'Bachelor’s Degree',
  hourly_rate: '65.50',
  work_type: 'Remote',
  availability: 'Full-time (40 hrs/week)',
  portfolio_url: 'https://aaravkulkarni.dev',
  linkedin_url: 'https://www.linkedin.com/in/aaravkulkarni',
  biography: 'Experienced web engineer focused on accessible and secure business applications.',
  address: 'Bengaluru, Karnataka, India',
  terms: '1',
};

test('validates a complete valid freelancer registration', () => {
  const result = validateRegistrationInput(baseValidInput);
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
  assert.ok(result.data);
  assert.equal(result.data.hourly_rate, '65.50');
  assert.match(result.data.reference_id, /^FH-\d{4}-\d{4}$/);
});

test('rejects missing required fields with clear messages', () => {
  const result = validateRegistrationInput({});
  assert.equal(result.valid, false);
  assert.ok(result.errors.full_name);
  assert.ok(result.errors.email);
  assert.ok(result.errors.phone);
  assert.ok(result.errors.professional_title);
  assert.ok(result.errors.primary_skill);
  assert.ok(result.errors.hourly_rate);
  assert.ok(result.errors.terms);
});

test('validates email, phone, and URL security rules', () => {
  assert.equal(isValidEmail('user@example.com'), true);
  assert.equal(isValidEmail('bad-email'), false);
  assert.equal(isValidPhone('+1 (415) 555-0192'), true);
  assert.equal(isValidPhone('12345'), false);
  assert.equal(isValidSafeUrl('https://portfolio.example.com'), true);
  assert.equal(isValidSafeUrl('javascript:alert(1)'), false);
  assert.equal(isValidSafeUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isValidLinkedInUrl('https://www.linkedin.com/in/demo'), true);
  assert.equal(isValidLinkedInUrl('https://evil.com/in/demo'), false);
});

test('rejects out-of-range hourly rate and excessive biography length', () => {
  const result = validateRegistrationInput({
    ...baseValidInput,
    hourly_rate: '0',
    biography: 'A'.repeat(1001),
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.hourly_rate);
  assert.ok(result.errors.biography);
});

test('escapes HTML special characters safely', () => {
  assert.equal(
    escapeHtml('<script>alert("xss")</script>'),
    '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;',
  );
});

test('validates resume file extension, magic bytes, and size', () => {
  const validPdf = validateResumeFile({
    originalName: 'my-resume.pdf',
    mimeType: 'application/pdf',
    size: 1024,
    buffer: Buffer.from('%PDF-1.4 sample content'),
  });
  assert.equal(validPdf.valid, true);
  assert.equal(validPdf.extension, 'pdf');

  const disguisedExe = validateResumeFile({
    originalName: 'payload.pdf',
    mimeType: 'application/pdf',
    size: 1024,
    buffer: Buffer.from('<?php system($_GET["c"]); ?>'),
  });
  assert.equal(disguisedExe.valid, false);

  const oversized = validateResumeFile({
    originalName: 'huge.pdf',
    mimeType: 'application/pdf',
    size: 3 * 1024 * 1024,
    buffer: Buffer.from('%PDF-1.4'),
  });
  assert.equal(oversized.valid, false);
});
