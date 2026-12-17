import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { readDatabase, writeDatabase } from './storage';

const SESSION_SIGNING_KEY =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

interface SessionEntry {
  email: string;
  expiresAt: number;
}

const activeSessions = new Map<string, SessionEntry>();
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

export function isEnvAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

export function isAdminConfigured(): boolean {
  if (isEnvAdminConfigured()) return true;
  const db = readDatabase();
  return db.adminAuth !== null;
}

export function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyAdminCredentials(email: string, password: string): { ok: boolean; adminEmail?: string } {
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (envPass && envPass.length > 0) {
    const matched = safeEqualStrings(password, envPass);
    return matched ? { ok: true, adminEmail: email.trim() || 'admin@company.local' } : { ok: false };
  }

  const db = readDatabase();
  if (!db.adminAuth) {
    return { ok: false };
  }

  const emailMatches = db.adminAuth.email.toLowerCase() === email.trim().toLowerCase();
  if (!emailMatches) {
    return { ok: false };
  }

  const computed = hashPassword(password, db.adminAuth.salt);
  const hashMatches = safeEqualStrings(computed.hash, db.adminAuth.passwordHash);
  return hashMatches ? { ok: true, adminEmail: db.adminAuth.email } : { ok: false };
}

export function claimFirstRunAdmin(email: string, password: string): { ok: boolean; error?: string; adminEmail?: string } {
  if (isEnvAdminConfigured()) {
    return { ok: false, error: 'Admin access is already configured by server environment settings.' };
  }
  const db = readDatabase();
  if (db.adminAuth !== null) {
    return { ok: false, error: 'Client admin account has already been set up. Please sign in.' };
  }

  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Enter a valid email address for the client account.' };
  }
  if (password.length < 8 || password.length > 128) {
    return { ok: false, error: 'Password must be between 8 and 128 characters.' };
  }

  const { salt, hash } = hashPassword(password);
  db.adminAuth = {
    email: cleanEmail,
    salt,
    passwordHash: hash,
    claimedAt: new Date().toISOString(),
  };
  writeDatabase(db);
  return { ok: true, adminEmail: cleanEmail };
}

export function issueSessionToken(email: string): string {
  const nonce = crypto.randomBytes(24).toString('hex');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(`${nonce}:${email}`)
    .digest('hex');
  const token = `${nonce}.${sig}`;
  activeSessions.set(token, {
    email,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return token;
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

export function verifySessionToken(token: string | null): SessionEntry | null {
  if (!token) return null;
  const session = activeSessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    activeSessions.delete(token);
    return null;
  }

  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const nonce = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(`${nonce}:${session.email}`)
    .digest('hex');

  if (!safeEqualStrings(sig, expectedSig)) {
    activeSessions.delete(token);
    return null;
  }
  return session;
}

export function revokeSessionToken(token: string | null): void {
  if (token) {
    activeSessions.delete(token);
  }
}

export function checkAuthRateLimit(ip: string): boolean {
  const now = Date.now();
  const key = ip || 'unknown';
  const existing = rateLimitMap.get(key);
  if (!existing || now > existing.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (existing.count >= 20) {
    return false;
  }
  existing.count += 1;
  return true;
}

export interface AuthenticatedRequest extends Request {
  adminEmail?: string;
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Authentication required. Please log in to edit site content.' });
    return;
  }
  req.adminEmail = session.email;
  next();
}
