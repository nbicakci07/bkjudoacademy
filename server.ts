import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { initialGymData } from './src/initialData';
import { GymData, BackupSnapshot } from './src/types';
import {
  initDatabase,
  getGymDataFromPg,
  saveGymDataToPg,
  addSecurityLogPg,
  getSecurityLogsPg,
  clearSecurityLogsPg,
  getDbStatus,
} from './src/lib/db';

import { encryptData, decryptData } from './src/lib/encryption';

const ENC_DATA_FILE = path.join(process.cwd(), 'gym_data.enc');
const LEGACY_JSON_FILE = path.join(process.cwd(), 'gym_data.json');

// Media Storage Directories - in /public/uploads so static assets are directly served
const PUBLIC_DIR = path.join(process.cwd(), 'public');
const PUBLIC_UPLOADS_DIR = path.join(PUBLIC_DIR, 'uploads');
const LEGACY_UPLOADS_DIR = path.join(process.cwd(), 'uploads');

const UPLOADS_DIR = PUBLIC_UPLOADS_DIR;
const MEMBER_PHOTOS_DIR = path.join(UPLOADS_DIR, 'member-photos');
const INSTRUCTOR_PHOTOS_DIR = path.join(UPLOADS_DIR, 'instructor-photos');
const SITE_ASSETS_DIR = path.join(UPLOADS_DIR, 'site-assets');

function ensureDirectories() {
  if (!fs.existsSync(PUBLIC_DIR)) fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  if (!fs.existsSync(MEMBER_PHOTOS_DIR)) fs.mkdirSync(MEMBER_PHOTOS_DIR, { recursive: true });
  if (!fs.existsSync(INSTRUCTOR_PHOTOS_DIR)) fs.mkdirSync(INSTRUCTOR_PHOTOS_DIR, { recursive: true });
  if (!fs.existsSync(SITE_ASSETS_DIR)) fs.mkdirSync(SITE_ASSETS_DIR, { recursive: true });

  // Sync any legacy uploads if present
  if (fs.existsSync(LEGACY_UPLOADS_DIR) && LEGACY_UPLOADS_DIR !== UPLOADS_DIR) {
    try {
      const copyRecursive = (src: string, dest: string) => {
        if (!fs.existsSync(src)) return;
        if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
        const entries = fs.readdirSync(src, { withFileTypes: true });
        for (const entry of entries) {
          const srcPath = path.join(src, entry.name);
          const destPath = path.join(dest, entry.name);
          if (entry.isDirectory()) {
            copyRecursive(srcPath, destPath);
          } else if (!fs.existsSync(destPath)) {
            fs.copyFileSync(srcPath, destPath);
          }
        }
      };
      copyRecursive(LEGACY_UPLOADS_DIR, UPLOADS_DIR);
    } catch (e) {
      console.warn('⚠️ Legacy upload sync warning:', e);
    }
  }
}

// Initialize directories on server boot
ensureDirectories();

/**
 * Saves a base64 image data string into a file in /public/uploads and returns its clean URL
 */
function saveBase64ToFile(base64Data: string, prefix: string, category: 'member-photos' | 'site-assets' | 'instructor-photos'): string {
  try {
    ensureDirectories();
    let ext = '.webp';
    if (base64Data.includes('image/png')) ext = '.png';
    else if (base64Data.includes('image/jpeg') || base64Data.includes('image/jpg')) ext = '.jpg';
    else if (base64Data.includes('image/gif')) ext = '.gif';
    else if (base64Data.includes('image/svg+xml')) ext = '.svg';

    const cleanBaseName = prefix.replace(/[^a-zA-Z0-9_ -]/g, '').replace(/\s+/g, '_') || 'gorsel';
    const fileName = `${cleanBaseName}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}${ext}`;
    
    let targetDir = SITE_ASSETS_DIR;
    if (category === 'member-photos') targetDir = MEMBER_PHOTOS_DIR;
    else if (category === 'instructor-photos') targetDir = INSTRUCTOR_PHOTOS_DIR;

    const filePath = path.join(targetDir, fileName);
    const rawBase64 = base64Data.replace(/^data:image\/\w+;base64,/, '').replace(/^data:application\/\w+;base64,/, '');
    fs.writeFileSync(filePath, Buffer.from(rawBase64, 'base64'));

    return `/uploads/${category}/${fileName}`;
  } catch (err) {
    console.error('❌ Base64 dosya dönüştürme hatası:', err);
    return base64Data;
  }
}

/**
 * Strips heavy Base64 strings from gymData and converts them to /public/uploads/ files.
 * This drastically reduces database payload and JSON size by up to 95%!
 */
function migrateBase64ImagesToFiles(gymData: GymData): { gymData: GymData; convertedCount: number } {
  let count = 0;
  if (!gymData) return { gymData, convertedCount: 0 };

  // 1. Members
  if (Array.isArray(gymData.members)) {
    gymData.members.forEach((m) => {
      if (m.photoUrl && m.photoUrl.startsWith('data:image/')) {
        m.photoUrl = saveBase64ToFile(m.photoUrl, `member_${m.id}`, 'member-photos');
        count++;
      }
    });
  }

  // 2. Instructors
  if (Array.isArray(gymData.instructors)) {
    gymData.instructors.forEach((i) => {
      if (i.photoUrl && i.photoUrl.startsWith('data:image/')) {
        i.photoUrl = saveBase64ToFile(i.photoUrl, `sensei_${i.id}`, 'instructor-photos');
        count++;
      }
    });
  }

  // 3. Branches
  if (Array.isArray(gymData.branches)) {
    gymData.branches.forEach((b) => {
      if (b.imageUrl && b.imageUrl.startsWith('data:image/')) {
        b.imageUrl = saveBase64ToFile(b.imageUrl, `sube_${b.id}`, 'site-assets');
        count++;
      }
    });
  }

  // 4. Settings & Visitor Content
  if (gymData.settings) {
    if (gymData.settings.logoUrl && gymData.settings.logoUrl.startsWith('data:image/')) {
      gymData.settings.logoUrl = saveBase64ToFile(gymData.settings.logoUrl, 'kulup_logo', 'site-assets');
      count++;
    }
    if (gymData.settings.faviconUrl && gymData.settings.faviconUrl.startsWith('data:image/')) {
      gymData.settings.faviconUrl = saveBase64ToFile(gymData.settings.faviconUrl, 'kulup_favicon', 'site-assets');
      count++;
    }
    if (gymData.settings.visitorContent) {
      const vc = gymData.settings.visitorContent;
      if (vc.aboutImageUrl && vc.aboutImageUrl.startsWith('data:image/')) {
        vc.aboutImageUrl = saveBase64ToFile(vc.aboutImageUrl, 'hakkimizda', 'site-assets');
        count++;
      }
      if (vc.aboutModal?.imageUrl && vc.aboutModal.imageUrl.startsWith('data:image/')) {
        vc.aboutModal.imageUrl = saveBase64ToFile(vc.aboutModal.imageUrl, 'hakkimizda_modal', 'site-assets');
        count++;
      }
    }
  }

  return { gymData, convertedCount: count };
}

function sanitizeGymData(gymData: GymData): GymData {
  if (!gymData.contactMessages) gymData.contactMessages = [];
  if (!gymData.expenses) gymData.expenses = [];
  if (!gymData.branches) gymData.branches = [];
  if (!gymData.instructors) gymData.instructors = [];
  if (!gymData.members) gymData.members = [];
  if (!gymData.schedule) gymData.schedule = [];
  if (!gymData.payments) gymData.payments = [];
  if (!gymData.bodyMeasurements) gymData.bodyMeasurements = [];
  if (!gymData.backups) gymData.backups = [];
  if (!gymData.notifications) gymData.notifications = [];

  // Migrate any base64 images into physical files
  const { convertedCount } = migrateBase64ImagesToFiles(gymData);
  if (convertedCount > 0) {
    console.log(`⚡ ${convertedCount} adet Base64 görsel başarıyla /public/uploads klasörüne taşındı ve veritabanı hafifletildi.`);
  }

  return gymData;
}

