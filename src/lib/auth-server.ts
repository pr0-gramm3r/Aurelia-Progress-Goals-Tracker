import { NextRequest } from 'next/server';
import { adminAuth } from './firebase-admin.ts';
import { getOrCreateUser } from '../db/queries.ts';

export interface AuthenticatedDbUser {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  photoUrl: string | null;
}

export async function authenticateRequest(
  req: NextRequest
): Promise<AuthenticatedDbUser | null> {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const dbUser = await getOrCreateUser({
      uid: decoded.uid,
      email: decoded.email ?? `${decoded.uid}@user.local`,
      displayName: decoded.name ?? null,
      photoUrl: decoded.picture ?? null,
    });
    return dbUser;
  } catch (error) {
    console.error('Failed to verify Firebase ID token:', error);
    return null;
  }
}
