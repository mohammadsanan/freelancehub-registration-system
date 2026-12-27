import crypto from 'node:crypto';
import path from 'node:path';

export interface FreelancerFormInput {
  full_name?: string;
  email?: string;
  phone?: string;
  dob?: string;
  gender?: string;
  professional_title?: string;
  primary_skill?: string;
  additional_skills?: string;
  experience?: string;
  education?: string;
  hourly_rate?: string;
  work_type?: string;
  availability?: string;
  portfolio_url?: string;
  linkedin_url?: string;
  biography?: string;
  address?: string;
  terms?: string;
}

export interface UploadedResumeInput {
  originalName: string;
  mimeType: string;
  size: number;
  buffer: Buffer;
}

export interface SanitizedResume {
  originalName: string;
  storedName: string;
  extension: string;
  sizeBytes: number;
  formattedSize: string;
}

export interface ValidatedFreelancer {
  full_name: string;
  email: string;
  phone: string;
  dob: string;
  gender: string;
  professional_title: string;
  primary_skill: string;
  additional_skills: string;
  experience: string;
  education: string;
  hourly_rate: string;
  hourly_rate_numeric: number;
  work_type: string;
  availability: string;
  portfolio_url: string;
  linkedin_url: string;
  biography: string;
  address: string;
  resume: SanitizedResume | null;
  reference_id: string;
  registered_at: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  old: Record<string, string>;
  data: ValidatedFreelancer | null;
}

export const ALLOWED_GENDERS = [
  'Male',
  'Female',
  'Non-binary',
  'Prefer not to say',
];

export const ALLOWED_PRIMARY_SKILLS = [
  'Full-Stack Web Development',
  'Frontend Development',
  'Backend Development',
  'UI/UX Design',
  'Mobile App Development',
  'Data Science & Analytics',
  'Cloud & DevOps Engineering',
  'Cybersecurity',
  'Graphic & Brand Design',
  'Technical Writing',
  'Digital Marketing & SEO',
  'Video Production & Motion',
];

export const ALLOWED_EXPERIENCE = [
  'Less than 1 year',
  '1–2 years',
  '3–5 years',
  '6–9 years',
  '10+ years',
];

export const ALLOWED_EDUCATION = [
  'High School Diploma',
  'Associate Degree',
  'Bachelor’s Degree',
  'Master’s Degree',
  'PhD / Doctorate',
  'Professional Certification / Self-taught',
];

export const ALLOWED_WORK_TYPES = ['Remote', 'On-site', 'Hybrid'];

export const ALLOWED_AVAILABILITY = [
  'Full-time (40 hrs/week)',
  'Part-time (20 hrs/week)',
  'Contract / Project-based',
  'Weekends & Evenings',
  'Available Immediately',
];

export const MAX_BIO_LENGTH = 1000;
export const MAX_RESUME_BYTES = 2 * 1024 * 1024; // 2 MB
export const ALLOWED_RESUME_EXTENSIONS = ['pdf', 'doc', 'docx'] as const;

export function escapeHtml(value: unknown): string {
  const str = String(value ?? '');
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export function cleanText(value: unknown): string {
  if (typeof value !== 'string') {
    return '';
  }
  // Remove null bytes and trim outer whitespace
  return value.replaceAll('\0', '').trim();
}

export function isValidEmail(email: string): boolean {
  if (email.length === 0 || email.length > 150) return false;
  return /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email);
}

export function isValidPhone(phone: string): boolean {
  if (phone.length < 7 || phone.length > 20) return false;
  if (!/^[+\d()\s.-]+$/.test(phone)) return false;
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function isValidSafeUrl(rawUrl: string): boolean {
  if (rawUrl.length === 0 || rawUrl.length > 255) return false;
  try {
    const parsed = new URL(rawUrl);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      Boolean(parsed.hostname) &&
      parsed.hostname.includes('.')
    );
  } catch {
    return false;
  }
}

export function isValidLinkedInUrl(rawUrl: string): boolean {
  if (!isValidSafeUrl(rawUrl)) return false;
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    return host === 'linkedin.com' || host.endsWith('.linkedin.com');
  } catch {
    return false;
  }
}

export function sanitizeSafeHref(rawUrl: string): string {
  if (!isValidSafeUrl(rawUrl)) return '';
  return escapeHtml(rawUrl);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function detectResumeSignature(buffer: Buffer, ext: string): boolean {
  if (buffer.length < 4) return false;
  if (ext === 'pdf') {
    return (
      buffer[0] === 0x25 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x44 &&
      buffer[3] === 0x46
    ); // %PDF
  }
  if (ext === 'docx') {
    return buffer[0] === 0x50 && buffer[1] === 0x4b; // PK zip container
  }
  if (ext === 'doc') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0xd0 &&
      buffer[1] === 0xcf &&
      buffer[2] === 0x11 &&
      buffer[3] === 0xe0
    ); // OLE2 Compound File
  }
  return false;
}

