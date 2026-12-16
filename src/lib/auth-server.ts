import crypto from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export interface AuthenticatedDbUser {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  photoUrl: string | null;
}

const DEFAULT_ACCOUNTS = [
  {
    uid: 'ayush',
    displayName: 'Ayush',
    email: 'ayush@aurelia.local',
    initialPassword:
      process.env.AYUSH_INITIAL_PASSWORD?.trim() || 'Ayush@2026',
  },
  {
    uid: 'divyanshu',
    displayName: 'Divyanshu',
    email: 'divyanshu@aurelia.local',
    initialPassword:
      process.env.DIVYANSHU_INITIAL_PASSWORD?.trim() || 'Divyanshu@2026',
  },
] as const;

let seededPromise: Promise<void> | null = null;

function getTokenSecret(): string {
  const explicit = process.env.AUTH_SECRET?.trim();
  if (explicit) return explicit;
  const fallbackSeed =
    process.env.SQL_PASSWORD?.trim() || 'aurelia-personal-workspace-key';
  return crypto
    .createHash('sha256')
    .update(`aurelia:${fallbackSeed}`)
    .digest('hex');
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, 'hex');
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

interface TokenPayload {
  userId: number;
  uid: string;
  exp: number;
}

export function signSessionToken(user: AuthenticatedDbUser): string {
  const payload: TokenPayload = {
    userId: user.id,
    uid: user.uid,
    exp: Date.now() + 30 * 24 * 60 * 60 * 1000, // 30 days
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const sig = crypto
    .createHmac('sha256', getTokenSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getTokenSecret())
    .update(encoded)
    .digest('base64url');

  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as TokenPayload;
    if (
      typeof payload.userId !== 'number' ||
      typeof payload.uid !== 'string' ||
      typeof payload.exp !== 'number' ||
      payload.exp < Date.now()
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function ensureDefaultAccounts(): Promise<void> {
  if (!seededPromise) {
    seededPromise = (async () => {
      await db.execute(
        sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text`
      );
      for (const acct of DEFAULT_ACCOUNTS) {
        const [existing] = await db
          .select()
          .from(users)
          .where(eq(users.uid, acct.uid));

        if (!existing) {
          await db.insert(users).values({
            uid: acct.uid,
            email: acct.email,
            displayName: acct.displayName,
            passwordHash: hashPassword(acct.initialPassword),
          });
        } else if (!existing.passwordHash) {
          await db
            .update(users)
            .set({
              displayName: existing.displayName || acct.displayName,
              passwordHash: hashPassword(acct.initialPassword),
            })
            .where(eq(users.id, existing.id));
        }
      }
    })().catch((err) => {
      seededPromise = null;
      throw err;
    });
  }
  await seededPromise;
}

export async function loginWithNameAndPassword(
  nameInput: string,
  password: string
): Promise<{ user: AuthenticatedDbUser; token: string } | null> {
  await ensureDefaultAccounts();
  const normalizedName = nameInput.trim().toLowerCase();
  if (!normalizedName || !password) return null;

  const [row] = await db
    .select()
    .from(users)
    .where(eq(users.uid, normalizedName));

  if (!row || !row.passwordHash) return null;
  if (!verifyPassword(password, row.passwordHash)) return null;

  const user: AuthenticatedDbUser = {
    id: row.id,
    uid: row.uid,
    email: row.email,
    displayName: row.displayName,
    photoUrl: row.photoUrl,
  };
  const token = signSessionToken(user);
  return { user, token };
}

export async function changeUserPassword(
  userId: number,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  if (newPassword.length < 4) {
    return {
      ok: false,
      error: 'New password must be at least 4 characters long.',
    };
  }

  const [row] = await db.select().from(users).where(eq(users.id, userId));
  if (!row || !row.passwordHash) {
    return { ok: false, error: 'Account not found.' };
  }

  if (!verifyPassword(currentPassword, row.passwordHash)) {
    return { ok: false, error: 'Current password is incorrect.' };
  }

  await db
    .update(users)
    .set({ passwordHash: hashPassword(newPassword) })
    .where(eq(users.id, userId));

  return { ok: true };
}

export async function authenticateRequest(
  req: Request
): Promise<AuthenticatedDbUser | null> {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  const [row] = await db
    .select()
    .from(users)
    .where(eq(users.id, payload.userId));

  if (!row) return null;
  return {
    id: row.id,
    uid: row.uid,
    email: row.email,
    displayName: row.displayName,
    photoUrl: row.photoUrl,
  };
}
