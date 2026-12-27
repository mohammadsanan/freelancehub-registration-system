# FreelanceHub – Freelancer Registration System

A complete college assignment web application built with **HTML5**, **CSS3**, **JavaScript**, **jQuery**, and **PHP** (no React, Angular, Vue, Node.js, TypeScript, Bootstrap, or Tailwind CSS).

## Project Structure

```
FreelanceHub/
├── index.php               # Multi-section registration form + CSRF token + error display
├── process.php             # Server-side validation, upload security, session handoff
├── confirmation.php        # Escaped, printable freelancer profile confirmation page
├── README.md               # Setup and testing instructions
├── css/
│   └── style.css           # Pure CSS3 responsive design system & print styles
├── js/
│   ├── jquery-3.7.1.min.js # Bundled local jQuery (works offline)
│   ├── validation.js       # Modular vanilla JavaScript validation engine
│   └── jquery-functions.js # Smooth transitions, error alerts, bio counter, loading button
├── images/
│   ├── favicon.svg         # Brand icon
│   ├── workspace-hero.jpg  # Left-rail editorial workspace image
│   └── navy-accent.jpg     # Confirmation profile header artwork
└── uploads/
    ├── .htaccess           # Blocks script execution under Apache
    └── index.php           # Blocks directory browsing
```

## How to Run Locally with PHP

1. Open a terminal inside the `FreelanceHub/` directory:
   ```bash
   cd FreelanceHub
   ```
2. Start PHP's built-in development server (PHP 8.0+ recommended):
   ```bash
   php -S localhost:8000
   ```
3. Open your browser and visit:
   ```
   http://localhost:8000/index.php
   ```
   *(Ensure `uploads/` is writable by the PHP process.)*

## Feature Testing Checklist

1. **Client-Side Validation (JavaScript + jQuery)**:
   - Click **Continue to Professional** on Step 1 with empty fields to verify smooth error reveal and field highlighting.
   - Enter an invalid email (`demo@bad`), short phone (`12345`), negative hourly rate (`-10`), or non-LinkedIn URL to verify specific error messages.
   - Toggle between **Step-by-step** and **Show all** modes.
   - Type into **Professional Biography** and verify the live `0 / 1000` character counter and progress bar.
   - Upload an unsupported file (e.g., `.txt`) or a file larger than `2 MB` to verify rejection.
2. **Server-Side PHP Validation (`process.php`)**:
   - Visit `http://localhost:8000/process.php` directly via GET and verify the HTTP 405 invalid request guard.
   - Disable JavaScript in DevTools and submit empty/invalid data to confirm `process.php` validates every field again and preserves previous values.
3. **Security & Confirmation (`confirmation.php`)**:
   - Enter `<script>alert(1)</script>` inside Professional Biography or Additional Skills and verify it renders safely as literal text on `confirmation.php`.
   - Upload a valid `.pdf`, `.doc`, or `.docx` resume under 2 MB and verify a randomized filename is created inside `uploads/`.
   - Confirm the message **"Your freelancer profile has been successfully registered!"** appears along with all submitted details and a working **Print Profile Summary** button.
