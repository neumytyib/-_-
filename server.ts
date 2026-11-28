import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';

type GenderOption = 'male' | 'female' | 'other';

interface StoredUser {
  id: string;
  name: string;
  email: string;
  birthDate: string;
  gender: GenderOption;
  handle: string;
  initial: string;
  avatarBg: string;
  city: string;
  bio: string;
  passwordHash: string;
  createdAt: string;
  worksCount: number;
  followersLabel: string;
  followingCount: number;
}

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(process.cwd(), '.data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

const RESERVED_HANDLES = new Set([
  '@solomiya',
  '@marta.l',
  '@kravets',
  '@ivanna.s',
]);

const AVATAR_PALETTE = [
  '#465B6B',
  '#5C4B68',
  '#3E5A54',
  '#6B5248',
  '#515685',
  '#6A4C5B',
];

const DUMMY_PASSWORD_HASH = `${'0'.repeat(32)}:${'0'.repeat(128)}`;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadUsers(): StoredUser[] {
  try {
    ensureDataDir();
    if (!fs.existsSync(USERS_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(USERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredUser[]) : [];
  } catch {
    return [];
  }
}

function saveUsers(users: StoredUser[]) {
  ensureDataDir();
  const tmpFile = `${USERS_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(users, null, 2), 'utf8');
  fs.renameSync(tmpFile, USERS_FILE);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derived = crypto.scryptSync(password, salt, 64);
    if (keyBuf.length !== derived.length) return false;
    return crypto.timingSafeEqual(keyBuf, derived);
  } catch {
    return false;
  }
}

function signSessionToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: userId,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    }),
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;
  try {
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(payload)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8'),
    ) as { sub?: unknown; exp?: unknown };
    if (typeof decoded.sub !== 'string' || typeof decoded.exp !== 'number') {
      return null;
    }
    if (decoded.exp <= Date.now()) return null;
    return decoded.sub;
  } catch {
    return null;
  }
}

function normalizeHandle(raw: string): string {
  const cleaned = raw.trim().replace(/^@+/, '').toLowerCase();
  return `@${cleaned}`;
}

function isValidHandle(handle: string): boolean {
  return /^@[a-z0-9_]{3,32}$/.test(handle);
}

function isValidEmail(email: string): boolean {
  return email.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidBirthDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (
    parsed.getUTCFullYear() !== y ||
    parsed.getUTCMonth() + 1 !== m ||
    parsed.getUTCDate() !== d
  ) {
    return false;
  }
  const now = new Date();
  if (parsed > now) return false;
  if (y < 1905) return false;
  return true;
}

function toPrivateUser(user: StoredUser) {
  return {
    id: user.id,
    name: user.name,
    handle: user.handle,
    initial: user.initial,
    city: user.city,
    bio: user.bio,
    email: user.email,
    birthDate: user.birthDate,
    gender: user.gender,
    worksCount: user.worksCount,
    followersLabel: user.followersLabel,
    followingCount: user.followingCount,
  };
}

function toPublicAuthor(user: StoredUser) {
  return {
    id: user.id,
    name: user.name,
    handle: user.handle,
    initial: user.initial,
    avatarBg: user.avatarBg,
    city: user.city,
    bio: user.bio,
    worksCount: user.worksCount,
    followersCount: user.followersLabel,
    followingCount: user.followingCount,
    isFollowed: false,
  };
}

// Simple in-memory rate limiter for auth endpoints
const authRateMap = new Map<string, { count: number; resetAt: number }>();

function authRateLimit(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const entry = authRateMap.get(key);
  if (!entry || entry.resetAt <= now) {
    authRateMap.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    next();
    return;
  }
  if (entry.count >= 40) {
    res.status(429).json({
      error: 'Забагато спроб. Зачекайте кілька хвилин і спробуйте знову.',
    });
    return;
  }
  entry.count += 1;
  next();
}

function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const header = req.headers.authorization;
  if (typeof header !== 'string' || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Потрібна авторизація.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const userId = verifySessionToken(token);
  if (!userId) {
    res.status(401).json({ error: 'Сесія недійсна або завершилася.' });
    return;
  }
  const users = loadUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) {
    res.status(401).json({ error: 'Користувача не знайдено.' });
    return;
  }
  (req as Request & { authUser?: StoredUser }).authUser = user;
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/auth/check-availability', (req, res) => {
    const rawHandle = typeof req.query.handle === 'string' ? req.query.handle : '';
    const rawName = typeof req.query.name === 'string' ? req.query.name : '';
    const users = loadUsers();

    let handleAvailable = true;
    if (rawHandle.trim()) {
      const normalized = normalizeHandle(rawHandle);
      handleAvailable =
        !RESERVED_HANDLES.has(normalized) &&
        !users.some((u) => u.handle.toLowerCase() === normalized);
    }

    let nameAvailable = true;
    if (rawName.trim()) {
      const normalizedName = rawName.trim().toLowerCase();
      nameAvailable = !users.some(
        (u) => u.name.trim().toLowerCase() === normalizedName,
      );
    }

    res.json({ handleAvailable, nameAvailable });
  });

  app.post('/api/auth/register', authRateLimit, (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Некоректні дані запиту.' });
      return;
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email =
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const birthDate =
      typeof body.birthDate === 'string' ? body.birthDate.trim() : '';
    const gender = body.gender;
    const rawHandle = typeof body.handle === 'string' ? body.handle : '';
    const handle = normalizeHandle(rawHandle);

    if (name.length < 2 || name.length > 60) {
      res.status(400).json({
        error: 'Ім’я має містити від 2 до 60 символів.',
      });
      return;
    }

    if (!isValidEmail(email)) {
      res.status(400).json({
        error: 'Вкажіть коректну електронну пошту.',
      });
      return;
    }

    if (password.length < 8 || password.length > 128) {
      res.status(400).json({
        error: 'Пароль має містити щонайменше 8 символів.',
      });
      return;
    }

    if (!isValidBirthDate(birthDate)) {
      res.status(400).json({
        error: 'Вкажіть коректну дату народження.',
      });
      return;
    }

    if (gender !== 'male' && gender !== 'female' && gender !== 'other') {
      res.status(400).json({
        error: 'Оберіть стать зі списку.',
      });
      return;
    }

    if (!isValidHandle(handle)) {
      res.status(400).json({
        error:
          'Псевдонім має починатися з @ і містити 3–32 латинські літери, цифри або «_».',
      });
      return;
    }

    const users = loadUsers();

    if (
      users.some((u) => u.name.trim().toLowerCase() === name.toLowerCase())
    ) {
      res.status(409).json({
        error: 'Користувач із таким ім’ям уже зареєстрований.',
      });
      return;
    }

    if (users.some((u) => u.email === email)) {
      res.status(409).json({
        error: 'Ця електронна пошта вже використовується.',
      });
      return;
    }

    if (
      RESERVED_HANDLES.has(handle) ||
      users.some((u) => u.handle.toLowerCase() === handle)
    ) {
      res.status(409).json({
        error: 'Цей @псевдонім уже зайнятий. Оберіть інший.',
      });
      return;
    }

    const id = `usr-${crypto.randomUUID()}`;
    const avatarBg = AVATAR_PALETTE[users.length % AVATAR_PALETTE.length];
    const newUser: StoredUser = {
      id,
      name,
      email,
      birthDate,
      gender,
      handle,
      initial: name.charAt(0).toUpperCase(),
      avatarBg,
      city: 'Україна',
      bio: 'Новий автор на платформі «Чорнило».',
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
      worksCount: 0,
      followersLabel: '0',
      followingCount: 0,
    };

    users.push(newUser);
    saveUsers(users);

    const token = signSessionToken(newUser.id);
    res.status(201).json({
      token,
      user: toPrivateUser(newUser),
    });
  });

  app.post('/api/auth/login', authRateLimit, (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Некоректні дані запиту.' });
      return;
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!name || !password) {
      res.status(400).json({
        error: 'Введіть ім’я та пароль для входу.',
      });
      return;
    }

    const users = loadUsers();
    const user = users.find(
      (u) => u.name.trim().toLowerCase() === name.toLowerCase(),
    );

    if (!user) {
      verifyPassword(password, DUMMY_PASSWORD_HASH);
      res.status(401).json({
        error: 'Невірне ім’я або пароль.',
      });
      return;
    }

    const valid = verifyPassword(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({
        error: 'Невірне ім’я або пароль.',
      });
      return;
    }

    const token = signSessionToken(user.id);
    res.json({
      token,
      user: toPrivateUser(user),
    });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    const user = (req as Request & { authUser?: StoredUser }).authUser;
    if (!user) {
      res.status(401).json({ error: 'Потрібна авторизація.' });
      return;
    }
    res.json({ user: toPrivateUser(user) });
  });

  app.patch('/api/auth/profile', requireAuth, (req, res) => {
    const authUser = (req as Request & { authUser?: StoredUser }).authUser;
    if (!authUser) {
      res.status(401).json({ error: 'Потрібна авторизація.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Некоректні дані запиту.' });
      return;
    }

    const users = loadUsers();
    const index = users.findIndex((u) => u.id === authUser.id);
    if (index === -1) {
      res.status(404).json({ error: 'Користувача не знайдено.' });
      return;
    }

    const current = users[index];
    let nextName = current.name;
    if (typeof body.name === 'string' && body.name.trim()) {
      const candidate = body.name.trim();
      if (candidate.length < 2 || candidate.length > 60) {
        res.status(400).json({
          error: 'Ім’я має містити від 2 до 60 символів.',
        });
        return;
      }
      const collision = users.some(
        (u) =>
          u.id !== current.id &&
          u.name.trim().toLowerCase() === candidate.toLowerCase(),
      );
      if (collision) {
        res.status(409).json({
          error: 'Це ім’я вже використовується іншим акаунтом.',
        });
        return;
      }
      nextName = candidate;
    }

    const nextCity =
      typeof body.city === 'string' && body.city.trim()
        ? body.city.trim().slice(0, 60)
        : current.city;
    const nextBio =
      typeof body.bio === 'string'
        ? body.bio.trim().slice(0, 400)
        : current.bio;

    const updated: StoredUser = {
      ...current,
      name: nextName,
      initial: nextName.charAt(0).toUpperCase(),
      city: nextCity,
      bio: nextBio,
    };

    users[index] = updated;
    saveUsers(users);

    res.json({ user: toPrivateUser(updated) });
  });

  app.get('/api/users/search', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const qWithoutAt = q.replace(/^@+/, '');
    const users = loadUsers();

    const matched = users
      .filter((u) => {
        if (!q) return true;
        const handleLower = u.handle.toLowerCase();
        const handlePlain = handleLower.replace(/^@+/, '');
        return (
          u.name.toLowerCase().includes(q) ||
          handleLower.includes(q) ||
          (qWithoutAt.length > 0 && handlePlain.includes(qWithoutAt)) ||
          u.city.toLowerCase().includes(q)
        );
      })
      .map(toPublicAuthor);

    res.json({ users: matched });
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
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
