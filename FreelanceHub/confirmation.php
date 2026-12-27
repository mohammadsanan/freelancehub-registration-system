<?php
/**
 * FreelanceHub – Freelancer Registration System
 * Confirmation & Registered Profile Page (confirmation.php)
 */

declare(strict_types=1);

$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'httponly' => true,
    'samesite' => 'Lax',
    'secure' => $isHttps,
]);
session_start();

/**
 * Safely escape user-entered values for HTML rendering.
 */
function e(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/**
 * Return safe http/https URL or empty string to prevent javascript:/data: links.
 */
function safeHref(string $url): string
{
    if ($url === '' || filter_var($url, FILTER_VALIDATE_URL) === false) {
        return '';
    }
    $scheme = strtolower((string) parse_url($url, PHP_URL_SCHEME));
    if (!in_array($scheme, ['http', 'https'], true)) {
        return '';
    }
    return e($url);
}

/**
 * Build up to two uppercase initials for the profile monogram.
 */
function makeInitials(string $name): string
{
    $parts = preg_split('/\s+/', trim($name)) ?: [];
    $initials = '';
    foreach ($parts as $part) {
        if ($part !== '') {
            $initials .= strtoupper(substr($part, 0, 1));
        }
        if (strlen($initials) >= 2) {
            break;
        }
    }
    return $initials !== '' ? $initials : 'FH';
}

$profile = isset($_SESSION['registered_freelancer']) && is_array($_SESSION['registered_freelancer'])
    ? $_SESSION['registered_freelancer']
    : null;
?>
<!DOCTYPE html>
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
  </header>

  <main class="page-main">
    <?php if ($profile === null): ?>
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
      </section>
    <?php else: ?>
      <?php
        $fullName          = (string) ($profile['full_name'] ?? '');
        $email             = (string) ($profile['email'] ?? '');
        $phone             = (string) ($profile['phone'] ?? '');
        $dob               = (string) ($profile['dob'] ?? '');
        $gender            = (string) ($profile['gender'] ?? '');
        $professionalTitle = (string) ($profile['professional_title'] ?? '');
        $primarySkill      = (string) ($profile['primary_skill'] ?? '');
        $additionalSkills  = (string) ($profile['additional_skills'] ?? '');
        $experience        = (string) ($profile['experience'] ?? '');
        $education         = (string) ($profile['education'] ?? '');
        $hourlyRate        = (string) ($profile['hourly_rate'] ?? '0.00');
        $workType          = (string) ($profile['work_type'] ?? 'Remote');
        $availability      = (string) ($profile['availability'] ?? '');
        $portfolioHref     = safeHref((string) ($profile['portfolio_url'] ?? ''));
        $linkedinHref      = safeHref((string) ($profile['linkedin_url'] ?? ''));
        $portfolioDisplay  = (string) ($profile['portfolio_url'] ?? '');
        $linkedinDisplay   = (string) ($profile['linkedin_url'] ?? '');
        $biography         = (string) ($profile['biography'] ?? '');
        $address           = (string) ($profile['address'] ?? '');
        $referenceId       = (string) ($profile['reference_id'] ?? 'FH-0000');
        $registeredAt      = (string) ($profile['registered_at'] ?? '');
        $resume            = isset($profile['resume']) && is_array($profile['resume']) ? $profile['resume'] : null;

        $dobFormatted = 'Not provided';
        if ($dob !== '') {
            $dobObj = DateTimeImmutable::createFromFormat('Y-m-d', $dob);
            $dobFormatted = $dobObj !== false ? $dobObj->format('F j, Y') : $dob;
        }
      ?>
      <div class="confirmation-shell">
        <div class="success-banner" role="status" aria-live="polite">
          <div class="success-check" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
          <div>
            <h1>Your freelancer profile has been successfully registered!</h1>
            <p>Reference ID: <strong style="font-family: var(--font-mono);"><?php echo e($referenceId); ?></strong> · Submitted on <?php echo e($registeredAt); ?></p>
          </div>
        </div>

        <article class="profile-card" aria-label="Registered freelancer profile summary">
          <div class="profile-hero">
            <img src="images/navy-accent.jpg" alt="" class="profile-hero-bg" aria-hidden="true">
            <div class="profile-hero-content">
              <div class="profile-identity">
                <div class="profile-avatar" aria-hidden="true"><?php echo e(makeInitials($fullName)); ?></div>
                <div>
                  <h2 class="profile-name"><?php echo e($fullName); ?></h2>
                  <p class="profile-role"><?php echo e($professionalTitle); ?></p>
                  <div class="profile-meta-line"><?php echo e($primarySkill); ?> · <?php echo e($workType); ?> · <?php echo e($referenceId); ?></div>
                </div>
              </div>

              <div class="profile-rate-block">
                <div class="profile-rate-label">Standard hourly rate</div>
                <div class="profile-rate-value">$<?php echo e($hourlyRate); ?><span class="profile-rate-unit"> /hr</span></div>
              </div>
            </div>
          </div>

          <div class="profile-body">
            <!-- Personal Information -->
            <section class="profile-section" aria-labelledby="confPersonalTitle">
              <h3 id="confPersonalTitle" class="profile-section-title">Personal Information</h3>
              <div class="detail-grid">
                <div class="detail-item">
                  <div class="detail-label">Full Name</div>
                  <div class="detail-value"><?php echo e($fullName); ?></div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Email Address</div>
                  <div class="detail-value"><?php echo e($email); ?></div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Phone Number</div>
                  <div class="detail-value is-mono"><?php echo e($phone); ?></div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Date of Birth</div>
                  <div class="detail-value <?php echo $dob === '' ? 'is-muted' : ''; ?>"><?php echo e($dobFormatted); ?></div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Gender</div>
                  <div class="detail-value <?php echo $gender === '' ? 'is-muted' : ''; ?>"><?php echo e($gender !== '' ? $gender : 'Not specified'); ?></div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Address</div>
                  <div class="detail-value <?php echo $address === '' ? 'is-muted' : ''; ?>"><?php echo e($address !== '' ? $address : 'Not provided'); ?></div>
                </div>
              </div>
            </section>

            <!-- Professional Information -->
            <section class="profile-section" aria-labelledby="confProfTitle">
              <h3 id="confProfTitle" class="profile-section-title">Professional Information</h3>
              <div class="detail-grid">
                <div class="detail-item">
                  <div class="detail-label">Professional Title</div>
                  <div class="detail-value"><?php echo e($professionalTitle); ?></div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Primary Skill</div>
                  <div class="detail-value"><?php echo e($primarySkill); ?></div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Years of Experience</div>
                  <div class="detail-value <?php echo $experience === '' ? 'is-muted' : ''; ?>"><?php echo e($experience !== '' ? $experience : 'Not specified'); ?></div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Highest Education Qualification</div>
                  <div class="detail-value <?php echo $education === '' ? 'is-muted' : ''; ?>"><?php echo e($education !== '' ? $education : 'Not specified'); ?></div>
                </div>
                <div class="detail-item is-full">
                  <div class="detail-label">Additional Skills</div>
                  <div class="detail-value <?php echo $additionalSkills === '' ? 'is-muted' : ''; ?>"><?php echo e($additionalSkills !== '' ? $additionalSkills : 'None listed'); ?></div>
                </div>
              </div>
            </section>

            <!-- Work & Links -->
            <section class="profile-section" aria-labelledby="confWorkTitle">
              <h3 id="confWorkTitle" class="profile-section-title">Work Information &amp; Links</h3>
              <div class="detail-grid">
                <div class="detail-item">
                  <div class="detail-label">Hourly Rate</div>
                  <div class="detail-value is-mono">$<?php echo e($hourlyRate); ?> USD / hour</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Preferred Work Type</div>
                  <div class="detail-value"><?php echo e($workType); ?></div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Availability</div>
                  <div class="detail-value <?php echo $availability === '' ? 'is-muted' : ''; ?>"><?php echo e($availability !== '' ? $availability : 'Not specified'); ?></div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Resume Attachment</div>
                  <?php if ($resume !== null): ?>
                    <div class="detail-value">
                      <?php echo e((string) ($resume['original_name'] ?? 'resume')); ?>
                      <span style="color: var(--ink-muted); font-family: var(--font-mono); font-size: 0.8125rem;">
                        (<?php echo e((string) ($resume['extension'] ?? 'FILE')); ?> · <?php echo e((string) ($resume['formatted_size'] ?? '')); ?>)
                      </span>
                    </div>
                  <?php else: ?>
                    <div class="detail-value is-muted">No resume uploaded</div>
                  <?php endif; ?>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Portfolio Website</div>
                  <?php if ($portfolioHref !== ''): ?>
                    <div class="detail-value"><a href="<?php echo $portfolioHref; ?>" target="_blank" rel="noopener noreferrer"><?php echo e($portfolioDisplay); ?></a></div>
                  <?php else: ?>
                    <div class="detail-value is-muted">Not provided</div>
                  <?php endif; ?>
                </div>
                <div class="detail-item">
                  <div class="detail-label">LinkedIn Profile</div>
                  <?php if ($linkedinHref !== ''): ?>
                    <div class="detail-value"><a href="<?php echo $linkedinHref; ?>" target="_blank" rel="noopener noreferrer"><?php echo e($linkedinDisplay); ?></a></div>
                  <?php else: ?>
                    <div class="detail-value is-muted">Not provided</div>
                  <?php endif; ?>
                </div>
              </div>
            </section>

            <!-- Professional Biography -->
            <section class="profile-section" aria-labelledby="confBioTitle">
              <h3 id="confBioTitle" class="profile-section-title">Professional Biography</h3>
              <?php if ($biography !== ''): ?>
                <p class="bio-prose"><?php echo e($biography); ?></p>
              <?php else: ?>
                <p class="detail-value is-muted" style="margin: 0;">No biography provided.</p>
              <?php endif; ?>
            </section>
          </div>

          <div class="profile-actions">
            <a href="index.php" class="btn btn-primary">Return to Registration Page</a>
            <div class="profile-actions-group">
              <button type="button" class="btn btn-secondary" onclick="window.print()">Print Profile Summary</button>
            </div>
          </div>
        </article>
      </div>
    <?php endif; ?>
  </main>

  <footer class="site-footer">
    <div class="footer-inner">
      <span>FreelanceHub – Online Freelancer Profile Registration System</span>
      <span>Built with HTML5, CSS3, JavaScript, jQuery &amp; PHP</span>
    </div>
  </footer>
</body>
</html>
