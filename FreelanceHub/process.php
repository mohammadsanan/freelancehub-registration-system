<?php
/**
 * FreelanceHub – Freelancer Registration System
 * Server-Side Form Processor (process.php)
 *
 * Responsibilities:
 *  - Reject non-POST direct requests safely
 *  - Verify CSRF token
 *  - Validate and sanitize every submitted field on the server
 *  - Securely validate and store optional resume uploads (.pdf, .doc, .docx <= 2 MB)
 *  - Render clear escaped error feedback on validation failure (with return link)
 *  - Store validated profile in PHP session and redirect to confirmation.php on success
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
 * Safely escape text for HTML output.
 */
function e(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/**
 * Clean a scalar POST text field by stripping null bytes and trimming whitespace.
 */
function postText(string $key): string
{
    if (!isset($_POST[$key]) || !is_string($_POST[$key])) {
        return '';
    }
    return trim(str_replace("\0", '', $_POST[$key]));
}

/**
 * Format file size into readable units.
 */
function formatBytes(int $bytes): string
{
    if ($bytes < 1024) {
        return $bytes . ' B';
    }
    if ($bytes < 1048576) {
        return number_format($bytes / 1024, 1) . ' KB';
    }
    return number_format($bytes / 1048576, 2) . ' MB';
}

/**
 * Verify uploaded file magic bytes against expected document extension.
 */
function verifyResumeSignature(string $tmpPath, string $extension): bool
{
    $handle = @fopen($tmpPath, 'rb');
    if ($handle === false) {
        return false;
    }
    $header = fread($handle, 8);
    fclose($handle);

    if ($header === false || strlen($header) < 4) {
        return false;
    }

    if ($extension === 'pdf') {
        return substr($header, 0, 4) === '%PDF';
    }
    if ($extension === 'docx') {
        return substr($header, 0, 2) === 'PK';
    }
    if ($extension === 'doc') {
        return substr($header, 0, 4) === "\xD0\xCF\x11\xE0";
    }
    return false;
}

/**
 * Render a styled error response page (invalid request or server validation failures).
 */
function renderErrorPage(int $statusCode, string $heading, string $message, array $errors = [], bool $offerEditReturn = false): void
{
    http_response_code($statusCode);
    ?>
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title><?php echo e($heading); ?> – FreelanceHub</title>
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
          <h1><?php echo e($heading); ?></h1>
          <p><?php echo e($message); ?></p>

          <?php if (!empty($errors)): ?>
            <ul class="server-error-list">
              <?php foreach ($errors as $errorMsg): ?>
                <li><?php echo e((string) $errorMsg); ?></li>
              <?php endforeach; ?>
            </ul>
          <?php endif; ?>

          <div style="display: flex; gap: 12px; flex-wrap: wrap;">
            <a href="index.php" class="btn btn-primary">
              <?php echo $offerEditReturn ? 'Return &amp; Fix Form' : 'Go to Registration Form'; ?>
            </a>
          </div>
        </section>
      </main>

      <footer class="site-footer">
        <div class="footer-inner">
          <span>FreelanceHub – Online Freelancer Profile Registration System</span>
          <span>Server-Side PHP Verification</span>
        </div>
      </footer>
    </body>
    </html>
    <?php
    exit;
}

// 1. Prevent direct GET or non-POST access to process.php.
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    renderErrorPage(
        405,
        'Invalid Request Method',
        'This endpoint only processes submissions sent via the freelancer registration form. Please complete the form to register your profile.'
    );
}

// 2. Verify CSRF token when present in session.
$submittedToken = postText('csrf_token');
$sessionToken = isset($_SESSION['csrf_token']) && is_string($_SESSION['csrf_token'])
    ? $_SESSION['csrf_token']
    : '';
if ($sessionToken === '' || !hash_equals($sessionToken, $submittedToken)) {
    renderErrorPage(
        403,
        'Security Verification Failed',
        'Your form session has expired or could not be verified. Please return to the registration page and submit again.'
    );
}

// 3. Collect and clean form inputs.
$fullName          = postText('full_name');
$email             = postText('email');
$phone             = postText('phone');
$dob               = postText('dob');
$gender            = postText('gender');
$professionalTitle = postText('professional_title');
$primarySkill      = postText('primary_skill');
$additionalSkills  = postText('additional_skills');
$experience        = postText('experience');
$education         = postText('education');
$hourlyRateRaw     = postText('hourly_rate');
$workType          = postText('work_type');
$availability      = postText('availability');
$portfolioUrl      = postText('portfolio_url');
$linkedinUrl       = postText('linkedin_url');
$biography         = postText('biography');
$address           = postText('address');
$termsRaw          = strtolower(postText('terms'));