// Helper to load data from PostgreSQL (with encrypted local file fallback)
async function fetchGymData(): Promise<GymData> {
  let pgData = await getGymDataFromPg();
  if (pgData) {
    pgData = sanitizeGymData(pgData);
    // Asynchronously update local encrypted backup without blocking
    try {
      const encrypted = encryptData(JSON.stringify(pgData));
      fs.writeFileSync(ENC_DATA_FILE, encrypted, 'utf-8');
      if (fs.existsSync(LEGACY_JSON_FILE)) {
        fs.unlinkSync(LEGACY_JSON_FILE); // Remove unencrypted legacy file
      }
    } catch (e) {
      console.warn('⚠️ Şifreli yerel yedek senkronizasyon uyarısı:', e);
    }
    return pgData;
  }

  // 1. Local Encrypted .enc fallback
  try {
    if (fs.existsSync(ENC_DATA_FILE)) {
      const rawEncrypted = fs.readFileSync(ENC_DATA_FILE, 'utf-8');
      const decryptedJson = decryptData(rawEncrypted);
      let parsed = JSON.parse(decryptedJson);
      parsed = sanitizeGymData(parsed);
      // Non-blocking sync to PostgreSQL in background
      saveGymDataToPg(parsed).catch(() => {});
      return parsed;
    }
  } catch (err) {
    console.warn('⚠️ gym_data.enc okunup çözülemedi (geçersiz veya eski format), yeniden oluşturulacak:', err);
    try {
      if (fs.existsSync(ENC_DATA_FILE)) {
        fs.unlinkSync(ENC_DATA_FILE);
      }
    } catch (_) {}
  }

  // 2. Migration: Convert legacy unencrypted gym_data.json to gym_data.enc
  try {
    if (fs.existsSync(LEGACY_JSON_FILE)) {
      console.log('🔒 Eski unencrypted gym_data.json bulundu. AES-256-GCM ile şifrelenerek gym_data.enc dosyasına dönüştürülüyor...');
      const raw = fs.readFileSync(LEGACY_JSON_FILE, 'utf-8');
      let parsed = JSON.parse(raw);
      parsed = sanitizeGymData(parsed);

      const encrypted = encryptData(JSON.stringify(parsed));
      fs.writeFileSync(ENC_DATA_FILE, encrypted, 'utf-8');
      fs.unlinkSync(LEGACY_JSON_FILE); // Clean up unencrypted file

      saveGymDataToPg(parsed).catch(() => {});
      return parsed;
    }
  } catch (err) {
    console.error('❌ Legacy gym_data.json dönüştürme hatası:', err);
  }

  // 3. Seed initial data as encrypted file
  const initialEncrypted = encryptData(JSON.stringify(initialGymData));
  fs.writeFileSync(ENC_DATA_FILE, initialEncrypted, 'utf-8');
  saveGymDataToPg(initialGymData).catch(() => {});
  return initialGymData;
}

// Helper to save data to PostgreSQL & Encrypted File
async function saveGymData(data: GymData) {
  await saveGymDataToPg(data);
  try {
    const encrypted = encryptData(JSON.stringify(data));
    fs.writeFileSync(ENC_DATA_FILE, encrypted, 'utf-8');
    if (fs.existsSync(LEGACY_JSON_FILE)) {
      fs.unlinkSync(LEGACY_JSON_FILE); // Remove unencrypted file if present
    }
  } catch (err) {
    console.error('❌ gym_data.enc şifreli dosyaya yazma hatası:', err);
  }
}

// --- SERVER-SIDE AUTHENTICATION & SECURITY HELPERS ---
const JWT_SECRET: string = (() => {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.trim().length >= 16) {
    return secret;
  }
  if (process.env.DATA_ENCRYPTION_KEY && process.env.DATA_ENCRYPTION_KEY.trim().length >= 16) {
    return process.env.DATA_ENCRYPTION_KEY;
  }
  console.warn(
    '⚠️ GÜVENLİK BİLGİLENDİRMESİ: .env dosyasında JWT_SECRET tanımlanmamış. Güvenlik amacıyla bellek-içi kriptografik rastgele anahtar üretildi.'
  );
  return crypto.randomBytes(32).toString('hex');
})();

const LEGACY_SALT = 'BK_JUDO_ACADEMY_SECURE_SALT_2026';

export interface SessionPayload {
  role: 'super_admin' | 'branch_admin' | 'instructor';
  branchId: string;
  name: string;
  instructorId?: string;
  exp: number;
}

export interface PasswordVerifyResult {
  valid: boolean;
  needsRehash: boolean;
}

/**
 * Modern v2 Password Hash with Cryptographically Secure Dynamic Salt (PBKDF2-SHA256, 100,000 rounds)
 * Format: v2$pbkdf2$<salt_hex>$<hash_hex>
 */
function hashPasswordServer(plainText: string): string {
  if (!plainText) return '';
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.pbkdf2Sync(plainText, Buffer.from(salt, 'hex'), 100000, 32, 'sha256');
  return `v2$pbkdf2$${salt}$${derivedKey.toString('hex')}`;
}

/**
 * Verifies password with timing-safe comparison, supporting:
 * 1. Modern v2 PBKDF2 with unique per-password dynamic salt
 * 2. Legacy v1 SHA-256 with static salt (triggers automatic transparent re-hash)
 * 3. Legacy plain text (triggers automatic transparent re-hash)
 */
function verifyPasswordServer(plainText: string, expectedHashOrPlain?: string): PasswordVerifyResult {
  if (!plainText || !expectedHashOrPlain) return { valid: false, needsRehash: false };

  // 1. Modern v2 PBKDF2 format (v2$pbkdf2$<salt_hex>$<hash_hex>)
  if (expectedHashOrPlain.startsWith('v2$pbkdf2$')) {
    const parts = expectedHashOrPlain.split('$');
    if (parts.length === 4) {
      const [, , saltHex, expectedHashHex] = parts;
      try {
        const derivedKey = crypto.pbkdf2Sync(plainText, Buffer.from(saltHex, 'hex'), 100000, 32, 'sha256');
        const expectedBuf = Buffer.from(expectedHashHex, 'hex');
        if (derivedKey.length === expectedBuf.length && crypto.timingSafeEqual(derivedKey, expectedBuf)) {
          return { valid: true, needsRehash: false };
        }
      } catch (err) {
        console.error('PBKDF2 server verification error:', err);
      }
    }
  }

  // 2. Legacy v1 SHA-256 with static salt (backward compatibility)
  try {
    const legacyHash = crypto.createHash('sha256').update(plainText + LEGACY_SALT).digest('hex');
    if (legacyHash === expectedHashOrPlain) {
      return { valid: true, needsRehash: true };
    }
  } catch {}

  // 3. Legacy plain text fallback (backward compatibility)
  if (plainText === expectedHashOrPlain) {
    return { valid: true, needsRehash: true };
  }

  return { valid: false, needsRehash: false };
}

function generateSessionToken(payload: Omit<SessionPayload, 'exp'>): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Date.now() + 24 * 60 * 60 * 1000, // 24 hours validity
  };
  const json = JSON.stringify(fullPayload);
  const base64Data = Buffer.from(json, 'utf8').toString('base64url');
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(base64Data).digest('base64url');
  return `${base64Data}.${signature}`;
}

function verifySessionToken(token?: string): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [base64Data, signature] = parts;
  const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(base64Data).digest('base64url');
  
  // Constant-time HMAC comparison to prevent timing side-channel attacks
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const json = Buffer.from(base64Data, 'base64url').toString('utf8');
    const payload: SessionPayload = JSON.parse(json);
    if (payload.exp && payload.exp < Date.now()) return null; // Expired
    return payload;
  } catch {
    return null;
  }
}

// Server-side brute force rate limit tracking
interface RateLimitTracker {
  failedAttempts: number;
  lockUntil: number;
  lastFailedAt: number;
}
const loginRateLimitMap = new Map<string, RateLimitTracker>();

function checkServerRateLimit(identifier: string, threshold = 3): { isLocked: boolean; remainingSeconds: number } {
  const now = Date.now();
  const entry = loginRateLimitMap.get(identifier);
  if (!entry) return { isLocked: false, remainingSeconds: 0 };
  if (entry.lockUntil > now) {
    return { isLocked: true, remainingSeconds: Math.ceil((entry.lockUntil - now) / 1000) };
  }
  return { isLocked: false, remainingSeconds: 0 };
}

function recordServerFailedAttempt(identifier: string, threshold = 3): { isLocked: boolean; remainingSeconds: number; attempts: number } {
  const now = Date.now();
  let entry = loginRateLimitMap.get(identifier);
  if (!entry || (entry.lockUntil <= now && now - entry.lastFailedAt > 15 * 60 * 1000)) {
    entry = { failedAttempts: 0, lockUntil: 0, lastFailedAt: now };
  }
  entry.failedAttempts += 1;
  entry.lastFailedAt = now;

  let isLocked = false;
  let remainingSeconds = 0;
  if (entry.failedAttempts >= threshold) {
    const extra = entry.failedAttempts - threshold;
    let lockSec = 30;
    if (extra === 1) lockSec = 60;
    else if (extra === 2) lockSec = 120;
    else if (extra >= 3) lockSec = 300;
    entry.lockUntil = now + lockSec * 1000;
    isLocked = true;
    remainingSeconds = lockSec;
  }
  loginRateLimitMap.set(identifier, entry);
  return { isLocked, remainingSeconds, attempts: entry.failedAttempts };
}

function clearServerFailedAttempts(identifier: string) {
  loginRateLimitMap.delete(identifier);
}

