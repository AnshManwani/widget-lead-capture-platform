import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { NextRequest } from 'next/server';
import prisma from './prisma';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-do-not-use-in-prod';
const TOKEN_EXPIRY = '24h';

export interface TokenPayload {
  tenantId: string;
  email: string;
}

/** Sign a JWT for an authenticated tenant */
export function signToken(tenantId: string, email: string): string {
  return jwt.sign({ tenantId, email } as TokenPayload, JWT_SECRET, {
    expiresIn: TOKEN_EXPIRY,
  });
}

/** Verify and decode a JWT */
export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, JWT_SECRET) as TokenPayload;
}

/** Hash a plaintext password */
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

/** Compare plaintext against a hash */
export async function comparePassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/**
 * Extract and verify the Bearer token from a request.
 * Returns the tenant record or null if auth fails.
 */
export async function authenticateRequest(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  try {
    const token = authHeader.slice(7);
    const payload = verifyToken(token);
    const tenant = await prisma.tenant.findUnique({
      where: { id: payload.tenantId },
    });
    return tenant;
  } catch {
    return null;
  }
}
