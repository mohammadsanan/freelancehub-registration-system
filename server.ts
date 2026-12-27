import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import multer from 'multer';
import {
  MAX_RESUME_BYTES,
  validateRegistrationInput,
  type ValidatedFreelancer,
} from './server/validation.ts';
import {
  renderConfirmationPage,
  renderErrorPage,
  renderIndexPage,
} from './server/views.ts';

interface SessionRecord {
  id: string;
  csrfToken: string;
  formErrors?: Record<string, string>;
  formOld?: Record<string, string>;
  registeredFreelancer?: ValidatedFreelancer;
  updatedAt: number;
}

const PORT = Number(process.env.PORT) || 3000;
const SESSION_COOKIE = 'freelancehub_sid';
const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const ROOT_DIR = process.cwd();
const APP_DIR = path.resolve(ROOT_DIR, 'FreelanceHub');
const UPLOADS_DIR = path.resolve(APP_DIR, 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const sessions = new Map<string, SessionRecord>();

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    try {
      cookies[key] = decodeURIComponent(val);
    } catch {
      cookies[key] = val;
    }
  }
  return cookies;
}

function isHttpsRequest(req: Request): boolean {
  const proto = String(req.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  return req.secure || proto === 'https';
}

function setSessionCookie(req: Request, res: Response, sessionId: string): void {
  const attrs = [
    `${SESSION_COOKIE}=${encodeURIComponent(sessionId)}`,
    'Path=/',
    'HttpOnly',
  ];
  if (isHttpsRequest(req)) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function getOrCreateSession(req: Request, res: Response): SessionRecord {
  const now = Date.now();
  // Opportunistic cleanup of expired sessions
  if (sessions.size > 200) {
    for (const [id, rec] of sessions.entries()) {
      if (now - rec.updatedAt > SESSION_TTL_MS) {
        sessions.delete(id);
      }
    }
  }

  const cookies = parseCookies(req.headers.cookie);
  const existingId = cookies[SESSION_COOKIE];
  if (existingId && sessions.has(existingId)) {
    const record = sessions.get(existingId)!;
    if (now - record.updatedAt <= SESSION_TTL_MS) {
      record.updatedAt = now;
      return record;
    }
    sessions.delete(existingId);
  }

  const newId = crypto.randomBytes(24).toString('hex');
  const record: SessionRecord = {
    id: newId,
    csrfToken: crypto.randomBytes(32).toString('hex'),
    updatedAt: now,
  };
  sessions.set(newId, record);
  setSessionCookie(req, res, newId);
  return record;
}

function timingSafeMatch(expected: string, actual: string): boolean {
  const bufA = Buffer.from(expected, 'utf8');
  const bufB = Buffer.from(actual, 'utf8');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_RESUME_BYTES + 1,
    files: 1,
  },
});

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Security headers suitable for framed preview
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(express.urlencoded({ extended: false, limit: '200kb' }));

// Serve authentic FreelanceHub static assets directly (CSS, JS, jQuery, images)
app.use('/css', express.static(path.join(APP_DIR, 'css')));
app.use('/js', express.static(path.join(APP_DIR, 'js')));
app.use('/images', express.static(path.join(APP_DIR, 'images')));

// Block direct browsing or serving of uploaded files
app.use('/uploads', (_req, res) => {
  res.status(403).send('Access denied.');
});

app.get('/favicon.ico', (_req, res) => {
  res.sendFile(path.join(APP_DIR, 'images', 'favicon.svg'));
});

// Registration form (index.php)
const handleIndex = (req: Request, res: Response) => {
  const session = getOrCreateSession(req, res);
  const errors = session.formErrors ?? {};
  const old = session.formOld ?? {};
  session.formErrors = undefined;
  session.formOld = undefined;

  res.status(200).type('html').send(
    renderIndexPage({
      csrfToken: session.csrfToken,
      errors,
      old,
    }),
  );
};

app.get('/', handleIndex);
app.get('/index.php', handleIndex);
app.get('/index.html', handleIndex);

// Guard non-POST requests to process.php
app.get('/process.php', (_req, res) => {
  res.status(405).type('html').send(
    renderErrorPage({
      heading: 'Invalid Request Method',
      message:
        'This endpoint only processes submissions sent via the freelancer registration form. Please complete the form to register your profile.',
    }),
  );
});

// Process POST submissions (mirrors FreelanceHub/process.php)
app.post('/process.php', (req, res) => {
  upload.single('resume')(req, res, (uploadErr: unknown) => {
    const session = getOrCreateSession(req, res);

    if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
      res.status(422).type('html').send(
        renderErrorPage({
          heading: 'Please Fix Form Errors',
          message:
            'Your resume file exceeded the maximum allowed size of 2 MB. Please return to the form and attach a smaller file.',
          errors: ['Resume file is too large. Maximum allowed size is 2 MB.'],
          offerEditReturn: true,
        }),
      );
      return;
    }

    const body = (req.body ?? {}) as Record<string, string>;
    const submittedToken = typeof body.csrf_token === 'string' ? body.csrf_token : '';
    if (!timingSafeMatch(session.csrfToken, submittedToken)) {
      res.status(403).type('html').send(
        renderErrorPage({
          heading: 'Security Verification Failed',
          message:
            'Your form session has expired or could not be verified. Please return to the registration page and submit again.',
        }),
      );
      return;
    }

    const resumeFile = req.file
      ? {
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          size: req.file.size,
          buffer: req.file.buffer,
        }
      : null;

    const result = validateRegistrationInput(body, resumeFile);

    if (!result.valid || !result.data) {
      session.formErrors = result.errors;
      session.formOld = result.old;
      res.status(422).type('html').send(
        renderErrorPage({
          heading: 'Please Fix Form Errors',
          message:
            'We could not complete your registration because some submitted details were missing or invalid. Click below to return to the form with your previous entries preserved.',
          errors: Object.values(result.errors),
          offerEditReturn: true,
        }),
      );
      return;
    }

    // Persist uploaded resume safely using randomized filename confined to uploads/
    if (result.data.resume && req.file) {
      const targetPath = path.resolve(UPLOADS_DIR, result.data.resume.storedName);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).type('html').send(
          renderErrorPage({
            heading: 'Upload Rejected',
            message: 'The uploaded file path could not be validated safely.',
          }),
        );
        return;
      }
      fs.writeFileSync(targetPath, req.file.buffer, { mode: 0o640 });
    }

    // Rotate session ID and CSRF token on successful registration (mirrors session_regenerate_id)
    const newSessionId = crypto.randomBytes(24).toString('hex');
    sessions.delete(session.id);
    sessions.set(newSessionId, {
      id: newSessionId,
      csrfToken: crypto.randomBytes(32).toString('hex'),
      registeredFreelancer: result.data,
      updatedAt: Date.now(),
    });
    setSessionCookie(req, res, newSessionId);

    res.redirect(303, '/confirmation.php');
  });
});

// Confirmation page (confirmation.php)
app.get('/confirmation.php', (req, res) => {
  const session = getOrCreateSession(req, res);
  res.status(200).type('html').send(
    renderConfirmationPage(session.registeredFreelancer ?? null),
  );
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`FreelanceHub server running at http://localhost:${PORT}`);
});