// Sanitize gym data on API outputs so unauthorized users/visitors cannot extract admin passwords, private PII, or API keys
function sanitizeGymDataForClient(data: GymData, session: SessionPayload | null): GymData {
  // Clone data to prevent mutating server memory
  const cloned: GymData = JSON.parse(JSON.stringify(data));

  // 1. Super Admin session: full access
  if (session && session.role === 'super_admin') {
    return cloned;
  }

  // 2. Redact sensitive AI keys and admin passwords for all non-super-admin responses
  if (cloned.settings) {
    cloned.settings.superAdminPassword = '••••••••';
    cloned.settings.branchAdminPassword = '••••••••';
    cloned.settings.instructorPassword = '••••••••';
    // AI API keys must NEVER leak to browser clients
    delete (cloned.settings as any).groqApiKey;
    delete (cloned.settings as any).geminiApiKey;
  }

  // Redact branch manager passwords and branch AI keys
  if (Array.isArray(cloned.branches)) {
    cloned.branches.forEach((b) => {
      delete b.geminiApiKey;
      delete b.groqApiKey;
      if (!session || session.role !== 'branch_admin' || session.branchId !== b.id) {
        delete b.managerPassword;
      }
    });
  }

  // Redact instructor passwords
  if (Array.isArray(cloned.instructors)) {
    cloned.instructors.forEach((i) => {
      if (!session || session.role !== 'instructor' || session.instructorId !== i.id) {
        delete i.passwordHash;
      }
    });
  }

  // 3. Unauthenticated Visitors (!session):
  // KVKK / GDPR Principle: Public landing page visitors only view public marketing & timetable data
  // (branches, schedule, public instructors, public contact/about settings).
  // Strictly clear all private member, financial, medical and internal administrative records.
  if (!session) {
    cloned.members = [];
    cloned.payments = [];
    cloned.expenses = [];
    cloned.bodyMeasurements = [];
    cloned.backups = [];
    cloned.contactMessages = [];
    cloned.notifications = [];
    if (cloned.settings) {
      delete (cloned.settings as any).superAdminPassword;
      delete (cloned.settings as any).branchAdminPassword;
      delete (cloned.settings as any).instructorPassword;
    }
    return cloned;
  }

  // 4. Instructor Role Isolation
  if (session.role === 'instructor') {
    cloned.expenses = [];
    cloned.backups = [];
    cloned.contactMessages = [];
    return cloned;
  }

  // 5. Branch Admin Role Isolation (Horizontal Multi-Tenant Privacy)
  if (session.role === 'branch_admin') {
    cloned.backups = [];
    const bId = session.branchId;
    if (bId && bId !== 'all') {
      cloned.members = (cloned.members || []).filter((m) => m.branchId === bId);
      cloned.payments = (cloned.payments || []).filter((p) => p.branchId === bId);
      cloned.expenses = (cloned.expenses || []).filter((e) => e.branchId === bId);
      cloned.schedule = (cloned.schedule || []).filter((s) => s.branchId === bId);
      const branchMemberIds = new Set(cloned.members.map((m) => m.id));
      cloned.bodyMeasurements = (cloned.bodyMeasurements || []).filter((bm) => branchMemberIds.has(bm.memberId));
    }
    return cloned;
  }

  return cloned;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Security: Trust reverse proxy (Cloud Run, Nginx) so client IP and rate-limiting function correctly
  app.set('trust proxy', 1);

  // Security: Disable X-Powered-By header to prevent technology fingerprinting
  app.disable('x-powered-by');

  // Security: Standard security HTTP headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    next();
  });

  app.use(express.json({ limit: '10mb' }));

  // Serve uploaded images statically directly from /public/uploads with client caching and SVG CSP protection
  const staticCacheOptions = {
    maxAge: '7d',
    immutable: true,
    setHeaders: (res: express.Response, filePath: string) => {
      if (filePath.toLowerCase().endsWith('.svg')) {
        // Prevent SVG executing scripts in browser context (Stored XSS mitigation)
        res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
      }
    },
  };
  app.use('/uploads', express.static(PUBLIC_UPLOADS_DIR, staticCacheOptions));
  app.use('/public/uploads', express.static(PUBLIC_UPLOADS_DIR, staticCacheOptions));
  if (fs.existsSync(LEGACY_UPLOADS_DIR) && LEGACY_UPLOADS_DIR !== PUBLIC_UPLOADS_DIR) {
    app.use('/uploads', express.static(LEGACY_UPLOADS_DIR, staticCacheOptions));
  }

  // Security: Server-side Authentication & Authorization Middleware
  function extractSessionFromRequest(req: express.Request): SessionPayload | null {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.substring(7)
      : (req.body?.token || (req.query?.token as string));
    return verifySessionToken(token);
  }

  function requireAuth(allowedRoles?: ('super_admin' | 'branch_admin' | 'instructor')[]) {
    return (req: express.Request, res: express.Response, next: express.NextFunction) => {
      const session = extractSessionFromRequest(req);
      if (!session) {
        return res.status(401).json({
          success: false,
          error: 'Yetkisiz erişim: Lütfen geçerli bir oturum anahtarı ile giriş yapınız.',
        });
      }
      if (allowedRoles && !allowedRoles.includes(session.role)) {
        return res.status(403).json({
          success: false,
          error: 'Erişim engellendi: Bu işlem için yetkiniz bulunmamaktadır.',
        });
      }
      (req as any).userSession = session;
      next();
    };
  }

  // --- IP / SESSION BASED SLIDING WINDOW RATE LIMITER ---
  interface SlidingRateLimitConfig {
    windowMs: number;
    maxRequests: number;
    message: string;
  }

  function createSlidingRateLimiter(config: SlidingRateLimitConfig) {
    const ipMap = new Map<string, { count: number; resetTime: number }>();

    // Cleanup stale entries every 3 minutes
    setInterval(() => {
      const now = Date.now();
      for (const [ip, record] of ipMap.entries()) {
        if (record.resetTime <= now) {
          ipMap.delete(ip);
        }
      }
    }, 3 * 60 * 1000).unref();

    return (req: express.Request, res: express.Response, next: express.NextFunction) => {
      const now = Date.now();
      const clientIp = req.ip || (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || 'unknown';
      const entry = ipMap.get(clientIp);

      if (!entry || entry.resetTime <= now) {
        ipMap.set(clientIp, { count: 1, resetTime: now + config.windowMs });
        return next();
      }

      entry.count += 1;
      if (entry.count > config.maxRequests) {
        const retryAfterSec = Math.max(1, Math.ceil((entry.resetTime - now) / 1000));
        res.setHeader('Retry-After', retryAfterSec.toString());
        return res.status(429).json({
          success: false,
          error: config.message || `Çok fazla istek gönderildi. Lütfen ${retryAfterSec} saniye sonra tekrar deneyin.`,
          retryAfter: retryAfterSec,
        });
      }

      return next();
    };
  }

  // Specialized Rate Limiters
  const contactRateLimiter = createSlidingRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 5,
    message: 'Kısa süre içinde çok fazla iletişim formu gönderildi. Lütfen 15 dakika sonra tekrar deneyiniz.',
  });

  const aiRateLimiter = createSlidingRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 20,
    message: 'Yapay zeka istek kotasına ulaşıldı. Lütfen 1 dakika bekleyiniz.',
  });

  const mediaUploadRateLimiter = createSlidingRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 30,
    message: 'Dosya yükleme sınırına ulaşıldı. Lütfen 1 dakika sonra tekrar deneyiniz.',
  });

  const dataSaveRateLimiter = createSlidingRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 60,
    message: 'Veri güncelleme istek sınırına ulaşıldı. Lütfen biraz bekleyiniz.',
  });

  // Register /api/health FIRST for Cloud Run and ingress probes
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
  });

  // Non-blocking initialization of PostgreSQL database connection & tables
  initDatabase()
    .then(() => fetchGymData())
    .catch((err) => console.warn('⚠️ Arka plan veritabanı başlatma uyarısı:', err?.message));

  // Helper to get category directory
  const getCategoryDir = (category: string) => {
    if (category === 'site-assets') return SITE_ASSETS_DIR;
    if (category === 'instructor-photos') return INSTRUCTOR_PHOTOS_DIR;
    return MEMBER_PHOTOS_DIR;
  };

  // --- MEDIA & FILES STORAGE API ---

  // List files in specific storage directory (Authenticated Staff Only)
  app.get('/api/media/files', requireAuth(['super_admin', 'branch_admin', 'instructor']), (req, res) => {
    try {
      ensureDirectories();
      const rawCategory = (req.query.category as string) || 'member-photos';
      const category = rawCategory === 'site-assets' || rawCategory === 'instructor-photos' ? rawCategory : 'member-photos';
      const targetDir = getCategoryDir(category);

      if (!fs.existsSync(targetDir)) {
        return res.json({ success: true, files: [] });
      }

      const fileNames = fs.readdirSync(targetDir);
      const files = fileNames
        .filter((fn) => !fn.startsWith('.'))
        .map((fileName) => {
          const filePath = path.join(targetDir, fileName);
          const stat = fs.statSync(filePath);
          return {
            fileName,
            category,
            url: `/uploads/${category}/${fileName}`,
            sizeKb: Math.round(stat.size / 1024),
            createdAt: stat.birthtime.toISOString().replace('T', ' ').substring(0, 16),
          };
        });

      files.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      res.json({ success: true, files });
    } catch (error: any) {
      console.error('Media list error:', error);
      res.status(500).json({ success: false, error: 'Medya dosyaları listelenirken bir hata oluştu.' });
    }
  });

  // Upload new image file via base64 JSON payload ("Gözat & Yükle")
  app.post(
    '/api/media/upload',
    mediaUploadRateLimiter,
    requireAuth(['super_admin', 'branch_admin', 'instructor']),
    (req, res) => {
    try {
      ensureDirectories();
      const { category, fileName, fileData } = req.body;
      const targetCategory = category === 'site-assets' || category === 'instructor-photos' ? category : 'member-photos';
      const targetDir = getCategoryDir(targetCategory);

      if (!fileData) {
        return res.status(400).json({ success: false, error: 'Dosya verisi bulunamadı.' });
      }

      let ext = '.webp';
      if (fileName && path.extname(fileName)) {
        ext = path.extname(fileName).toLowerCase();
      } else if (fileData.includes('image/png')) {
        ext = '.png';
      } else if (fileData.includes('image/webp')) {
        ext = '.webp';
      } else if (fileData.includes('image/gif')) {
        ext = '.gif';
      } else if (fileData.includes('image/svg+xml')) {
        ext = '.svg';
      }

      const rawBaseName = fileName
        ? path.basename(fileName, path.extname(fileName))
        : `gorsel_${Date.now()}`;
      const cleanBaseName = rawBaseName.replace(/[^a-zA-Z0-9_ -]/g, '').replace(/\s+/g, '_');
      const sanitizedFileName = `${cleanBaseName}_${Date.now()}${ext}`;

      const filePath = path.join(targetDir, sanitizedFileName);
      const base64Content = fileData.replace(/^data:image\/\w+;base64,/, '').replace(/^data:application\/\w+;base64,/, '');
      const buffer = Buffer.from(base64Content, 'base64');

      // Security: Validate image magic bytes and prevent executable/script injection
      const isPng = buffer.length > 4 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
      const isJpeg = buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
      const isGif = buffer.length > 3 && buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46;
      const isWebp = buffer.length > 12 && buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP';

      // Robust SVG Validation: block Stored XSS vectors (embedded scripts, event handlers, JavaScript URIs)
      let isSvgValid = false;
      if (ext === '.svg') {
        const svgContent = buffer.toString('utf-8').toLowerCase();
        const hasSvgTag = svgContent.includes('<svg') && svgContent.includes('</svg>');
        const dangerousPatterns = [
          '<script',
          'javascript:',
          'data:text/html',
          'onload=',
          'onerror=',
          'onclick=',
          'onmouseover=',
          'onfocus=',
          'xlink:href="data:',
          'xlink:href="javascript:',
          '<foreignobject',
          '<iframe',
          '<object',
          '<embed',
        ];
        const hasDangerousContent = dangerousPatterns.some((p) => svgContent.includes(p));
        if (hasSvgTag && !hasDangerousContent) {
          isSvgValid = true;
        }
      }

      if (!isPng && !isJpeg && !isGif && !isWebp && !isSvgValid) {
        return res.status(400).json({
          success: false,
          error: 'Güvenlik Uyarısı: Sadece geçerli ve güvenli görsel formatları (PNG, JPEG, WebP, GIF, SVG) yüklenebilir.',
        });
      }

      fs.writeFileSync(filePath, buffer);

      const stat = fs.statSync(filePath);
      const fileObj = {
        fileName: sanitizedFileName,
        category: targetCategory,
        url: `/uploads/${targetCategory}/${sanitizedFileName}`,
        sizeKb: Math.round(stat.size / 1024),
        createdAt: stat.birthtime.toISOString().replace('T', ' ').substring(0, 16),
      };

      res.json({ success: true, file: fileObj, message: 'Görsel /public/uploads/ klasörüne kaydedildi.' });
    } catch (error: any) {
      console.error('Media upload error:', error);
      res.status(500).json({ success: false, error: 'Görsel yüklenirken bir hata oluştu.' });
    }
  });

  // Delete image file
  app.post('/api/media/delete', requireAuth(['super_admin', 'branch_admin']), (req, res) => {
    try {
      const { category, fileName } = req.body;
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ success: false, error: 'Gereksiz veya eksik dosya adı.' });
      }
      const targetCategory = category === 'site-assets' || category === 'instructor-photos' ? category : 'member-photos';
      const targetDir = getCategoryDir(targetCategory);
      
      const safeFileName = path.basename(fileName);
      const filePath = path.join(targetDir, safeFileName);

      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        return res.json({ success: true, message: 'Görsel dosyası başarıyla silindi.' });
      } else {
        return res.status(404).json({ success: false, error: 'Dosya bulunamadı.' });
      }
    } catch (error: any) {
      console.error('Media delete error:', error);
      res.status(500).json({ success: false, error: 'Görsel silinirken bir hata oluştu.' });
    }
  });

  // Rename image file
  app.post('/api/media/rename', requireAuth(['super_admin', 'branch_admin']), (req, res) => {
    try {
      const { category, oldFileName, newFileName } = req.body;
      if (!oldFileName || !newFileName || typeof oldFileName !== 'string' || typeof newFileName !== 'string') {
        return res.status(400).json({ success: false, error: 'Eksik veya geçersiz dosya adı.' });
      }
      const targetCategory = category === 'site-assets' || category === 'instructor-photos' ? category : 'member-photos';
      const targetDir = getCategoryDir(targetCategory);

      const safeOldFileName = path.basename(oldFileName);
      const oldPath = path.join(targetDir, safeOldFileName);
      if (!fs.existsSync(oldPath)) {
        return res.status(404).json({ success: false, error: 'Orijinal dosya bulunamadı.' });
      }

      const ext = path.extname(safeOldFileName);
      const rawNew = path.basename(newFileName);
      let cleanNew = rawNew.trim().replace(/[^a-zA-Z0-9_ -]/g, '').replace(/\s+/g, '_');
      if (!cleanNew.endsWith(ext)) {
        cleanNew += ext;
      }

      const newPath = path.join(targetDir, cleanNew);
      fs.renameSync(oldPath, newPath);

      res.json({
        success: true,
        newFileName: cleanNew,
        url: `/uploads/${targetCategory}/${cleanNew}`,
        message: 'Dosya adı güncellendi.',
      });
    } catch (error: any) {
      console.error('Media rename error:', error);
      res.status(500).json({ success: false, error: 'Dosya adı güncellenirken bir hata oluştu.' });
    }
  });

  // --- SERVER-SIDE AUTHENTICATION API ---
  app.post('/api/auth/login', async (req, res) => {
    try {
      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      const { role, password, branchId, instructorId } = req.body;
      const rateLimitKey = `${clientIp}_${role || 'unknown'}_${branchId || 'none'}`;
      const globalIpKey = `global_ip_${clientIp}`;

      // 1. Check Global IP and Targeted Account Rate Limiting
      const globalStatus = checkServerRateLimit(globalIpKey, 10);
      if (globalStatus.isLocked) {
        return res.status(429).json({
          success: false,
          error: `Çok fazla hatalı giriş denemesi yapıldı. Güvenliğiniz için ${globalStatus.remainingSeconds} saniye sonra tekrar deneyiniz.`,
          isLocked: true,
          remainingLockSeconds: globalStatus.remainingSeconds,
        });
      }

      const rateStatus = checkServerRateLimit(rateLimitKey, 3);
      if (rateStatus.isLocked) {
        return res.status(429).json({
          success: false,
          error: `Güvenlik kilidi devrede. Art arda hatalı denemeler sebebiyle ${rateStatus.remainingSeconds} saniye bekleyiniz.`,
          isLocked: true,
          remainingLockSeconds: rateStatus.remainingSeconds,
        });
      }

      const gymData = await fetchGymData();
      let verifyResult: PasswordVerifyResult = { valid: false, needsRehash: false };
      let userName = 'Kullanıcı';
      let resolvedBranchId = 'all';
      let resolvedInstructorId = instructorId;

      if (!gymData.settings.authEnabled) {
        // Auth is disabled in settings
        verifyResult = { valid: true, needsRehash: false };
        userName = role === 'super_admin' ? 'Süper Yönetici' : 'Yönetici';
        resolvedBranchId = role === 'super_admin' ? 'all' : (branchId || 'all');
      } else if (role === 'super_admin') {
        userName = 'Süper Yönetici';
        resolvedBranchId = 'all';
        const expected = gymData.settings.superAdminPassword;
        verifyResult = verifyPasswordServer(password, expected);
      } else if (role === 'branch_admin') {
        const branch = (gymData.branches || []).find((b) => b.id === branchId);
        userName = branch?.managerName || `${branch?.name || 'Şube'} Yöneticisi`;
        resolvedBranchId = branch?.id || branchId || 'b1';
        const expected = branch?.managerPassword || gymData.settings.branchAdminPassword;
        verifyResult = verifyPasswordServer(password, expected);
      } else if (role === 'instructor') {
        const instructor = (gymData.instructors || []).find((i) => i.id === instructorId);
        userName = instructor?.fullName || 'Eğitmen';
        resolvedInstructorId = instructor?.id;
        resolvedBranchId = instructor?.branchId || 'all';
        const expected = instructor?.passwordHash || gymData.settings.instructorPassword;
        verifyResult = verifyPasswordServer(password, expected);
      }

      if (verifyResult.valid) {
        clearServerFailedAttempts(rateLimitKey);
        clearServerFailedAttempts(globalIpKey);

        // Transparent automatic re-hash if legacy password was verified
        if (verifyResult.needsRehash && password) {
          try {
            const upgradedHash = hashPasswordServer(password);
            let hasUpdated = false;

            if (role === 'super_admin') {
              gymData.settings.superAdminPassword = upgradedHash;
              hasUpdated = true;
            } else if (role === 'branch_admin') {
              const branch = (gymData.branches || []).find((b) => b.id === resolvedBranchId);
              if (branch) {
                branch.managerPassword = upgradedHash;
                hasUpdated = true;
              } else if (gymData.settings.branchAdminPassword) {
                gymData.settings.branchAdminPassword = upgradedHash;
                hasUpdated = true;
              }
            } else if (role === 'instructor') {
              const instructor = (gymData.instructors || []).find((i) => i.id === resolvedInstructorId);
              if (instructor) {
                instructor.passwordHash = upgradedHash;
                hasUpdated = true;
              } else if (gymData.settings.instructorPassword) {
                gymData.settings.instructorPassword = upgradedHash;
                hasUpdated = true;
              }
            }

            if (hasUpdated) {
              await saveGymData(gymData);
              await addSecurityLogPg({
                action: 'SECURITY_REHASH_UPGRADE',
                role: role || 'user',
                userName,
                branchId: resolvedBranchId,
                details: 'Kullanıcı parolası eski formattan v2 PBKDF2 dinamik tuzlu güvenli formata otomatik yükseltildi.',
              });
            }
          } catch (rehashErr) {
            console.warn('⚠️ Şifre otomatik yükseltme uyarısı:', rehashErr);
          }
        }

        const token = generateSessionToken({
          role,
          branchId: resolvedBranchId,
          name: userName,
          instructorId: resolvedInstructorId,
        });

        // Audit Log
        await addSecurityLogPg({
          action: 'AUTH_LOGIN_SUCCESS',
          role: role || 'user',
          userName,
          branchId: resolvedBranchId,
          details: `Giriş başarılı (${clientIp}). Süreli oturum anahtarı tahsis edildi.`,
        });

        const sessionPayload: SessionPayload = {
          role,
          branchId: resolvedBranchId,
          name: userName,
          instructorId: resolvedInstructorId,
          exp: Date.now() + 24 * 3600 * 1000,
        };

        const sanitizedData = sanitizeGymDataForClient(gymData, sessionPayload);

        return res.json({
          success: true,
          token,
          user: {
            role,
            branchId: resolvedBranchId,
            name: userName,
            instructorId: resolvedInstructorId,
          },
          data: sanitizedData,
        });
      } else {
        recordServerFailedAttempt(globalIpKey, 10);
        const failRecord = recordServerFailedAttempt(rateLimitKey, 3);

        await addSecurityLogPg({
          action: 'AUTH_LOGIN_FAILED',
          role: role || 'unknown',
          userName,
          branchId: resolvedBranchId,
          details: `Hatalı şifre denemesi (${clientIp}). Toplam hatalı: ${failRecord.attempts}`,
        });

        return res.status(401).json({
          success: false,
          error: failRecord.isLocked
            ? `⛔ Art arda ${failRecord.attempts} hatalı şifre denemesi! Güvenlik nedeniyle ${failRecord.remainingSeconds} saniye kilitlendi.`
            : 'Geçersiz şifre veya kullanıcı bilgisi.',
          isLocked: failRecord.isLocked,
          remainingLockSeconds: failRecord.remainingSeconds,
          remainingAttempts: Math.max(0, 3 - failRecord.attempts),
        });
      }
    } catch (error: any) {
      console.error('Login processing error:', error);
      res.status(500).json({ success: false, error: 'Giriş işlemi sırasında sunucu hatası oluştu.' });
    }
  });

  // Verify existing token on app refresh
  app.post('/api/auth/verify', async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : req.body.token;
      const session = verifySessionToken(token);

      if (!session) {
        return res.status(401).json({ success: false, error: 'Geçersiz veya süresi dolmuş oturum.' });
      }

      const gymData = await fetchGymData();
      const sanitizedData = sanitizeGymDataForClient(gymData, session);

      res.json({
        success: true,
        user: {
          role: session.role,
          branchId: session.role === 'super_admin' ? 'all' : session.branchId,
          name: session.name,
          instructorId: session.instructorId,
        },
        data: sanitizedData,
      });
    } catch (error: any) {
      console.error('Verify token error:', error);
      res.status(500).json({ success: false, error: 'Oturum bilgileri doğrulanırken bir hata oluştu.' });
    }
  });

  // --- API ROUTES ---

  // 0. PostgreSQL Connection Status & Diagnostics (Super Admin Only)
  app.get('/api/db/status', requireAuth(['super_admin']), (req, res) => {
    try {
      const status = getDbStatus();
      res.json({ success: true, status });
    } catch (error: any) {
      console.error('Fetch DB status error:', error);
      res.status(500).json({ success: false, error: 'Veritabanı durumu alınamadı.' });
    }
  });

  app.post('/api/db/test', requireAuth(['super_admin']), async (req, res) => {
    try {
      const ok = await initDatabase();
      const status = getDbStatus();
      if (ok) {
        // Force refresh gym data
        const data = await fetchGymData();
        res.json({ success: true, message: 'PostgreSQL bağlantısı başarıyla sağlandı.', status, data });
      } else {
        res.json({
          success: false,
          message: 'PostgreSQL sunucusuna bağlanılamadı.',
          status,
          solution: 'Lütfen PostgreSQL sunucunuzdaki pg_hba.conf dosyasına "host all all 0.0.0.0/0 md5" satırını ekleyip postgresql servisini yeniden başlatın.',
        });
      }
    } catch (error: any) {
      console.error('Test DB connection error:', error);
      res.status(500).json({ success: false, error: 'Veritabanı bağlantı testi sırasında hata oluştu.', status: getDbStatus() });
    }
  });

  // 1. Get Gym Data from PostgreSQL (Sanitized for unauthenticated visitors)
  app.get('/api/data', async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : undefined;
      const session = verifySessionToken(token);

      const rawData = await fetchGymData();
      const clientData = sanitizeGymDataForClient(rawData, session);

      res.json({ success: true, data: clientData });
    } catch (error: any) {
      console.error('Get gym data error:', error);
      res.status(500).json({ success: false, error: 'Kulüp verileri yüklenirken bir hata oluştu.' });
    }
  });

  // 2. Save Gym Data to PostgreSQL (Protected with Role-Based Auth, Rate Limiting & Horizontal IDOR Isolation)
  app.post(
    '/api/data',
    dataSaveRateLimiter,
    requireAuth(['super_admin', 'branch_admin', 'instructor']),
    async (req, res) => {
      try {
        const session = (req as any).userSession as SessionPayload;
        const updatedData: GymData = req.body;
        const existingData = await fetchGymData();

        // Privilege Separation & Horizontal Isolation (IDOR Protection)
        if (session.role === 'instructor') {
          // Instructors cannot modify club settings, branches, financial records or backups
          updatedData.settings = existingData.settings;
          updatedData.branches = existingData.branches;
          updatedData.expenses = existingData.expenses;
          updatedData.backups = existingData.backups;
        } else if (session.role === 'branch_admin') {
          // Branch admins cannot change superAdminPassword or global settings
          if (updatedData.settings) {
            updatedData.settings.superAdminPassword = existingData.settings.superAdminPassword;
          }
          // Backups are managed strictly by super_admin
          updatedData.backups = existingData.backups;

          // Horizontal IDOR Isolation: Branch admin can only mutate their designated branch data
          const adminBranchId = session.branchId;
          if (adminBranchId && adminBranchId !== 'all') {
            // Protect other branches' meta configurations
            if (Array.isArray(updatedData.branches)) {
              updatedData.branches = existingData.branches.map((b) => {
                const incoming = updatedData.branches?.find((ub) => ub.id === b.id);
                return b.id === adminBranchId && incoming ? incoming : b;
              });
            }

            // Protect other branches' member profiles
            const myMembers = (updatedData.members || []).filter((m) => m.branchId === adminBranchId);
            const otherMembers = (existingData.members || []).filter((m) => m.branchId !== adminBranchId);
            updatedData.members = [...myMembers, ...otherMembers];

            // Protect other branches' payment records
            const myPayments = (updatedData.payments || []).filter((p) => p.branchId === adminBranchId);
            const otherPayments = (existingData.payments || []).filter((p) => p.branchId !== adminBranchId);
            updatedData.payments = [...myPayments, ...otherPayments];

            // Protect other branches' class slots and schedules
            const mySchedule = (updatedData.schedule || []).filter((s) => s.branchId === adminBranchId);
            const otherSchedule = (existingData.schedule || []).filter((s) => s.branchId !== adminBranchId);
            updatedData.schedule = [...mySchedule, ...otherSchedule];

            // Protect other branches' expense ledgers
            if (Array.isArray(updatedData.expenses)) {
              const myExpenses = (updatedData.expenses || []).filter((e) => e.branchId === adminBranchId);
              const otherExpenses = (existingData.expenses || []).filter((e) => e.branchId !== adminBranchId);
              updatedData.expenses = [...myExpenses, ...otherExpenses];
            }

            // Protect other branches' body measurements
            if (Array.isArray(updatedData.bodyMeasurements)) {
              const myMemberIds = new Set(myMembers.map((m) => m.id));
              const myMeasurements = (updatedData.bodyMeasurements || []).filter((bm) => myMemberIds.has(bm.memberId));
              const otherMeasurements = (existingData.bodyMeasurements || []).filter((bm) => !myMemberIds.has(bm.memberId));
              updatedData.bodyMeasurements = [...myMeasurements, ...otherMeasurements];
            }
          }
        }

      // If client payload has masked password or API key placeholders, restore actual server keys. If new plain passwords provided, hash securely.
      if (updatedData.settings) {
        if (!updatedData.settings.groqApiKey || updatedData.settings.groqApiKey === '••••••••') {
          updatedData.settings.groqApiKey = existingData.settings.groqApiKey;
        }
        if (!updatedData.settings.geminiApiKey || updatedData.settings.geminiApiKey === '••••••••') {
          updatedData.settings.geminiApiKey = existingData.settings.geminiApiKey;
        }

        if (!updatedData.settings.superAdminPassword || updatedData.settings.superAdminPassword === '••••••••') {
          updatedData.settings.superAdminPassword = existingData.settings.superAdminPassword;
        } else if (!updatedData.settings.superAdminPassword.startsWith('v2$pbkdf2$')) {
          updatedData.settings.superAdminPassword = hashPasswordServer(updatedData.settings.superAdminPassword);
        }

        if (!updatedData.settings.branchAdminPassword || updatedData.settings.branchAdminPassword === '••••••••') {
          updatedData.settings.branchAdminPassword = existingData.settings.branchAdminPassword;
        } else if (!updatedData.settings.branchAdminPassword.startsWith('v2$pbkdf2$')) {
          updatedData.settings.branchAdminPassword = hashPasswordServer(updatedData.settings.branchAdminPassword);
        }

        if (!updatedData.settings.instructorPassword || updatedData.settings.instructorPassword === '••••••••') {
          updatedData.settings.instructorPassword = existingData.settings.instructorPassword;
        } else if (!updatedData.settings.instructorPassword.startsWith('v2$pbkdf2$')) {
          updatedData.settings.instructorPassword = hashPasswordServer(updatedData.settings.instructorPassword);
        }
      }

      // Preserve branch passwords and AI keys if omitted or masked, or hash new values
      if (Array.isArray(updatedData.branches)) {
        updatedData.branches.forEach((b) => {
          const oldBranch = existingData.branches?.find((ob) => ob.id === b.id);
          if ((!b.groqApiKey || b.groqApiKey === '••••••••') && oldBranch?.groqApiKey) {
            b.groqApiKey = oldBranch.groqApiKey;
          }
          if ((!b.geminiApiKey || b.geminiApiKey === '••••••••') && oldBranch?.geminiApiKey) {
            b.geminiApiKey = oldBranch.geminiApiKey;
          }
          if ((!b.managerPassword || b.managerPassword === '••••••••') && oldBranch?.managerPassword) {
            b.managerPassword = oldBranch.managerPassword;
          } else if (b.managerPassword && b.managerPassword !== '••••••••' && !b.managerPassword.startsWith('v2$pbkdf2$')) {
            b.managerPassword = hashPasswordServer(b.managerPassword);
          }
        });
      }

      // Preserve instructor password hashes if omitted or masked, or hash new values
      if (Array.isArray(updatedData.instructors)) {
        updatedData.instructors.forEach((i) => {
          const oldInst = existingData.instructors?.find((oi) => oi.id === i.id);
          if ((!i.passwordHash || i.passwordHash === '••••••••') && oldInst?.passwordHash) {
            i.passwordHash = oldInst.passwordHash;
          } else if (i.passwordHash && i.passwordHash !== '••••••••' && !i.passwordHash.startsWith('v2$pbkdf2$')) {
            i.passwordHash = hashPasswordServer(i.passwordHash);
          }
        });
      }

      await saveGymData(updatedData);
      res.json({ success: true, message: 'Veriler PostgreSQL veritabanına başarıyla kaydedildi.' });
    } catch (error: any) {
      console.error('Save gym data error:', error);
      res.status(500).json({ success: false, error: 'Veriler kaydedilirken bir hata oluştu.' });
    }
  });

  // Public Endpoint: Visitor Contact & Trial Class Inquiry (Rate-limited, sanitized, no auth required)
  app.post('/api/contact', contactRateLimiter, async (req, res) => {
    try {
      const { fullName, phone, branchId, message } = req.body;
      if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.trim().length > 100) {
        return res.status(400).json({ success: false, error: 'Lütfen geçerli bir isim giriniz (2-100 karakter).' });
      }
      if (!phone || typeof phone !== 'string' || phone.trim().length < 7 || phone.trim().length > 25) {
        return res.status(400).json({ success: false, error: 'Lütfen geçerli bir telefon numarası giriniz.' });
      }

      const data = await fetchGymData();
      const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
      const selectedBranch = (data.branches || []).find((b) => b.id === branchId);
      const branchName = selectedBranch ? selectedBranch.name : 'Şube';

      const sanitizedFullName = fullName.trim().substring(0, 100);
      const sanitizedPhone = phone.trim().substring(0, 25);
      const sanitizedMessage =
        typeof message === 'string' && message.trim()
          ? message.trim().substring(0, 1000)
          : `${branchName} şubesinde ücretsiz tanışma dersi kaydı.`;

      const newMsg = {
        id: `msg-${Date.now()}`,
        fullName: sanitizedFullName,
        phone: sanitizedPhone,
        branchId: branchId || (data.branches[0]?.id || 'all'),
        message: sanitizedMessage,
        date: nowStr,
        isRead: false,
        isArchived: false,
      };

      const newNotif = {
        id: `notif-${Date.now()}`,
        branchId: branchId || 'all',
        title: '📨 Yeni Ziyaretçi Mesajı',
        message: `${sanitizedFullName} (${sanitizedPhone}) ${branchName} için yeni bir ders kaydı / bilgi talebi oluşturdu.`,
        type: 'general' as const,
        createdAt: nowStr,
        isRead: false,
      };

      if (!data.contactMessages) data.contactMessages = [];
      if (!data.notifications) data.notifications = [];

      data.contactMessages.unshift(newMsg);
      data.notifications.unshift(newNotif);

      await saveGymData(data);
      res.json({ success: true, message: 'Talebiniz başarıyla kaydedildi.' });
    } catch (error: any) {
      console.error('Contact submit error:', error);
      res.status(500).json({ success: false, error: 'Talebiniz kaydedilirken bir hata oluştu.' });
    }
  });

  // 3. Security & Activity Logs Endpoints (Protected)
  app.get('/api/logs', requireAuth(['super_admin', 'branch_admin']), async (req, res) => {
    try {
      const logs = await getSecurityLogsPg();
      res.json({ success: true, logs });
    } catch (error: any) {
      console.error('Fetch logs error:', error);
      res.status(500).json({ success: false, error: 'Log kayıtları alınırken bir hata oluştu.' });
    }
  });

  app.post('/api/logs', requireAuth(), async (req, res) => {
    try {
      const session = (req as any).userSession as SessionPayload;
      const { action, details } = req.body;
      const safeAction = typeof action === 'string' && action.trim().length > 0 ? action.trim().substring(0, 100) : 'USER_ACTION';
      const safeDetails = typeof details === 'string' ? details.trim().substring(0, 500) : '';

      await addSecurityLogPg({
        action: safeAction,
        role: session.role,
        userName: session.name,
        branchId: session.branchId || 'all',
        details: safeDetails,
      });
      res.json({ success: true });
    } catch (error: any) {
      console.error('Add log error:', error);
      res.status(500).json({ success: false, error: 'Log kaydı eklenirken bir hata oluştu.' });
    }
  });

  // Clear all security logs (Super Admin only)
  app.post('/api/logs/clear', requireAuth(['super_admin']), async (req, res) => {
    try {
      const session = (req as any).userSession as SessionPayload;
      await clearSecurityLogsPg();
      // Add audit log for clear action
      await addSecurityLogPg({
        action: 'SYSTEM_AUDIT',
        role: session.role,
        userName: session.name || 'Süper Yönetici',
        branchId: 'all',
        details: 'Tüm güvenlik ve olay logları yönetici onayıyla sıfırlandı / temizlendi.',
      });
      res.json({ success: true, message: 'Güvenlik ve olay logları başarıyla temizlendi.' });
    } catch (error: any) {
      console.error('Clear logs error:', error);
      res.status(500).json({ success: false, error: 'Loglar temizlenirken bir hata oluştu.' });
    }
  });

  // 4. Instant Backup Snapshot Trigger (Super Admin only)
  app.post('/api/backup/create', requireAuth(['super_admin']), async (req, res) => {
    try {
      const data = await fetchGymData();
      const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
      const newSnapshot: BackupSnapshot = {
        id: `bak-${Date.now()}`,
        timestamp: nowStr,
        createdBy: req.body.createdBy || 'Yönetici Manuel Yedekleme',
        sizeKb: Math.round(JSON.stringify(data).length / 1024),
        notes: req.body.notes || 'Anlık veritabanı yedekleme görüntüsü oluşturuldu.',
        dataJson: JSON.stringify(data),
      };

      data.backups.unshift(newSnapshot);
      data.settings.lastBackupTime = nowStr;
      
      // Add notification
      data.notifications.unshift({
        id: `notif-${Date.now()}`,
        branchId: 'all',
        title: '🐘 Anlık PostgreSQL Yedekleme Alındı',
        message: `Tüm sistem verileri (${newSnapshot.sizeKb} KB) başarıyla veritabanına yedeklendi.`,
        type: 'backup_info',
        createdAt: nowStr,
        isRead: false,
      });

      await saveGymData(data);
      res.json({ success: true, snapshot: newSnapshot, data });
    } catch (error: any) {
      console.error('Backup create error:', error);
      res.status(500).json({ success: false, error: 'Yedekleme oluşturulurken bir hata oluştu.' });
    }
  });

  // Delete single backup snapshot (Super Admin only)
  app.post('/api/backup/delete', requireAuth(['super_admin']), async (req, res) => {
    try {
      const { snapshotId } = req.body;
      if (!snapshotId) {
        return res.status(400).json({ success: false, error: 'snapshotId parametresi gereklidir.' });
      }
      const data = await fetchGymData();
      const initialCount = (data.backups || []).length;
      data.backups = (data.backups || []).filter((b) => b.id !== snapshotId);
      
      if (data.backups.length === initialCount) {
        return res.status(404).json({ success: false, error: 'Silinecek yedek kaydı bulunamadı.' });
      }

      const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
      data.notifications.unshift({
        id: `notif-${Date.now()}`,
        branchId: 'all',
        title: '🗑️ Veritabanı Yedeği Silindi',
        message: `Yedek kaydı (${snapshotId}) kalıcı olarak silindi.`,
        type: 'backup_info',
        createdAt: nowStr,
        isRead: false,
      });

      await saveGymData(data);
      res.json({ success: true, message: 'Yedekleme kaydı silindi.', data });
    } catch (error: any) {
      console.error('Backup delete error:', error);
      res.status(500).json({ success: false, error: 'Yedek kaydı silinirken bir hata oluştu.' });
    }
  });

  // Delete all backup snapshots (Super Admin only)
  app.post('/api/backup/clear-all', requireAuth(['super_admin']), async (req, res) => {
    try {
      const data = await fetchGymData();
      const count = (data.backups || []).length;
      data.backups = [];
      data.settings.lastBackupTime = '';

      const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
      data.notifications.unshift({
        id: `notif-${Date.now()}`,
        branchId: 'all',
        title: '🗑️ Tüm Veritabanı Yedekleri Temizlendi',
        message: `Toplam ${count} adet yedekleme anlık görüntüsü kalıcı olarak silindi.`,
        type: 'backup_info',
        createdAt: nowStr,
        isRead: false,
      });

      await saveGymData(data);
      res.json({ success: true, message: 'Tüm yedekleme kayıtları silindi.', data });
    } catch (error: any) {
      console.error('Backup clear-all error:', error);
      res.status(500).json({ success: false, error: 'Yedekleme kayıtları silinirken bir hata oluştu.' });
    }
  });

  // 5. Restore Backup Snapshot (Super Admin only)
  app.post('/api/backup/restore', requireAuth(['super_admin']), async (req, res) => {
    try {
      const { snapshotId } = req.body;
      const data = await fetchGymData();
      const snapshot = data.backups.find((b) => b.id === snapshotId);
      if (!snapshot || !snapshot.dataJson) {
        return res.status(404).json({ success: false, error: 'Yedekleme kaydı bulunamadı.' });
      }

      const restoredData: GymData = JSON.parse(snapshot.dataJson);
      // Keep existing backups array
      restoredData.backups = data.backups;
      const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
      restoredData.notifications.unshift({
        id: `notif-${Date.now()}`,
        branchId: 'all',
        title: '🔄 Sistem Geri Yüklendi',
        message: `${snapshot.timestamp} tarihli yedekleme başarıyla sisteme yüklendi.`,
        type: 'backup_info',
        createdAt: nowStr,
        isRead: false,
      });

      await saveGymData(restoredData);
      res.json({ success: true, data: restoredData });
    } catch (error: any) {
      console.error('Backup restore error:', error);
      res.status(500).json({ success: false, error: 'Yedek geri yüklenirken bir hata oluştu.' });
    }
  });

  // Helper to resolve Groq AI configuration for branch/global/env
  interface ResolvedAiConfig {
    provider: 'groq';
    apiKey: string;
    model: string;
  }

  const resolveAiConfig = async (
    branchId?: string,
    overrides?: {
      groqApiKey?: string;
      groqModel?: string;
    }
  ): Promise<ResolvedAiConfig | null> => {
    let branchGroqKey: string | undefined;
    let branchGroqModel: string | undefined;

    let globalGroqKey: string | undefined;
    let globalGroqModel: string | undefined;

    try {
      const gymData = await getGymDataFromPg();
      if (gymData) {
        if (gymData.settings) {
          globalGroqKey = gymData.settings.groqApiKey;
          globalGroqModel = gymData.settings.groqModel;
        }
        if (branchId && branchId !== 'all' && gymData.branches) {
          const branch = gymData.branches.find((b) => b.id === branchId);
          if (branch) {
            branchGroqKey = branch.groqApiKey;
            branchGroqModel = branch.groqModel;
          }
        }
      }
    } catch (e) {
      console.warn('AI config lookup error:', e);
    }

    const key =
      overrides?.groqApiKey?.trim() ||
      branchGroqKey?.trim() ||
      globalGroqKey?.trim() ||
      process.env.GROQ_API_KEY?.trim();

    const model =
      overrides?.groqModel?.trim() ||
      branchGroqModel?.trim() ||
      globalGroqModel?.trim() ||
      'llama-3.3-70b-versatile';

    if (key) {
      return { provider: 'groq', apiKey: key, model };
    }

    return null;
  };

  // Helper to execute AI Generation via Groq Cloud REST API
  const generateAiText = async (
    prompt: string,
    systemInstruction: string,
    aiConfig: ResolvedAiConfig | null
  ): Promise<{ text: string; provider: string; model: string }> => {
    if (!aiConfig || !aiConfig.apiKey) {
      throw new Error('No Groq API key configured');
    }

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiConfig.apiKey}`,
      },
      body: JSON.stringify({
        model: aiConfig.model || 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 2500,
      }),
    });

    if (!response.ok) {
      const errorJson = await response.json().catch(() => ({}));
      throw new Error(
        `Groq API Error (${response.status}): ${
          errorJson?.error?.message || response.statusText
        }`
      );
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content?.trim() || '';
    if (!text) {
      throw new Error('Groq returned empty response');
    }
    return { text, provider: 'groq', model: aiConfig.model };
  };

  // 5. AI 4-Week Workout & Nutrition Generator (Authenticated Staff Only)
  app.post(
    ['/api/gemini/generate-plan', '/api/ai/generate-plan'],
    aiRateLimiter,
    requireAuth(['super_admin', 'branch_admin', 'instructor']),
    async (req, res) => {
    const {
      memberName,
      age,
      height,
      weight,
      bodyFatPercentage,
      muscleMassKg,
      armCm,
      chestCm,
      waistCm,
      hipsCm,
      thighCm,
      goal,
      healthRestrictions,
      branchType,
      branchId,
      aiProvider,
      geminiApiKey,
      groqApiKey,
      groqModel,
    } = req.body;

    const buildSimulatedPlan = () => `🏋️‍♂️ **BK JUDO ACADEMY - 4 HAFTALIK ÖZEL ANTRENMAN & BESLENME PLANI**