// Allowlists matching index.php dropdowns and radio buttons.
$allowedGenders = ['Male', 'Female', 'Non-binary', 'Prefer not to say'];
$allowedSkills = [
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
$allowedExperience = [
    'Less than 1 year',
    '1–2 years',
    '3–5 years',
    '6–9 years',
    '10+ years',
];
$allowedEducation = [
    'High School Diploma',
    'Associate Degree',
    'Bachelor’s Degree',
    'Master’s Degree',
    'PhD / Doctorate',
    'Professional Certification / Self-taught',
];
$allowedWorkTypes = ['Remote', 'On-site', 'Hybrid'];
$allowedAvailability = [
    'Full-time (40 hrs/week)',
    'Part-time (20 hrs/week)',
    'Contract / Project-based',
    'Weekends & Evenings',
    'Available Immediately',
];

$old = [
    'full_name'          => $fullName,
    'email'              => $email,
    'phone'              => $phone,
    'dob'                => $dob,
    'gender'             => $gender,
    'professional_title' => $professionalTitle,
    'primary_skill'      => $primarySkill,
    'additional_skills'  => $additionalSkills,
    'experience'         => $experience,
    'education'          => $education,
    'hourly_rate'        => $hourlyRateRaw,
    'work_type'          => $workType !== '' ? $workType : 'Remote',
    'availability'       => $availability,
    'portfolio_url'      => $portfolioUrl,
    'linkedin_url'       => $linkedinUrl,
    'biography'          => $biography,
    'address'            => $address,
    'terms'              => $termsRaw !== '' ? '1' : '',
];

$errors = [];

// 4. Section 1: Personal Information validation.
$nameLen = function_exists('mb_strlen') ? mb_strlen($fullName) : strlen($fullName);
if ($fullName === '') {
    $errors['full_name'] = 'Full name is required.';
} elseif ($nameLen < 2 || $nameLen > 100) {
    $errors['full_name'] = 'Full name must be between 2 and 100 characters.';
} elseif (!preg_match("/^[A-Za-z][A-Za-z\\s'.-]*$/", $fullName)) {
    $errors['full_name'] = 'Full name may only contain letters, spaces, apostrophes, periods, and hyphens.';
}

if ($email === '') {
    $errors['email'] = 'Email address is required.';
} elseif (strlen($email) > 150 || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
    $errors['email'] = 'Please enter a valid email address (for example, name@domain.com).';
}

$phoneDigits = preg_replace('/\D/', '', $phone) ?? '';
if ($phone === '') {
    $errors['phone'] = 'Phone number is required.';
} elseif (
    strlen($phone) < 7 ||
    strlen($phone) > 20 ||
    !preg_match('/^[+\d()\s.-]+$/', $phone) ||
    strlen($phoneDigits) < 7 ||
    strlen($phoneDigits) > 15
) {
    $errors['phone'] = 'Please enter a valid phone number containing 7 to 15 digits.';
}

if ($dob !== '') {
    $dobObj = DateTimeImmutable::createFromFormat('Y-m-d', $dob);
    $dobErrors = DateTimeImmutable::getLastErrors();
    $invalidDate = ($dobObj === false)
        || (is_array($dobErrors) && ($dobErrors['warning_count'] > 0 || $dobErrors['error_count'] > 0))
        || $dobObj->format('Y-m-d') !== $dob;

    $today = new DateTimeImmutable('today');
    if ($invalidDate || $dobObj > $today) {
        $errors['dob'] = 'Please enter a valid date of birth in the past.';
    } else {
        $age = $dobObj->diff($today)->y;
        if ($age < 16 || $age > 100) {
            $errors['dob'] = 'Age must be between 16 and 100 years.';
        }
    }
}

if ($gender !== '' && !in_array($gender, $allowedGenders, true)) {
    $errors['gender'] = 'Please choose a valid gender option.';
}

// 5. Section 2: Professional Information validation.
$titleLen = function_exists('mb_strlen') ? mb_strlen($professionalTitle) : strlen($professionalTitle);
if ($professionalTitle === '') {
    $errors['professional_title'] = 'Professional title is required.';
} elseif ($titleLen < 2 || $titleLen > 120) {
    $errors['professional_title'] = 'Professional title must be between 2 and 120 characters.';
}

if ($primarySkill === '') {
    $errors['primary_skill'] = 'Please select a primary skill.';
} elseif (!in_array($primarySkill, $allowedSkills, true)) {
    $errors['primary_skill'] = 'Please select a valid primary skill from the list.';
}

if (strlen($additionalSkills) > 300) {
    $errors['additional_skills'] = 'Additional skills must be 300 characters or fewer.';
}

if ($experience !== '' && !in_array($experience, $allowedExperience, true)) {
    $errors['experience'] = 'Please select a valid experience range.';
}

if ($education !== '' && !in_array($education, $allowedEducation, true)) {
    $errors['education'] = 'Please select a valid education qualification.';
}

// 6. Section 3: Work Information validation.
$hourlyRateNumeric = 0.0;
if ($hourlyRateRaw === '') {
    $errors['hourly_rate'] = 'Hourly rate is required.';
} elseif (!preg_match('/^\d+(\.\d{1,2})?$/', $hourlyRateRaw)) {
    $errors['hourly_rate'] = 'Hourly rate must be a positive number with up to 2 decimal places.';
} else {
    $hourlyRateNumeric = (float) $hourlyRateRaw;
    if ($hourlyRateNumeric < 1.0 || $hourlyRateNumeric > 10000.0) {
        $errors['hourly_rate'] = 'Hourly rate must be between $1 and $10,000 per hour.';
    }
}

$normalizedWorkType = $workType !== '' ? $workType : 'Remote';
if (!in_array($normalizedWorkType, $allowedWorkTypes, true)) {
    $errors['work_type'] = 'Please select Remote, On-site, or Hybrid.';
}

if ($availability !== '' && !in_array($availability, $allowedAvailability, true)) {
    $errors['availability'] = 'Please select a valid availability option.';
}

if ($portfolioUrl !== '') {
    $parsedPortfolio = parse_url($portfolioUrl);
    $scheme = strtolower((string) ($parsedPortfolio['scheme'] ?? ''));
    $host = (string) ($parsedPortfolio['host'] ?? '');
    if (
        strlen($portfolioUrl) > 255 ||
        filter_var($portfolioUrl, FILTER_VALIDATE_URL) === false ||
        !in_array($scheme, ['http', 'https'], true) ||
        strpos($host, '.') === false
    ) {
        $errors['portfolio_url'] = 'Portfolio URL must start with http:// or https:// and be a valid web address.';
    }
}

if ($linkedinUrl !== '') {
    $parsedLinkedin = parse_url($linkedinUrl);
    $scheme = strtolower((string) ($parsedLinkedin['scheme'] ?? ''));
    $host = strtolower((string) ($parsedLinkedin['host'] ?? ''));
    $isLinkedinHost = ($host === 'linkedin.com' || substr($host, -13) === '.linkedin.com');
    if (
        strlen($linkedinUrl) > 255 ||
        filter_var($linkedinUrl, FILTER_VALIDATE_URL) === false ||
        !in_array($scheme, ['http', 'https'], true) ||
        !$isLinkedinHost
    ) {
        $errors['linkedin_url'] = 'LinkedIn URL must be a valid https://linkedin.com profile address.';
    }
}

// 7. Section 4: Additional Information validation.
$bioLen = function_exists('mb_strlen') ? mb_strlen($biography) : strlen($biography);
if ($bioLen > 1000) {
    $errors['biography'] = 'Professional biography cannot exceed 1000 characters.';
}

if (strlen($address) > 300) {
    $errors['address'] = 'Address must be 300 characters or fewer.';
}

if (!in_array($termsRaw, ['1', 'on', 'yes', 'true'], true)) {
    $errors['terms'] = 'You must agree to the Terms and Conditions before submitting.';
}

// 8. Optional secure resume upload validation & storage.
$resumeInfo = null;
$maxFileSize = 2 * 1024 * 1024; // 2 MB
$allowedExtensions = ['pdf', 'doc', 'docx'];

if (isset($_FILES['resume']) && is_array($_FILES['resume'])) {
    $uploadError = (int) ($_FILES['resume']['error'] ?? UPLOAD_ERR_NO_FILE);

    if ($uploadError !== UPLOAD_ERR_NO_FILE) {
        if ($uploadError === UPLOAD_ERR_INI_SIZE || $uploadError === UPLOAD_ERR_FORM_SIZE) {
            $errors['resume'] = 'Resume file is too large. Maximum allowed size is 2 MB.';
        } elseif ($uploadError !== UPLOAD_ERR_OK) {
            $errors['resume'] = 'An error occurred while uploading your resume. Please try again.';
        } else {
            $tmpPath = (string) ($_FILES['resume']['tmp_name'] ?? '');
            $originalName = basename(str_replace("\0", '', (string) ($_FILES['resume']['name'] ?? '')));
            $fileSize = (int) ($_FILES['resume']['size'] ?? 0);
            $ext = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));

            if (!is_uploaded_file($tmpPath)) {
                $errors['resume'] = 'Invalid file upload detected.';
            } elseif (!in_array($ext, $allowedExtensions, true)) {
                $errors['resume'] = 'Invalid resume format. Please upload a PDF, DOC, or DOCX file.';
            } elseif ($fileSize <= 0 || $fileSize > $maxFileSize) {
                $errors['resume'] = 'Resume file size must be between 1 byte and 2 MB.';
            } elseif (!verifyResumeSignature($tmpPath, $ext)) {
                $errors['resume'] = 'The uploaded file content does not match a valid PDF, DOC, or DOCX document.';
            } else {
                // Validate MIME type when finfo extension is available.
                $mimeValid = true;
                if (function_exists('finfo_open')) {
                    $finfo = finfo_open(FILEINFO_MIME_TYPE);
                    if ($finfo !== false) {
                        $detectedMime = (string) finfo_file($finfo, $tmpPath);
                        finfo_close($finfo);
                        $allowedMimes = [
                            'application/pdf',
                            'application/msword',
                            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                            'application/zip',
                            'application/octet-stream',
                        ];
                        if ($detectedMime !== '' && !in_array($detectedMime, $allowedMimes, true)) {
                            $mimeValid = false;
                        }
                    }
                }

                if (!$mimeValid) {
                    $errors['resume'] = 'Resume file type is not permitted.';
                } else {
                    $uploadsDir = __DIR__ . DIRECTORY_SEPARATOR . 'uploads';
                    if (!is_dir($uploadsDir) && !@mkdir($uploadsDir, 0750, true)) {
                        $errors['resume'] = 'Unable to save resume on the server. Please try again later.';
                    } else {
                        $safeName = 'resume_' . date('Ymd') . '_' . bin2hex(random_bytes(8)) . '.' . $ext;
                        $destination = $uploadsDir . DIRECTORY_SEPARATOR . $safeName;

                        if (!move_uploaded_file($tmpPath, $destination)) {
                            $errors['resume'] = 'Failed to store the uploaded resume file.';
                        } else {
                            @chmod($destination, 0640);
                            $resumeInfo = [
                                'original_name' => substr($originalName, 0, 120),
                                'stored_name'   => $safeName,
                                'extension'     => strtoupper($ext),
                                'formatted_size'=> formatBytes($fileSize),
                            ];
                        }
                    }
                }
            }
        }
    }
}

