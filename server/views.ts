import {
  ALLOWED_AVAILABILITY,
  ALLOWED_EDUCATION,
  ALLOWED_EXPERIENCE,
  ALLOWED_GENDERS,
  ALLOWED_PRIMARY_SKILLS,
  escapeHtml,
  sanitizeSafeHref,
  type ValidatedFreelancer,
} from './validation.ts';

function oldVal(old: Record<string, string>, key: string, fallback = ''): string {
  return typeof old[key] === 'string' ? old[key] : fallback;
}

function errVal(errors: Record<string, string>, key: string): string {
  return typeof errors[key] === 'string' ? errors[key] : '';
}

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const chars = parts.map((p) => p[0]?.toUpperCase() ?? '').join('').slice(0, 2);
  return chars || 'FH';
}

function formatDob(dob: string): string {
  if (!dob) return 'Not provided';
  const parsed = new Date(`${dob}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return dob;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function renderIndexPage(options: {
  csrfToken: string;
  errors?: Record<string, string>;
  old?: Record<string, string>;
}): string {
  const { csrfToken, errors = {}, old = {} } = options;
  const selectedWorkType = ['Remote', 'On-site', 'Hybrid'].includes(oldVal(old, 'work_type'))
    ? oldVal(old, 'work_type')
    : 'Remote';
  const termsChecked = oldVal(old, 'terms') === '1';

  const errorItems = Object.values(errors)
    .map((msg) => `<li>${escapeHtml(msg)}</li>`)
    .join('\n                ');

  const serverErrorBanner =
    Object.keys(errors).length > 0
      ? `
        <div id="serverErrorBanner" class="alert-banner" role="alert">
          <svg class="alert-banner-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <div>
            <p class="alert-banner-title">Please review the highlighted fields before continuing.</p>
            <ul class="alert-banner-list">
              ${errorItems}
            </ul>
          </div>
        </div>`
      : '';

  const renderOptions = (items: string[], selected: string) =>
    items
      .map(
        (item) =>
          `<option value="${escapeHtml(item)}"${selected === item ? ' selected' : ''}>${escapeHtml(item)}</option>`,
      )
      .join('\n                  ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FreelanceHub – Freelancer Registration System</title>
  <meta name="description" content="Register your independent freelancer profile with FreelanceHub. Complete personal, professional, and work details with secure server-side verification.">
  <link rel="icon" type="image/svg+xml" href="images/favicon.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <a href="#registrationSheet" class="skip-link">Skip to registration form</a>

  <header class="site-header">
    <div class="header-inner">
      <a href="index.php" class="brand-mark">Freelance<span>Hub</span></a>

      <nav class="site-nav" aria-label="Primary navigation">
        <a href="#registrationSheet" class="nav-link is-active js-jump-form">Registration</a>
        <a href="#requirements" class="nav-link">Requirements</a>
        <a href="#security" class="nav-link">Privacy &amp; Security</a>
      </nav>

      <div class="header-action">
        <a href="#registrationSheet" class="btn btn-primary btn-sm js-jump-form">Create Profile</a>
      </div>
    </div>
  </header>

  <main class="page-main">
    <div class="workspace-grid">
      <aside class="editorial-rail" aria-label="Registration steps">
        <div class="rail-visual">
          <img src="images/workspace-hero.jpg" alt="Minimalist independent developer workspace with laptop and notebook" loading="eager">
        </div>

        <div class="rail-body">
          <h2 class="rail-title">Build your independent profile</h2>
          <p class="rail-subtitle">Complete all four sections to publish your verified freelancer profile and start receiving client inquiries.</p>

          <div class="rail-progress">
            <div class="rail-progress-meta">
              <span>Profile completion</span>
              <span class="rail-progress-value" id="overallProgressText">0 of 7 required</span>
            </div>
            <div class="progress-track" aria-hidden="true">
              <div class="progress-fill" id="overallProgressFill"></div>
            </div>
          </div>

          <ol class="stepper-list" aria-label="Form sections">
            <li>
              <button type="button" class="stepper-btn is-active" data-step="1" aria-current="step">
                <span class="stepper-index">01</span>
                <span class="stepper-text">
                  <span class="stepper-label">Personal Information</span>
                  <span class="stepper-meta" data-default-label="Identity &amp; contact">Identity &amp; contact</span>
                </span>
              </button>
            </li>
            <li>
              <button type="button" class="stepper-btn" data-step="2" aria-current="false">
                <span class="stepper-index">02</span>
                <span class="stepper-text">
                  <span class="stepper-label">Professional Details</span>
                  <span class="stepper-meta" data-default-label="Title, skills &amp; education">Title, skills &amp; education</span>
                </span>
              </button>
            </li>
            <li>
              <button type="button" class="stepper-btn" data-step="3" aria-current="false">
                <span class="stepper-index">03</span>
                <span class="stepper-text">
                  <span class="stepper-label">Work Preferences</span>
                  <span class="stepper-meta" data-default-label="Rate, schedule &amp; links">Rate, schedule &amp; links</span>
                </span>
              </button>
            </li>
            <li>
              <button type="button" class="stepper-btn" data-step="4" aria-current="false">
                <span class="stepper-index">04</span>
                <span class="stepper-text">
                  <span class="stepper-label">Additional Details</span>
                  <span class="stepper-meta" data-default-label="Bio, resume &amp; terms">Bio, resume &amp; terms</span>
                </span>
              </button>
            </li>
          </ol>

          <p class="rail-note">
            <strong>Secure processing:</strong> Every submission is validated on both your browser and the PHP server before saving to your session.
          </p>
        </div>
      </aside>

      <section id="registrationSheet" class="form-sheet" aria-labelledby="formMainTitle">
        <div class="form-sheet-header">
          <div class="form-heading-group">
            <p class="form-kicker">Online Freelancer Profile Registration</p>
            <h1 id="formMainTitle" class="form-title">Freelancer Registration</h1>
          </div>

          <div class="view-mode-switch" role="group" aria-label="Form display mode">
            <button type="button" class="mode-btn is-active" data-mode="steps" aria-pressed="true">Step-by-step</button>
            <button type="button" class="mode-btn" data-mode="all" aria-pressed="false">Show all</button>
          </div>
        </div>

        ${serverErrorBanner}

        <div id="clientErrorBanner" class="alert-banner" role="alert" style="display: none;">
          <svg class="alert-banner-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <div>
            <p class="alert-banner-title">Some required details need your attention.</p>
            <ul id="clientErrorList" class="alert-banner-list"></ul>
          </div>
        </div>

        <form
          id="freelancerForm"
          class="registration-form"
          method="POST"
          action="process.php"
          enctype="multipart/form-data"
          novalidate
        >
          <input type="hidden" name="csrf_token" value="${escapeHtml(csrfToken)}">

          <!-- SECTION 1: PERSONAL INFORMATION -->
          <section class="form-section" data-section="1" aria-labelledby="sec1Title">
            <div class="section-header">
              <div>
                <div class="section-title-row">
                  <span class="section-number">01</span>
                  <h2 id="sec1Title" class="section-title">Personal Information</h2>
                </div>
                <p class="section-desc">Enter your legal name and reliable contact information.</p>
              </div>
              <span class="section-req-hint"><span>*</span> Required</span>
            </div>

            <div class="field-grid">
              <div class="field-group is-full${errVal(errors, 'full_name') ? ' is-invalid' : ''}" data-field-group="full_name">
                <label class="field-label" for="full_name">Full Name <span class="req-star" aria-hidden="true">*</span></label>
                <input
                  type="text"
                  id="full_name"
                  name="full_name"
                  class="form-control"
                  placeholder="e.g., Priya Sharma"
                  value="${escapeHtml(oldVal(old, 'full_name'))}"
                  maxlength="100"
                  autocomplete="name"
                  aria-describedby="error-full_name"
                  required
                >
                <span class="field-error${errVal(errors, 'full_name') ? ' is-visible' : ''}" id="error-full_name" role="alert">${escapeHtml(errVal(errors, 'full_name'))}</span>
              </div>

              <div class="field-group${errVal(errors, 'email') ? ' is-invalid' : ''}" data-field-group="email">
                <label class="field-label" for="email">Email Address <span class="req-star" aria-hidden="true">*</span></label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  class="form-control"
                  placeholder="you@domain.com"
                  value="${escapeHtml(oldVal(old, 'email'))}"
                  maxlength="150"
                  autocomplete="email"
                  aria-describedby="error-email"
                  required
                >
                <span class="field-error${errVal(errors, 'email') ? ' is-visible' : ''}" id="error-email" role="alert">${escapeHtml(errVal(errors, 'email'))}</span>
              </div>

              <div class="field-group${errVal(errors, 'phone') ? ' is-invalid' : ''}" data-field-group="phone">
                <label class="field-label" for="phone">Phone Number <span class="req-star" aria-hidden="true">*</span></label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  class="form-control"
                  placeholder="+91 98765 43210"
                  value="${escapeHtml(oldVal(old, 'phone'))}"
                  maxlength="20"
                  autocomplete="tel"
                  aria-describedby="error-phone"
                  required
                >
                <span class="field-error${errVal(errors, 'phone') ? ' is-visible' : ''}" id="error-phone" role="alert">${escapeHtml(errVal(errors, 'phone'))}</span>
              </div>

              <div class="field-group${errVal(errors, 'dob') ? ' is-invalid' : ''}" data-field-group="dob">
                <label class="field-label" for="dob">Date of Birth <span class="optional-note">Optional</span></label>
                <input
                  type="date"
                  id="dob"
                  name="dob"
                  class="form-control"
                  value="${escapeHtml(oldVal(old, 'dob'))}"
                  aria-describedby="error-dob"
                >
                <span class="field-error${errVal(errors, 'dob') ? ' is-visible' : ''}" id="error-dob" role="alert">${escapeHtml(errVal(errors, 'dob'))}</span>
              </div>

              <div class="field-group${errVal(errors, 'gender') ? ' is-invalid' : ''}" data-field-group="gender">
                <label class="field-label" for="gender">Gender <span class="optional-note">Optional</span></label>
                <select id="gender" name="gender" class="form-control" aria-describedby="error-gender">
                  <option value="">Select gender</option>
                  ${renderOptions(ALLOWED_GENDERS, oldVal(old, 'gender'))}
                </select>
                <span class="field-error${errVal(errors, 'gender') ? ' is-visible' : ''}" id="error-gender" role="alert">${escapeHtml(errVal(errors, 'gender'))}</span>
              </div>
            </div>

            <div class="section-nav-bar">
              <span></span>
              <button type="button" class="btn btn-navy js-next-step" data-current-step="1">
                Continue to Professional
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
              </button>
            </div>
          </section>

          <!-- SECTION 2: PROFESSIONAL INFORMATION -->
          <section class="form-section" data-section="2" aria-labelledby="sec2Title">
            <div class="section-header">
              <div>
                <div class="section-title-row">
                  <span class="section-number">02</span>
                  <h2 id="sec2Title" class="section-title">Professional Information</h2>
                </div>
                <p class="section-desc">Highlight your core expertise, background, and qualifications.</p>
              </div>
              <span class="section-req-hint"><span>*</span> Required</span>
            </div>

            <div class="field-grid">
              <div class="field-group is-full${errVal(errors, 'professional_title') ? ' is-invalid' : ''}" data-field-group="professional_title">
                <label class="field-label" for="professional_title">Professional Title <span class="req-star" aria-hidden="true">*</span></label>
                <input
                  type="text"
                  id="professional_title"
                  name="professional_title"
                  class="form-control"
                  placeholder="e.g., Full-Stack Web Developer &amp; UI Designer"
                  value="${escapeHtml(oldVal(old, 'professional_title'))}"
                  maxlength="120"
                  aria-describedby="error-professional_title"
                  required
                >
                <span class="field-error${errVal(errors, 'professional_title') ? ' is-visible' : ''}" id="error-professional_title" role="alert">${escapeHtml(errVal(errors, 'professional_title'))}</span>
              </div>

              <div class="field-group${errVal(errors, 'primary_skill') ? ' is-invalid' : ''}" data-field-group="primary_skill">
                <label class="field-label" for="primary_skill">Primary Skill <span class="req-star" aria-hidden="true">*</span></label>
                <select id="primary_skill" name="primary_skill" class="form-control" aria-describedby="error-primary_skill" required>
                  <option value="">Choose your main discipline</option>
                  ${renderOptions(ALLOWED_PRIMARY_SKILLS, oldVal(old, 'primary_skill'))}
                </select>
                <span class="field-error${errVal(errors, 'primary_skill') ? ' is-visible' : ''}" id="error-primary_skill" role="alert">${escapeHtml(errVal(errors, 'primary_skill'))}</span>
              </div>

              <div class="field-group${errVal(errors, 'experience') ? ' is-invalid' : ''}" data-field-group="experience">
                <label class="field-label" for="experience">Years of Experience <span class="optional-note">Optional</span></label>
                <select id="experience" name="experience" class="form-control" aria-describedby="error-experience">
                  <option value="">Select experience level</option>
                  ${renderOptions(ALLOWED_EXPERIENCE, oldVal(old, 'experience'))}
                </select>
                <span class="field-error${errVal(errors, 'experience') ? ' is-visible' : ''}" id="error-experience" role="alert">${escapeHtml(errVal(errors, 'experience'))}</span>
              </div>

              <div class="field-group is-full${errVal(errors, 'additional_skills') ? ' is-invalid' : ''}" data-field-group="additional_skills">
                <label class="field-label" for="additional_skills">Additional Skills <span class="optional-note">Optional</span></label>
                <input
                  type="text"
                  id="additional_skills"
                  name="additional_skills"
                  class="form-control"
                  placeholder="Comma-separated, e.g., PHP, MySQL, JavaScript, jQuery, Figma"
                  value="${escapeHtml(oldVal(old, 'additional_skills'))}"
                  maxlength="300"
                  aria-describedby="hint-additional_skills error-additional_skills"
                >
                <span class="field-hint" id="hint-additional_skills">List up to 10 secondary tools, languages, or frameworks.</span>
                <span class="field-error${errVal(errors, 'additional_skills') ? ' is-visible' : ''}" id="error-additional_skills" role="alert">${escapeHtml(errVal(errors, 'additional_skills'))}</span>
              </div>

              <div class="field-group is-full${errVal(errors, 'education') ? ' is-invalid' : ''}" data-field-group="education">
                <label class="field-label" for="education">Highest Education Qualification <span class="optional-note">Optional</span></label>
                <select id="education" name="education" class="form-control" aria-describedby="error-education">
                  <option value="">Select highest qualification</option>
                  ${renderOptions(ALLOWED_EDUCATION, oldVal(old, 'education'))}
                </select>
                <span class="field-error${errVal(errors, 'education') ? ' is-visible' : ''}" id="error-education" role="alert">${escapeHtml(errVal(errors, 'education'))}</span>
              </div>
            </div>

            <div class="section-nav-bar">
              <button type="button" class="btn btn-secondary js-prev-step" data-current-step="2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
                Back
              </button>
              <button type="button" class="btn btn-navy js-next-step" data-current-step="2">
                Continue to Work
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
              </button>
            </div>
          </section>

          <!-- SECTION 3: WORK INFORMATION -->
          <section class="form-section" data-section="3" aria-labelledby="sec3Title">
            <div class="section-header">
              <div>
                <div class="section-title-row">
                  <span class="section-number">03</span>
                  <h2 id="sec3Title" class="section-title">Work Information</h2>
                </div>
                <p class="section-desc">Set your hourly rate, preferred collaboration mode, and public profiles.</p>
              </div>
              <span class="section-req-hint"><span>*</span> Required</span>
            </div>

            <div class="field-grid">
              <div class="field-group${errVal(errors, 'hourly_rate') ? ' is-invalid' : ''}" data-field-group="hourly_rate">
                <label class="field-label" for="hourly_rate">Hourly Rate (USD) <span class="req-star" aria-hidden="true">*</span></label>
                <div class="input-affix">
                  <span class="input-prefix" aria-hidden="true">$</span>
                  <input
                    type="number"
                    id="hourly_rate"
                    name="hourly_rate"
                    class="form-control has-prefix"
                    placeholder="55.00"
                    value="${escapeHtml(oldVal(old, 'hourly_rate'))}"
                    min="1"
                    max="10000"
                    step="0.01"
                    aria-describedby="hint-hourly_rate error-hourly_rate"
                    required
                  >
                  <span class="input-suffix" aria-hidden="true">/hr</span>
                </div>
                <span class="field-hint" id="hint-hourly_rate">Range: $1.00 to $10,000.00 per hour.</span>
                <span class="field-error${errVal(errors, 'hourly_rate') ? ' is-visible' : ''}" id="error-hourly_rate" role="alert">${escapeHtml(errVal(errors, 'hourly_rate'))}</span>
              </div>

              <div class="field-group${errVal(errors, 'availability') ? ' is-invalid' : ''}" data-field-group="availability">
                <label class="field-label" for="availability">Availability <span class="optional-note">Optional</span></label>
                <select id="availability" name="availability" class="form-control" aria-describedby="error-availability">
                  <option value="">Select availability</option>
                  ${renderOptions(ALLOWED_AVAILABILITY, oldVal(old, 'availability'))}
                </select>
                <span class="field-error${errVal(errors, 'availability') ? ' is-visible' : ''}" id="error-availability" role="alert">${escapeHtml(errVal(errors, 'availability'))}</span>
              </div>

              <div class="field-group is-full${errVal(errors, 'work_type') ? ' is-invalid' : ''}" data-field-group="work_type">
                <span class="field-label" id="workTypeLabel">Preferred Work Type</span>
                <div class="radio-tile-group" role="radiogroup" aria-labelledby="workTypeLabel">
                  <label class="radio-tile${selectedWorkType === 'Remote' ? ' is-selected' : ''}">
                    <input type="radio" name="work_type" value="Remote"${selectedWorkType === 'Remote' ? ' checked' : ''}>
                    <span class="radio-tile-title">Remote</span>
                    <span class="radio-tile-desc">Work from anywhere</span>
                  </label>
                  <label class="radio-tile${selectedWorkType === 'On-site' ? ' is-selected' : ''}">
                    <input type="radio" name="work_type" value="On-site"${selectedWorkType === 'On-site' ? ' checked' : ''}>
                    <span class="radio-tile-title">On-site</span>
                    <span class="radio-tile-desc">At client office</span>
                  </label>
                  <label class="radio-tile${selectedWorkType === 'Hybrid' ? ' is-selected' : ''}">
                    <input type="radio" name="work_type" value="Hybrid"${selectedWorkType === 'Hybrid' ? ' checked' : ''}>
                    <span class="radio-tile-title">Hybrid</span>
                    <span class="radio-tile-desc">Mix of both</span>
                  </label>
                </div>
                <span class="field-error${errVal(errors, 'work_type') ? ' is-visible' : ''}" id="error-work_type" role="alert">${escapeHtml(errVal(errors, 'work_type'))}</span>
              </div>

              <div class="field-group${errVal(errors, 'portfolio_url') ? ' is-invalid' : ''}" data-field-group="portfolio_url">
                <label class="field-label" for="portfolio_url">Portfolio Website URL <span class="optional-note">Optional</span></label>
                <input
                  type="url"
                  id="portfolio_url"
                  name="portfolio_url"
                  class="form-control"
                  placeholder="https://yourportfolio.com"
                  value="${escapeHtml(oldVal(old, 'portfolio_url'))}"
                  maxlength="255"
                  aria-describedby="error-portfolio_url"
                >
                <span class="field-error${errVal(errors, 'portfolio_url') ? ' is-visible' : ''}" id="error-portfolio_url" role="alert">${escapeHtml(errVal(errors, 'portfolio_url'))}</span>
              </div>

              <div class="field-group${errVal(errors, 'linkedin_url') ? ' is-invalid' : ''}" data-field-group="linkedin_url">
                <label class="field-label" for="linkedin_url">LinkedIn Profile URL <span class="optional-note">Optional</span></label>
                <input
                  type="url"
                  id="linkedin_url"
                  name="linkedin_url"
                  class="form-control"
                  placeholder="https://www.linkedin.com/in/username"
                  value="${escapeHtml(oldVal(old, 'linkedin_url'))}"
                  maxlength="255"
                  aria-describedby="error-linkedin_url"
                >
                <span class="field-error${errVal(errors, 'linkedin_url') ? ' is-visible' : ''}" id="error-linkedin_url" role="alert">${escapeHtml(errVal(errors, 'linkedin_url'))}</span>
              </div>
            </div>

            <div class="section-nav-bar">
              <button type="button" class="btn btn-secondary js-prev-step" data-current-step="3">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
                Back
              </button>
              <button type="button" class="btn btn-navy js-next-step" data-current-step="3">
                Continue to Additional Details
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
              </button>
            </div>
          </section>

          <!-- SECTION 4: ADDITIONAL INFORMATION -->
          <section class="form-section" data-section="4" aria-labelledby="sec4Title">
            <div class="section-header">
              <div>
                <div class="section-title-row">
                  <span class="section-number">04</span>
                  <h2 id="sec4Title" class="section-title">Additional Information</h2>
                </div>
                <p class="section-desc">Add a short biography, mailing address, optional resume, and accept terms.</p>
              </div>
              <span class="section-req-hint"><span>*</span> Required</span>
            </div>

            <div class="field-grid">
              <div class="field-group is-full${errVal(errors, 'biography') ? ' is-invalid' : ''}" data-field-group="biography">
                <div class="bio-meta-row">
                  <label class="field-label" for="biography">Professional Biography <span class="optional-note">Optional</span></label>
                  <span id="bioCounter" class="char-counter" aria-live="polite">0 / 1000</span>
                </div>
                <textarea
                  id="biography"
                  name="biography"
                  class="form-control"
                  rows="5"
                  maxlength="1000"
                  placeholder="Summarize your specialization, notable projects, and the types of clients you enjoy working with..."
                  aria-describedby="bioCounter error-biography"
                >${escapeHtml(oldVal(old, 'biography'))}</textarea>
                <div class="bio-progress" aria-hidden="true">
                  <div class="bio-progress-bar" id="bioProgressBar"></div>
                </div>
                <span class="field-error${errVal(errors, 'biography') ? ' is-visible' : ''}" id="error-biography" role="alert">${escapeHtml(errVal(errors, 'biography'))}</span>
              </div>

              <div class="field-group is-full${errVal(errors, 'address') ? ' is-invalid' : ''}" data-field-group="address">
                <label class="field-label" for="address">Address <span class="optional-note">Optional</span></label>
                <textarea
                  id="address"
                  name="address"
                  class="form-control"
                  rows="2"
                  maxlength="300"
                  placeholder="Street address, city, state/province, postal code, country"
                  style="min-height: 76px;"
                  aria-describedby="error-address"
                >${escapeHtml(oldVal(old, 'address'))}</textarea>
                <span class="field-error${errVal(errors, 'address') ? ' is-visible' : ''}" id="error-address" role="alert">${escapeHtml(errVal(errors, 'address'))}</span>
              </div>

              <div class="field-group is-full${errVal(errors, 'resume') ? ' is-invalid' : ''}" data-field-group="resume">
                <label class="field-label" for="resume">Resume Upload <span class="optional-note">Optional · PDF, DOC, or DOCX (Max 2 MB)</span></label>
                <div id="uploadDropzone" class="upload-dropzone">
                  <div class="upload-icon-box" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                      <polyline points="17 8 12 3 7 8"/>
                      <line x1="12" y1="3" x2="12" y2="15"/>
                    </svg>
                  </div>
                  <div class="upload-copy">
                    <div class="upload-title"><span>Choose a file</span> or drag and drop it here</div>
                    <div class="upload-meta">Accepted formats: PDF, DOC, DOCX · Maximum size 2 MB</div>
                  </div>
                  <input
                    type="file"
                    id="resume"
                    name="resume"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    aria-describedby="error-resume"
                  >
                </div>

                <div id="uploadSelected" class="upload-selected" aria-live="polite">
                  <div class="upload-file-info">
                    <strong id="uploadFileName"></strong>
                    <span id="uploadFileSize" class="upload-file-size"></span>
                  </div>
                  <button type="button" id="clearResumeBtn" class="upload-clear-btn">Remove</button>
                </div>

                <span class="field-error${errVal(errors, 'resume') ? ' is-visible' : ''}" id="error-resume" role="alert">${escapeHtml(errVal(errors, 'resume'))}</span>
              </div>

              <div class="field-group is-full${errVal(errors, 'terms') ? ' is-invalid' : ''}" data-field-group="terms">
                <label class="checkbox-card" for="terms">
                  <input
                    type="checkbox"
                    id="terms"
                    name="terms"
                    value="1"${termsChecked ? ' checked' : ''}
                    aria-describedby="error-terms"
                    required
                  >
                  <span class="checkbox-text">
                    I confirm that the information provided is accurate and agree to the
                    <button type="button" id="openTermsBtn" class="checkbox-link">Terms and Conditions</button>.
                    <span class="req-star" aria-hidden="true">*</span>
                  </span>
                </label>
                <span class="field-error${errVal(errors, 'terms') ? ' is-visible' : ''}" id="error-terms" role="alert">${escapeHtml(errVal(errors, 'terms'))}</span>
              </div>
            </div>

            <div class="section-nav-bar">
              <button type="button" class="btn btn-secondary js-prev-step" data-current-step="4">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
                Back
              </button>
              <span class="field-hint">Use the submit button below to complete registration.</span>
            </div>
          </section>

          <div id="resetConfirmBar" class="reset-confirm-bar" role="region" aria-label="Confirm form reset">
            <span>Clear all fields and start over? This cannot be undone.</span>
            <div style="display: flex; gap: 8px;">
              <button type="button" id="cancelResetBtn" class="btn btn-secondary btn-sm">Keep entries</button>
              <button type="button" id="confirmResetBtn" class="btn btn-navy btn-sm">Clear form</button>
            </div>
          </div>

          <div class="form-footer-bar">
            <button type="button" id="resetTriggerBtn" class="btn btn-ghost">Reset Form</button>

            <div class="footer-actions-right">
              <button type="submit" id="submitBtn" class="btn btn-primary">
                <span class="btn-spinner" aria-hidden="true"></span>
                <span id="submitBtnLabel">Register Freelancer Profile</span>
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>

    <section id="requirements" class="info-strip" aria-label="Registration guidance and security details">
      <div class="info-item">
        <div class="info-item-num">01</div>
        <h3 class="info-item-title">Two-Layer Validation</h3>
        <p class="info-item-desc">JavaScript and jQuery check formatting instantly as you type, and PHP validates every field again on submission.</p>
      </div>
      <div class="info-item" id="security">
        <div class="info-item-num">02</div>
        <h3 class="info-item-title">Protected File Uploads</h3>
        <p class="info-item-desc">Optional resumes are restricted to PDF, DOC, and DOCX files up to 2 MB, verified by content, and stored under randomized names.</p>
      </div>
      <div class="info-item">
        <div class="info-item-num">03</div>
        <h3 class="info-item-title">Session-Backed Profile</h3>
        <p class="info-item-desc">After successful verification, your escaped profile details transfer via PHP sessions to a printable confirmation page.</p>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="footer-inner">
      <span>FreelanceHub – Online Freelancer Profile Registration System</span>
      <span>Built with HTML5, CSS3, JavaScript, jQuery &amp; PHP</span>
    </div>
  </footer>

  <div id="termsModal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="termsModalTitle" aria-hidden="true">
    <div class="modal-panel">
      <div class="modal-header">
        <h2 id="termsModalTitle" class="modal-title">Terms and Conditions</h2>
        <button type="button" id="closeTermsModal" class="modal-close" aria-label="Close terms dialog">&times;</button>
      </div>
      <div class="modal-body">
        <h3>1. Accuracy of Profile Information</h3>
        <p>By registering on FreelanceHub, you confirm that your name, contact details, professional experience, education, and hourly rate are truthful and represent your own work.</p>
        <h3>2. Acceptable Resume Uploads</h3>
        <p>Uploaded resumes must be genuine PDF, DOC, or DOCX documents under 2 MB. Executable scripts, archives, or disguised files are automatically rejected by the server.</p>
        <h3>3. Data Handling &amp; Session Storage</h3>
        <p>Information submitted in this college registration system is processed server-side via PHP, protected with output escaping, and transferred to your confirmation page using secure PHP sessions.</p>
        <h3>4. Profile Links</h3>
        <p>Portfolio and LinkedIn links must point to valid, safe web addresses using HTTP or HTTPS protocols.</p>
      </div>
      <div class="modal-footer">
        <button type="button" id="dismissTermsBtn" class="btn btn-secondary btn-sm">Close</button>
        <button type="button" id="acceptTermsBtn" class="btn btn-primary btn-sm">I Agree</button>
      </div>
    </div>
  </div>

  <script src="js/jquery-3.7.1.min.js"></script>
  <script src="js/validation.js"></script>
  <script src="js/jquery-functions.js"></script>
</body>
</html>`;
}

export function renderErrorPage(options: {
  heading: string;
  message: string;
  errors?: string[];
  offerEditReturn?: boolean;
}): string {
  const { heading, message, errors = [], offerEditReturn = false } = options;
  const listHtml =
    errors.length > 0
      ? `<ul class="server-error-list">
          ${errors.map((e) => `<li>${escapeHtml(e)}</li>`).join('\n          ')}
        </ul>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(heading)} – FreelanceHub</title>
  <link rel="icon" type="image/svg+xml" href="images/favicon.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <header class="site-header">
    <div class="header-inner">
      <a href="index.php" class="brand-mark">Freelance<span>Hub</span></a>
      <nav class="site-nav" aria-label="Primary navigation">
        <a href="index.php" class="nav-link">Registration</a>
      </nav>
      <div class="header-action">
        <a href="index.php" class="btn btn-primary btn-sm">Back to Form</a>
      </div>
    </div>
  </header>

  <main class="page-main">
    <section class="status-card" role="alert">
      <div class="status-icon-wrap" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
      </div>
      <h1>${escapeHtml(heading)}</h1>
      <p>${escapeHtml(message)}</p>
      ${listHtml}
      <div style="display: flex; gap: 12px; flex-wrap: wrap;">
        <a href="index.php" class="btn btn-primary">
          ${offerEditReturn ? 'Return &amp; Fix Form' : 'Go to Registration Form'}
        </a>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="footer-inner">
      <span>FreelanceHub – Online Freelancer Profile Registration System</span>
      <span>Server-Side Verification</span>
    </div>
  </footer>
</body>
</html>`;
}

export function renderConfirmationPage(profile: ValidatedFreelancer | null): string {
  const headerHtml = `
  <header class="site-header">
    <div class="header-inner">
      <a href="index.php" class="brand-mark">Freelance<span>Hub</span></a>
      <nav class="site-nav" aria-label="Primary navigation">
        <a href="index.php" class="nav-link">Registration</a>
        <a href="confirmation.php" class="nav-link is-active">Confirmation</a>
      </nav>
      <div class="header-action">
        <a href="index.php" class="btn btn-primary btn-sm">New Registration</a>
      </div>
    </div>
  </header>`;

  const bodyHtml =
    profile === null
      ? `
      <section class="status-card">
        <div class="status-icon-wrap" aria-hidden="true" style="background-color: var(--accent-soft); color: var(--accent);">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="16" x2="12" y2="12"></line>
            <line x1="12" y1="8" x2="12.01" y2="8"></line>
          </svg>
        </div>
        <h1>No Active Registration Found</h1>
        <p>Submit the freelancer registration form first to view your confirmation summary and profile card.</p>
        <a href="index.php" class="btn btn-primary">Go to Registration Form</a>
      </section>`
      : (() => {
          const portfolioHref = sanitizeSafeHref(profile.portfolio_url);
          const linkedinHref = sanitizeSafeHref(profile.linkedin_url);
          const resumeHtml = profile.resume
            ? `<div class="detail-value">${escapeHtml(profile.resume.originalName)} <span style="color: var(--ink-muted); font-family: var(--font-mono); font-size: 0.8125rem;">(${escapeHtml(profile.resume.extension)} · ${escapeHtml(profile.resume.formattedSize)})</span></div>`
            : `<div class="detail-value is-muted">No resume uploaded</div>`;

          return `
      <div class="confirmation-shell">
        <div class="success-banner" role="status" aria-live="polite">
          <div class="success-check" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
          <div>
            <h1>Your freelancer profile has been successfully registered!</h1>
            <p>Reference ID: <strong style="font-family: var(--font-mono);">${escapeHtml(profile.reference_id)}</strong> · Submitted on ${escapeHtml(profile.registered_at)}</p>
          </div>
        </div>

        <article class="profile-card" aria-label="Registered freelancer profile summary">
          <div class="profile-hero">
            <img src="images/navy-accent.jpg" alt="" class="profile-hero-bg" aria-hidden="true">
            <div class="profile-hero-content">
              <div class="profile-identity">
                <div class="profile-avatar" aria-hidden="true">${escapeHtml(makeInitials(profile.full_name))}</div>
                <div>
                  <h2 class="profile-name">${escapeHtml(profile.full_name)}</h2>
                  <p class="profile-role">${escapeHtml(profile.professional_title)}</p>
                  <div class="profile-meta-line">${escapeHtml(profile.primary_skill)} · ${escapeHtml(profile.work_type)} · ${escapeHtml(profile.reference_id)}</div>
                </div>
              </div>

              <div class="profile-rate-block">
                <div class="profile-rate-label">Standard hourly rate</div>
                <div class="profile-rate-value">$${escapeHtml(profile.hourly_rate)}<span class="profile-rate-unit"> /hr</span></div>
              </div>
            </div>
          </div>

          <div class="profile-body">
            <section class="profile-section" aria-labelledby="confPersonalTitle">
              <h3 id="confPersonalTitle" class="profile-section-title">Personal Information</h3>
              <div class="detail-grid">
                <div class="detail-item">
                  <div class="detail-label">Full Name</div>
                  <div class="detail-value">${escapeHtml(profile.full_name)}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Email Address</div>
                  <div class="detail-value">${escapeHtml(profile.email)}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Phone Number</div>
                  <div class="detail-value is-mono">${escapeHtml(profile.phone)}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Date of Birth</div>
                  <div class="detail-value${profile.dob ? '' : ' is-muted'}">${escapeHtml(formatDob(profile.dob))}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Gender</div>
                  <div class="detail-value${profile.gender ? '' : ' is-muted'}">${escapeHtml(profile.gender || 'Not specified')}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Address</div>
                  <div class="detail-value${profile.address ? '' : ' is-muted'}">${escapeHtml(profile.address || 'Not provided')}</div>
                </div>
              </div>
            </section>

            <section class="profile-section" aria-labelledby="confProfTitle">
              <h3 id="confProfTitle" class="profile-section-title">Professional Information</h3>
              <div class="detail-grid">
                <div class="detail-item">
                  <div class="detail-label">Professional Title</div>
                  <div class="detail-value">${escapeHtml(profile.professional_title)}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Primary Skill</div>
                  <div class="detail-value">${escapeHtml(profile.primary_skill)}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Years of Experience</div>
                  <div class="detail-value${profile.experience ? '' : ' is-muted'}">${escapeHtml(profile.experience || 'Not specified')}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Highest Education Qualification</div>
                  <div class="detail-value${profile.education ? '' : ' is-muted'}">${escapeHtml(profile.education || 'Not specified')}</div>
                </div>
                <div class="detail-item is-full">
                  <div class="detail-label">Additional Skills</div>
                  <div class="detail-value${profile.additional_skills ? '' : ' is-muted'}">${escapeHtml(profile.additional_skills || 'None listed')}</div>
                </div>
              </div>
            </section>

            <section class="profile-section" aria-labelledby="confWorkTitle">
              <h3 id="confWorkTitle" class="profile-section-title">Work Information &amp; Links</h3>
              <div class="detail-grid">
                <div class="detail-item">
                  <div class="detail-label">Hourly Rate</div>
                  <div class="detail-value is-mono">$${escapeHtml(profile.hourly_rate)} USD / hour</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Preferred Work Type</div>
                  <div class="detail-value">${escapeHtml(profile.work_type)}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Availability</div>
                  <div class="detail-value${profile.availability ? '' : ' is-muted'}">${escapeHtml(profile.availability || 'Not specified')}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Resume Attachment</div>
                  ${resumeHtml}
                </div>
                <div class="detail-item">
                  <div class="detail-label">Portfolio Website</div>
                  ${
                    portfolioHref
                      ? `<div class="detail-value"><a href="${portfolioHref}" target="_blank" rel="noopener noreferrer">${escapeHtml(profile.portfolio_url)}</a></div>`
                      : `<div class="detail-value is-muted">Not provided</div>`
                  }
                </div>
                <div class="detail-item">
                  <div class="detail-label">LinkedIn Profile</div>
                  ${
                    linkedinHref
                      ? `<div class="detail-value"><a href="${linkedinHref}" target="_blank" rel="noopener noreferrer">${escapeHtml(profile.linkedin_url)}</a></div>`
                      : `<div class="detail-value is-muted">Not provided</div>`
                  }
                </div>
              </div>
            </section>

            <section class="profile-section" aria-labelledby="confBioTitle">
              <h3 id="confBioTitle" class="profile-section-title">Professional Biography</h3>
              ${
                profile.biography
                  ? `<p class="bio-prose">${escapeHtml(profile.biography)}</p>`
                  : `<p class="detail-value is-muted" style="margin: 0;">No biography provided.</p>`
              }
            </section>
          </div>

          <div class="profile-actions">
            <a href="index.php" class="btn btn-primary">Return to Registration Page</a>
            <div class="profile-actions-group">
              <button type="button" class="btn btn-secondary" onclick="window.print()">Print Profile Summary</button>
            </div>
          </div>
        </article>
      </div>`;
        })();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Registration Confirmation – FreelanceHub</title>
  <meta name="description" content="Freelancer profile registration confirmation summary on FreelanceHub.">
  <link rel="icon" type="image/svg+xml" href="images/favicon.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  ${headerHtml}
  <main class="page-main">
    ${bodyHtml}
  </main>
  <footer class="site-footer">
    <div class="footer-inner">
      <span>FreelanceHub – Online Freelancer Profile Registration System</span>
      <span>Built with HTML5, CSS3, JavaScript, jQuery &amp; PHP</span>
    </div>
  </footer>
</body>
</html>`;
}