Üye: ${memberName} | Yaş: ${age} | Boy: ${height}cm | Kilo: ${weight}kg | Branş: ${branchType}
Hedef: ${goal}
⚠️ Sağlık / Sakatlık Durumu: ${healthRestrictions || 'Yok'}

---

### 📐 FİZİKSEL VÜCUT ÖLÇÜM VERİLERİ ANALİZİ
- **Vücut Yağ Oranı:** %${bodyFatPercentage ?? 18} | **Kas Kütlesi:** ${muscleMassKg ?? 65} kg
- **Çevre Ölçüleri:** Pazu/Kol: ${armCm ?? 38} cm | Göğüs: ${chestCm ?? 104} cm | Bel: ${waistCm ?? 88} cm | Kalça: ${hipsCm ?? 100} cm | Uyluk/Bacak: ${thighCm ?? 60} cm
- **Akıllı Sistem Yorumu:** ${
  bodyFatPercentage && Number(bodyFatPercentage) > 20
    ? `Yağ oranı %${bodyFatPercentage} seviyesinde olduğu için antrenman sonlarına 15 dk HIIT & aerobik kardiyo eklendi, bel çevresini (${waistCm || 88} cm) inceltmeye yönelik core antrenmanı önceliklendirildi.`
    : `Kas kütlesi (${muscleMassKg || 65} kg) ve kol/göğüs ölçüleri dikkate alınarak hipertrofi odaklı progresif yükleme programı hazırlandı.`
}