// 9. Handle validation failures: store old input & errors in session and render error summary.
if (!empty($errors)) {
    $_SESSION['form_errors'] = $errors;
    $_SESSION['form_old'] = $old;

    renderErrorPage(
        422,
        'Please Fix Form Errors',
        'We could not complete your registration because some submitted details were missing or invalid. Click below to return to the form with your previous entries preserved.',
        $errors,
        true
    );
}

// 10. Save sanitized profile to session and redirect to confirmation.php.
session_regenerate_id(true);
$_SESSION['registered_freelancer'] = [
    'reference_id'       => 'FH-' . date('Y') . '-' . random_int(1000, 9999),
    'registered_at'      => date('F j, Y'),
    'full_name'          => $fullName,
    'email'              => $email,
    'phone'              => $phone,
    'dob'                => $dob,
    'gender'             => $gender,
    'professional_title' => $professionalTitle,
    'primary_skill'      => $primarySkill,
    'additional_skills'  => $additionalSkills,
    'experience'         => $experience,
    'education'          => $education,
    'hourly_rate'        => number_format($hourlyRateNumeric, 2, '.', ''),
    'work_type'          => $normalizedWorkType,
    'availability'       => $availability,
    'portfolio_url'      => $portfolioUrl,
    'linkedin_url'       => $linkedinUrl,
    'biography'          => $biography,
    'address'            => $address,
    'resume'             => $resumeInfo,
];

// Rotate CSRF token after successful registration.
$_SESSION['csrf_token'] = bin2hex(random_bytes(32));

header('Location: confirmation.php', true, 303);
exit;