export function generateSafeResumeFilename(ext: string): string {
  const safeExt = ext.toLowerCase().replace(/[^a-z0-9]/g, '');
  const stamp = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  const token = crypto.randomBytes(8).toString('hex');
  return `resume_${stamp}_${token}.${safeExt}`;
}

export function validateResumeFile(
  file: UploadedResumeInput | null | undefined,
): { valid: boolean; error: string | null; extension: string; displayName: string } {
  if (!file || file.size === 0) {
    return { valid: true, error: null, extension: '', displayName: '' };
  }

  const baseName = path.basename(file.originalName.replaceAll('\0', '')).trim();
  const ext = path.extname(baseName).slice(1).toLowerCase();

  if (!(ALLOWED_RESUME_EXTENSIONS as readonly string[]).includes(ext)) {
    return {
      valid: false,
      error: 'Invalid resume format. Please upload a PDF, DOC, or DOCX file.',
      extension: '',
      displayName: baseName,
    };
  }

  if (file.size > MAX_RESUME_BYTES) {
    return {
      valid: false,
      error: 'Resume file is too large. Maximum allowed size is 2 MB.',
      extension: '',
      displayName: baseName,
    };
  }

  const allowedMimes = new Set([
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/octet-stream',
  ]);
  if (file.mimeType && !allowedMimes.has(file.mimeType.toLowerCase())) {
    return {
      valid: false,
      error: 'Resume MIME type is not permitted. Upload a valid PDF, DOC, or DOCX document.',
      extension: '',
      displayName: baseName,
    };
  }

  if (!detectResumeSignature(file.buffer, ext)) {
    return {
      valid: false,
      error: 'The uploaded file content does not match a valid PDF, DOC, or DOCX document.',
      extension: '',
      displayName: baseName,
    };
  }

  return {
    valid: true,
    error: null,
    extension: ext,
    displayName: baseName.slice(0, 120),
  };
}