---

### 🚨 SAĞLIK & GÜVENLİK UYARISI
${healthRestrictions ? `⚠️ **DİKKAT!** Üyenin (${healthRestrictions}) rahatsızlığı göz önüne alınarak omurgayı zorlayan ağır Squat, Deadlift ve Overhead Press hareketleri PROGRAMDAN ÇIKARILMIŞTIR. Bunun yerine Destekli Leg Press, Lat Pulldown ve Planks önerilmiştir.` : '✅ Herhangi bir kronik sakatlık engeli bulunmamaktadır. Standart kademeli yüklenme uygulanabilir.'}

---

### 🏋️ ANTRENMAN PROGRAMI (4 Hafta Kademeli Yüklenme)

#### 1. & 2. HAFTA (Adaptasyon & Temel Mobilite)
- **Pazartesi (Göğüs & Triceps - Göğüs: ${chestCm || 104} cm & Kol: ${armCm || 38} cm Odaklı):**
  - Incline Dumbbell Press (3 Set x 12 Tekrar)
  - Cable Crossover (3 Set x 15 Tekrar)
  - Tricep Pushdown (3 Set x 12 Tekrar)
- **Çarşamba (Sırt & Biceps - Postür Hizalamalı):**
  - Chest-Supported Row (Omurga dostu) (3 Set x 12 Tekrar)
  - Lat Pulldown (3 Set x 10 Tekrar)
  - Hammer Curl (3 Set x 12 Tekrar)
