import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const SESSION_SIGNING_KEY = process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const AUTH_STORE_DIR = path.resolve(__dirname, '.data');
const AUTH_STORE_FILE = path.join(AUTH_STORE_DIR, 'admin-auth.json');
const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;

const revokedTokenIds = new Set<string>();

interface StoredAdminCredential {
  algorithm: 'scrypt';
  salt: string;
  hash: string;
  envFingerprint: string;
  source: 'setup' | 'changed';
  updatedAt: string;
  version: number;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}
const loginAttempts = new Map<string, RateLimitEntry>();

function checkRateLimit(bucket: string, maxAttempts = 15): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(bucket);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(bucket, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (entry.count >= maxAttempts) {
    return false;
  }
  entry.count += 1;
  return true;
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function getEnvFingerprint(): string {
  const envPass = getEnvPasscode();
  if (!envPass) return '';
  return crypto.createHash('sha256').update(envPass, 'utf8').digest('hex');
}

function constantTimeStringMatch(submitted: string, expected: string): boolean {
  const hashA = crypto.createHash('sha256').update(submitted, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPasswordScrypt(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPasswordScrypt(password: string, salt: string, expectedHex: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function loadStoredCredential(): StoredAdminCredential | null {
  try {
    if (!fs.existsSync(AUTH_STORE_FILE)) return null;
    const raw = fs.readFileSync(AUTH_STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredAdminCredential>;
    if (
      parsed.algorithm !== 'scrypt' ||
      typeof parsed.salt !== 'string' ||
      typeof parsed.hash !== 'string' ||
      typeof parsed.envFingerprint !== 'string' ||
      (parsed.source !== 'setup' && parsed.source !== 'changed') ||
      typeof parsed.updatedAt !== 'string'
    ) {
      return null;
    }
    return {
      algorithm: 'scrypt',
      salt: parsed.salt,
      hash: parsed.hash,
      envFingerprint: parsed.envFingerprint,
      source: parsed.source,
      updatedAt: parsed.updatedAt,
      version: typeof parsed.version === 'number' ? parsed.version : 1,
    };
  } catch {
    return null;
  }
}

function saveStoredCredential(credential: StoredAdminCredential, exclusive = false): void {
  fs.mkdirSync(AUTH_STORE_DIR, { recursive: true, mode: 0o700 });
  const serialized = JSON.stringify(credential, null, 2);
  if (exclusive) {
    fs.writeFileSync(AUTH_STORE_FILE, serialized, { encoding: 'utf8', mode: 0o600, flag: 'wx' });
    return;
  }
  const tmpFile = path.join(AUTH_STORE_DIR, `admin-auth.${crypto.randomUUID()}.tmp`);
  fs.writeFileSync(tmpFile, serialized, { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpFile, AUTH_STORE_FILE);
}

let inMemoryCredential: StoredAdminCredential | null = loadStoredCredential();
let activeCredentialVersion = inMemoryCredential?.version ?? 1;

interface ActiveAuthState {
  configured: boolean;
  needsSetup: boolean;
  source: 'env' | 'changed' | 'setup' | 'none';
  updatedAt: string | null;
}

function getActiveAuthState(): ActiveAuthState {
  const envPass = getEnvPasscode();
  const currentEnvFp = getEnvFingerprint();
  const stored = inMemoryCredential;

  // A stored scrypt hash takes precedence if it matches the current env secret fingerprint
  // (covers dashboard Change Password overrides and first-run setup when env is unset).
  // Setting or changing ADMIN_PASSCODE in Secrets changes currentEnvFp and automatically overrides.
  if (stored && stored.envFingerprint === currentEnvFp) {
    return {
      configured: true,
      needsSetup: false,
      source: stored.source,
      updatedAt: stored.updatedAt,
    };
  }

  if (envPass.length > 0) {
    return {
      configured: true,
      needsSetup: false,
      source: 'env',
      updatedAt: null,
    };
  }

  return {
    configured: false,
    needsSetup: true,
    source: 'none',
    updatedAt: null,
  };
}

function verifyAgainstActiveCredential(submitted: string): boolean {
  const state = getActiveAuthState();
  if (!state.configured) return false;

  if (state.source === 'changed' || state.source === 'setup') {
    if (!inMemoryCredential) return false;
    return verifyPasswordScrypt(submitted, inMemoryCredential.salt, inMemoryCredential.hash);
  }

  const envPass = getEnvPasscode();
  if (!envPass) return false;
  return constantTimeStringMatch(submitted, envPass);
}

interface AdminTokenPayload {
  jti: string;
  role: 'admin';
  ver: number;
  iat: number;
  exp: number;
}

function signAdminToken(): { token: string; expiresAt: number } {
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;
  const payload: AdminTokenPayload = {
    jti: crypto.randomUUID(),
    role: 'admin',
    ver: activeCredentialVersion,
    iat: now,
    exp: expiresAt,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encodedPayload)
    .digest('base64url');
  return { token: `${encodedPayload}.${signature}`, expiresAt };
}

function verifyAdminToken(token: string | undefined): AdminTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encodedPayload)
    .digest('base64url');

  const sigBufA = Buffer.from(signature, 'utf8');
  const sigBufB = Buffer.from(expectedSig, 'utf8');
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as AdminTokenPayload;
    if (
      payload.role !== 'admin' ||
      typeof payload.exp !== 'number' ||
      typeof payload.jti !== 'string' ||
      typeof payload.ver !== 'number'
    ) {
      return null;
    }
    if (payload.ver !== activeCredentialVersion) {
      return null;
    }
    if (Date.now() > payload.exp || revokedTokenIds.has(payload.jti)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function extractBearerToken(req: express.Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim();
}

function validateNewPasscode(passcode: string): string | null {
  if (!passcode) {
    return 'Please enter a password.';
  }
  if (passcode.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`;
  }
  if (passcode.length > MAX_PASSWORD_LENGTH) {
    return `Password must be no more than ${MAX_PASSWORD_LENGTH} characters long.`;
  }
  return null;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    const state = getActiveAuthState();
    res.json({
      ok: true,
      adminPasscodeConfigured: state.configured,
      needsSetup: state.needsSetup,
    });
  });

  app.get('/api/admin/status', (_req, res) => {
    const state = getActiveAuthState();
    res.json({
      ok: true,
      configured: state.configured,
      needsSetup: state.needsSetup,
      source: state.source,
      updatedAt: state.updatedAt,
    });
  });

  // One-time first-run setup when ADMIN_PASSCODE secret is unset and no hash exists yet
  app.post('/api/admin/setup', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`setup:${clientIp}`, 10)) {
      res.status(429).json({
        ok: false,
        errorCode: 'RATE_LIMITED',
        message: 'Too many setup attempts. Please wait 15 minutes and try again.',
      });
      return;
    }

    const state = getActiveAuthState();
    if (!state.needsSetup) {
      res.status(409).json({
        ok: false,
        errorCode: 'ALREADY_CONFIGURED',
        message: 'An admin password is already configured. Please sign in normally.',
      });
      return;
    }

    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword.trim() : '';
    const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword.trim() : '';

    const validationError = validateNewPasscode(newPassword);
    if (validationError) {
      res.status(400).json({ ok: false, errorCode: 'INVALID_NEW_PASSWORD', message: validationError });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({
        ok: false,
        errorCode: 'PASSWORD_MISMATCH',
        message: 'New password and confirmation do not match.',
      });
      return;
    }

    const { salt, hash } = hashPasswordScrypt(newPassword);
    const nextVersion = activeCredentialVersion + 1;
    const credential: StoredAdminCredential = {
      algorithm: 'scrypt',
      salt,
      hash,
      envFingerprint: getEnvFingerprint(),
      source: 'setup',
      updatedAt: new Date().toISOString(),
      version: nextVersion,
    };

    try {
      saveStoredCredential(credential, true);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === 'EEXIST') {
        inMemoryCredential = loadStoredCredential();
        res.status(409).json({
          ok: false,
          errorCode: 'ALREADY_CONFIGURED',
          message: 'An admin password was already set. Please sign in with it.',
        });
        return;
      }
      res.status(500).json({
        ok: false,
        errorCode: 'STORAGE_ERROR',
        message: 'Could not save the admin password securely on the server.',
      });
      return;
    }

    inMemoryCredential = credential;
    activeCredentialVersion = nextVersion;

    const { token, expiresAt } = signAdminToken();
    res.status(201).json({
      ok: true,
      token,
      expiresAt,
      updatedAt: credential.updatedAt,
      message: 'Admin password set securely. You are now signed in.',
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`login:${clientIp}`, 15)) {
      res.status(429).json({
        ok: false,
        errorCode: 'RATE_LIMITED',
        message: 'Too many login attempts. Please wait 15 minutes and try again.',
      });
      return;
    }

    const state = getActiveAuthState();
    if (!state.configured) {
      res.status(503).json({
        ok: false,
        errorCode: 'SECRET_NOT_CONFIGURED',
        needsSetup: true,
        message: 'No admin password is configured yet. Set an initial admin password or configure ADMIN_PASSCODE in Google AI Studio Settings → Secrets.',
      });
      return;
    }

    const submitted = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!submitted) {
      res.status(400).json({
        ok: false,
        errorCode: 'EMPTY_PASSCODE',
        message: 'Please enter the admin password.',
      });
      return;
    }

    if (!verifyAgainstActiveCredential(submitted)) {
      res.status(401).json({
        ok: false,
        errorCode: 'INVALID_PASSCODE',
        message: 'Incorrect admin password. Please verify and try again.',
      });
      return;
    }

    const { token, expiresAt } = signAdminToken();
    res.json({ ok: true, token, expiresAt });
  });

  app.post('/api/admin/change-password', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`change:${clientIp}`, 15)) {
      res.status(429).json({
        ok: false,
        errorCode: 'RATE_LIMITED',
        message: 'Too many password change attempts. Please wait 15 minutes and try again.',
      });
      return;
    }

    const token = extractBearerToken(req);
    const payload = verifyAdminToken(token);
    if (!payload) {
      res.status(401).json({
        ok: false,
        errorCode: 'UNAUTHORIZED',
        message: 'Your admin session has expired. Please log in again.',
      });
      return;
    }

    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword.trim() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword.trim() : '';
    const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword.trim() : '';

    if (!currentPassword) {
      res.status(400).json({
        ok: false,
        errorCode: 'EMPTY_CURRENT_PASSWORD',
        message: 'Please enter your current admin password.',
      });
      return;
    }

    if (!verifyAgainstActiveCredential(currentPassword)) {
      res.status(401).json({
        ok: false,
        errorCode: 'INVALID_CURRENT_PASSWORD',
        message: 'Your current password is incorrect.',
      });
      return;
    }

    const validationError = validateNewPasscode(newPassword);
    if (validationError) {
      res.status(400).json({
        ok: false,
        errorCode: 'INVALID_NEW_PASSWORD',
        message: validationError,
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      res.status(400).json({
        ok: false,
        errorCode: 'PASSWORD_MISMATCH',
        message: 'New password and confirmation do not match.',
      });
      return;
    }

    if (constantTimeStringMatch(newPassword, currentPassword)) {
      res.status(400).json({
        ok: false,
        errorCode: 'SAME_PASSWORD',
        message: 'New password must be different from your current password.',
      });
      return;
    }

    const { salt, hash } = hashPasswordScrypt(newPassword);
    const nextVersion = activeCredentialVersion + 1;
    const credential: StoredAdminCredential = {
      algorithm: 'scrypt',
      salt,
      hash,
      envFingerprint: getEnvFingerprint(),
      source: 'changed',
      updatedAt: new Date().toISOString(),
      version: nextVersion,
    };

    try {
      saveStoredCredential(credential, false);
    } catch {
      res.status(500).json({
        ok: false,
        errorCode: 'STORAGE_ERROR',
        message: 'Could not save the new password on the server. Please try again.',
      });
      return;
    }

    // Revoke previous token and rotate credential version so all old sessions are invalidated
    revokedTokenIds.add(payload.jti);
    inMemoryCredential = credential;
    activeCredentialVersion = nextVersion;

    const { token: freshToken, expiresAt } = signAdminToken();
    res.json({
      ok: true,
      token: freshToken,
      expiresAt,
      source: credential.source,
      updatedAt: credential.updatedAt,
      message: 'Admin password changed successfully. Your previous password no longer works.',
    });
  });

  app.get('/api/admin/session', (req, res) => {
    const token = extractBearerToken(req);
    const payload = verifyAdminToken(token);
    if (!payload) {
      res.status(401).json({ ok: false, authenticated: false });
      return;
    }
    const state = getActiveAuthState();
    res.json({
      ok: true,
      authenticated: true,
      expiresAt: payload.exp,
      passwordSource: state.source,
      passwordUpdatedAt: state.updatedAt,
    });
  });

  app.post('/api/admin/logout', (req, res) => {
    const token = extractBearerToken(req);
    const payload = verifyAdminToken(token);
    if (payload) {
      revokedTokenIds.add(payload.jti);
    }
    res.json({ ok: true });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`A&S Foods server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start A&S Foods server:', err);
  process.exit(1);
});