export function validateRegistrationInput(
  raw: FreelancerFormInput,
  resumeFile?: UploadedResumeInput | null,
): ValidationResult {
  const fullName = cleanText(raw.full_name);
  const email = cleanText(raw.email);
  const phone = cleanText(raw.phone);
  const dob = cleanText(raw.dob);
  const gender = cleanText(raw.gender);
  const professionalTitle = cleanText(raw.professional_title);
  const primarySkill = cleanText(raw.primary_skill);
  const additionalSkills = cleanText(raw.additional_skills);
  const experience = cleanText(raw.experience);
  const education = cleanText(raw.education);
  const hourlyRateRaw = cleanText(raw.hourly_rate);
  const workType = cleanText(raw.work_type);
  const availability = cleanText(raw.availability);
  const portfolioUrl = cleanText(raw.portfolio_url);
  const linkedinUrl = cleanText(raw.linkedin_url);
  const biography = cleanText(raw.biography);
  const address = cleanText(raw.address);
  const termsRaw = cleanText(raw.terms).toLowerCase();

  const old: Record<string, string> = {
    full_name: fullName,
    email,
    phone,
    dob,
    gender,
    professional_title: professionalTitle,
    primary_skill: primarySkill,
    additional_skills: additionalSkills,
    experience,
    education,
    hourly_rate: hourlyRateRaw,
    work_type: workType,
    availability,
    portfolio_url: portfolioUrl,
    linkedin_url: linkedinUrl,
    biography,
    address,
    terms: termsRaw ? '1' : '',
  };

  const errors: Record<string, string> = {};

  // Section 1: Personal Information
  if (!fullName) {
    errors.full_name = 'Full name is required.';
  } else if (fullName.length < 2 || fullName.length > 100) {
    errors.full_name = 'Full name must be between 2 and 100 characters.';
  } else if (!/^[A-Za-z][A-Za-z\s'.-]*$/.test(fullName)) {
    errors.full_name = 'Full name may only contain letters, spaces, apostrophes, periods, and hyphens.';
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Please enter a valid email address (for example, name@domain.com).';
  }

  if (!phone) {
    errors.phone = 'Phone number is required.';
  } else if (!isValidPhone(phone)) {
    errors.phone = 'Please enter a valid phone number containing 7 to 15 digits.';
  }

  if (dob) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
      errors.dob = 'Date of birth must be in YYYY-MM-DD format.';
    } else {
      const parsedDate = new Date(`${dob}T00:00:00Z`);
      const now = new Date();
      const [y, m, d] = dob.split('-').map(Number);
      const validCalendar =
        !Number.isNaN(parsedDate.getTime()) &&
        parsedDate.getUTCFullYear() === y &&
        parsedDate.getUTCMonth() + 1 === m &&
        parsedDate.getUTCDate() === d;
      if (!validCalendar || parsedDate > now) {
        errors.dob = 'Please enter a valid date of birth in the past.';
      } else {
        let age = now.getUTCFullYear() - y;
        const beforeBirthday =
          now.getUTCMonth() + 1 < m ||
          (now.getUTCMonth() + 1 === m && now.getUTCDate() < d);
        if (beforeBirthday) age -= 1;
        if (age < 16 || age > 100) {
          errors.dob = 'Age must be between 16 and 100 years.';
        }
      }
    }
  }

  if (gender && !ALLOWED_GENDERS.includes(gender)) {
    errors.gender = 'Please choose a valid gender option.';
  }

  // Section 2: Professional Information
  if (!professionalTitle) {
    errors.professional_title = 'Professional title is required.';
  } else if (professionalTitle.length < 2 || professionalTitle.length > 120) {
    errors.professional_title = 'Professional title must be between 2 and 120 characters.';
  }

  if (!primarySkill) {
    errors.primary_skill = 'Please select a primary skill.';
  } else if (!ALLOWED_PRIMARY_SKILLS.includes(primarySkill)) {
    errors.primary_skill = 'Please select a valid primary skill from the list.';
  }

  if (additionalSkills.length > 300) {
    errors.additional_skills = 'Additional skills must be 300 characters or fewer.';
  }

  if (experience && !ALLOWED_EXPERIENCE.includes(experience)) {
    errors.experience = 'Please select a valid experience range.';
  }

  if (education && !ALLOWED_EDUCATION.includes(education)) {
    errors.education = 'Please select a valid education qualification.';
  }

  // Section 3: Work Information
  let hourlyRateNumeric = 0;
  if (!hourlyRateRaw) {
    errors.hourly_rate = 'Hourly rate is required.';
  } else if (!/^\d+(\.\d{1,2})?$/.test(hourlyRateRaw)) {
    errors.hourly_rate = 'Hourly rate must be a positive number with up to 2 decimal places.';
  } else {
    hourlyRateNumeric = Number(hourlyRateRaw);
    if (!Number.isFinite(hourlyRateNumeric) || hourlyRateNumeric < 1 || hourlyRateNumeric > 10000) {
      errors.hourly_rate = 'Hourly rate must be between $1 and $10,000 per hour.';
    }
  }

  const normalizedWorkType = workType || 'Remote';
  if (!ALLOWED_WORK_TYPES.includes(normalizedWorkType)) {
    errors.work_type = 'Please select Remote, On-site, or Hybrid.';
  }

  if (availability && !ALLOWED_AVAILABILITY.includes(availability)) {
    errors.availability = 'Please select a valid availability option.';
  }

  if (portfolioUrl && !isValidSafeUrl(portfolioUrl)) {
    errors.portfolio_url = 'Portfolio URL must start with http:// or https:// and be a valid web address.';
  }

  if (linkedinUrl && !isValidLinkedInUrl(linkedinUrl)) {
    errors.linkedin_url = 'LinkedIn URL must be a valid https://linkedin.com profile address.';
  }

  // Section 4: Additional Information
  if (biography.length > MAX_BIO_LENGTH) {
    errors.biography = `Professional biography cannot exceed ${MAX_BIO_LENGTH} characters.`;
  }

  if (address.length > 300) {
    errors.address = 'Address must be 300 characters or fewer.';
  }

  const termsAccepted = ['1', 'on', 'yes', 'true'].includes(termsRaw);
  if (!termsAccepted) {
    errors.terms = 'You must agree to the Terms and Conditions before submitting.';
  }

  // Resume upload validation
  let sanitizedResume: SanitizedResume | null = null;
  if (resumeFile && resumeFile.size > 0) {
    const resumeCheck = validateResumeFile(resumeFile);
    if (!resumeCheck.valid && resumeCheck.error) {
      errors.resume = resumeCheck.error;
    } else if (resumeCheck.valid && resumeCheck.extension) {
      sanitizedResume = {
        originalName: resumeCheck.displayName,
        storedName: generateSafeResumeFilename(resumeCheck.extension),
        extension: resumeCheck.extension.toUpperCase(),
        sizeBytes: resumeFile.size,
        formattedSize: formatBytes(resumeFile.size),
      };
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, old, data: null };
  }

  const year = new Date().getFullYear();
  const refDigits = String(crypto.randomInt(1000, 9999));

  return {
    valid: true,
    errors: {},
    old,
    data: {
      full_name: fullName,
      email,
      phone,
      dob,
      gender,
      professional_title: professionalTitle,
      primary_skill: primarySkill,
      additional_skills: additionalSkills,
      experience,
      education,
      hourly_rate: hourlyRateNumeric.toFixed(2),
      hourly_rate_numeric: hourlyRateNumeric,
      work_type: normalizedWorkType,
      availability,
      portfolio_url: portfolioUrl,
      linkedin_url: linkedinUrl,
      biography,
      address,
      resume: sanitizedResume,
      reference_id: `FH-${year}-${refDigits}`,
      registered_at: new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    },
  };
}