- **Cuma (Bacak & Core - Bel: ${waistCm || 88} cm / Kalça: ${hipsCm || 100} cm / Uyluk: ${thighCm || 60} cm Odaklı):**
  - Machine Leg Press (45 derece) (3 Set x 12 Tekrar)
  - Leg Curl (3 Set x 15 Tekrar)
  - Isometric Deadbug & Bird-Dog Core (3 Set x 45 Saniye)

#### 3. & 4. HAFTA (Hipertrofi & Kondisyon Artışı)
- Tekrarlar 8-10 aralığına düşürülüp ağırlıklar %10 artırılacak.

---

### 🥗 BESLENME & MAKRO PLANI (Günlük Önerilen)
- **Kalori:** ~2,200 kcal/gün
- **Protein:** ${Math.round((weight || 80) * 1.8)}g | **Karbonhidrat:** 220g | **Yağ:** 65g
- **Sabah:** 3 Yumurta (2 tam, 1 beyaz), 60g Yulaf ezmesi, 5 Zeytin, Çilek/Yeşillik
- **Öğle:** 180g Izgara Tavuk Göğsü / Somon, 150g Basmati Pirinç, Bol Yeşil Salata (Zeytinyağlı)
- **Ara Öğün:** 1 Ölçek Whey Protein veya 200g Süzme Yoğurt + 10 Çiğ Badem
- **Akşam:** 150g Yağsız Kıyma / Hindi, 150g Haşlanmış Tatlı Patates veya Brokoli

---
*BK Judo Academy Baş Sensei Antrenörlüğü tarafından onaylanmıştır.*`;

    try {
      const aiConfig = await resolveAiConfig(branchId, {
        groqApiKey,
        groqModel,
      });

      if (!aiConfig) {
        return res.json({ success: true, plan: buildSimulatedPlan(), isSimulated: true, provider: 'local_engine', message: 'Groq API anahtarı girilmediği için yerel sistem motoru kullanıldı.' });
      }

      const systemInstruction = `Sen profesyonel bir BK Judo Academy Baş Antrenörü ve Sporcu Beslenmesi Uzmanısın.
Üyenin TÜM FİZİKSEL VE VÜCUT ÖLÇÜM VERİLERİNE göre kişiselleştirilmiş, estetik ve motive edici bir 4 HAFTALIK ANTRENMAN VE BESLENME PROGRAMI hazırla.

ÖNEMLİ KURALLAR:
1. Üyenin TÜM VÜCUT ÖLÇÜM VERİLERİNİ (Örn: yağ oranı, kas kütlesi, bel çevresi, kol/göğüs/uyluk ölçüleri) DİKKATE ALARAK özel antrenman ve beslenme stratejisi belirle. Programının başında bu ölçümlere ve değişime yönelik kısa bir AI Değerlendirmesi ekle.
2. Eğer sağlık sınırlaması varsa (Örn: bel fıtığı, menisküs, boyun düzleşmesi), omurgaya veya ekleme aşırı yük bindiren egzersizleri KESİNLİKLE PROGRAMDAN ÇIKAR VE GÜVENLİ ALTERNATİFLERİNİ BELİRT!
3. Programı WhatsApp mesajında kopyalanıp gönderilebilecek kadar şık, emojili, bold başlıklarla formatla.
4. 4 haftalık antrenman bölünmesini (haftalık gün gün), set/tekrar sayılarını ve günlük makro beslenme dökümünü (kalori, protein, karb, yağ ve öğün örnekleri) eksiksiz yaz.
5. Türkçe dilinde yanıt ver.`;

      const prompt = `Üye Adı: ${memberName}
Yaş: ${age}
Boy: ${height} cm | Kilo: ${weight} kg
Branş: ${branchType}
Hedef: ${goal}
Sağlık / Sakatlık Sınırlamaları: ${healthRestrictions || 'Yok'}

DETAYLI VÜCUT ÖLÇÜM VERİLERİ:
- Vücut Yağ Oranı: %${bodyFatPercentage ?? 'Belirtilmedi'}
- İskelet Kas Kütlesi: ${muscleMassKg ? muscleMassKg + ' kg' : 'Belirtilmedi'}
- Pazu / Kol Ölçüsü: ${armCm ? armCm + ' cm' : 'Belirtilmedi'}
- Göğüs Çevresi: ${chestCm ? chestCm + ' cm' : 'Belirtilmedi'}
- Bel Çevresi: ${waistCm ? waistCm + ' cm' : 'Belirtilmedi'}
- Kalça Çevresi: ${hipsCm ? hipsCm + ' cm' : 'Belirtilmedi'}
- Uyluk / Bacak Çevresi: ${thighCm ? thighCm + ' cm' : 'Belirtilmedi'}`;

      const { text, provider, model } = await generateAiText(prompt, systemInstruction, aiConfig);

      res.json({ success: true, plan: text, provider, model });
    } catch (error: any) {
      console.warn('Plan AI call failed, using fallback template:', error?.message);
      res.json({ success: true, plan: buildSimulatedPlan(), isSimulated: true, error: error?.message });
    }
  });

  // 6. WhatsApp Tone Transformer (Authenticated Staff Only)
  app.post(
    ['/api/gemini/transform-tone', '/api/ai/transform-tone'],
    aiRateLimiter,
    requireAuth(['super_admin', 'branch_admin', 'instructor']),
    async (req, res) => {
    const {
      baseMessage,
      tone,
      memberName,
      branchId,
      aiProvider,
      geminiApiKey,
      groqApiKey,
      groqModel,
    } = req.body;

    const buildSimulatedTone = () => {
      // If baseMessage is already a complete standalone message, avoid prepending duplicate greetings
      if (baseMessage && (baseMessage.startsWith('Sayın ') || baseMessage.startsWith('Selam ') || baseMessage.startsWith('Naber '))) {
        return baseMessage;
      }

      let text = baseMessage;
      if (tone === 'Resmi') {
        text = `Sayın ${memberName}, BK Judo Academy olarak bilgilendirmek isteriz ki: ${baseMessage} İlginiz için teşekkür ederiz. Saygılarımızla.`;
      } else if (tone === 'Arkadaşça') {
        text = `Selam ${memberName}! 😊 BK Judo Academy'den küçük bir hatırlatma: ${baseMessage} Görüşmek üzere, kendine iyi bak! 🙌`;
      } else if (tone === 'Motive Edici' || tone === 'Şampiyon') {
        text = `Naber Şampiyon ${memberName}! 🔥💪 BK Judo Academy ailesi olarak yanındayız: ${baseMessage} Hedeflerine ulaşmak için durmak yok! 🚀⚡️`;
      }
      return text;
    };

    try {
      const aiConfig = await resolveAiConfig(branchId, {
        groqApiKey,
        groqModel,
      });

      if (!aiConfig) {
        return res.json({ success: true, text: buildSimulatedTone(), isSimulated: true });
      }

      const systemInstruction = `Sen BK Judo Academy Spor Salonunun Müşteri İletişim Uzmanısın.
Aşağıdaki temel mesajı verilen duygu tonuna (${tone}) dönüştür.

Kurallar:
- WhatsApp mesaj formatına uygun emojiler ve nazik / enerjik üslup kullan.
- İstenen tona %100 sadık kal (Resmi ise kurumsal saygılı, Arkadaşça ise samimi ve sıcak, Motive edici ise yüksek enerjili ve fitness jargonlu "Şampiyon! 💪").
- Sadece oluşturduğun mesaj metnini döndür.`;

      const prompt = `Üye Adı: ${memberName}
Temel Mesaj: "${baseMessage}"
İstenen Ton: ${tone} (Resmi / Arkadaşça / Motive Edici (Şampiyon!))`;

      const { text, provider, model } = await generateAiText(prompt, systemInstruction, aiConfig);

      res.json({ success: true, text, provider, model });
    } catch (error: any) {
      console.warn('AI tone transform failed, using fallback tone transformer:', error?.message);
      res.json({ success: true, text: buildSimulatedTone(), isSimulated: true, error: error?.message });
    }
  });

  // Serve static UI or Vite middleware
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lokmanhekim Club Server running on http://localhost:${PORT}`);
  });
}

startServer();
