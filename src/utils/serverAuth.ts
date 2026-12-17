import type { Request, Response, NextFunction } from 'express';
import { ACCESS_DENIED_MESSAGE, isAuthorizedEmail } from './authAllowlist';

export interface VerifiedTokenPayload {
  uid: string;
  email?: string;
  email_verified?: boolean;
}

export type TokenVerifier = (idToken: string) => Promise<VerifiedTokenPayload>;

export function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token.length > 0 ? token : null;
}

export function createRequireAuthorizedUser(verifyToken: TokenVerifier | null) {
  return async function requireAuthorizedUser(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    if (!verifyToken) {
      res.status(503).json({
        error: 'Konfigurasi autentikasi Firebase server belum tersedia.',
      });
      return;
    }

    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      res.status(401).json({
        error: 'Autentikasi diperlukan. Silakan masuk dengan akun Google terdaftar.',
      });
      return;
    }

    try {
      const decoded = await verifyToken(token);
      if (!isAuthorizedEmail(decoded.email, decoded.email_verified === true)) {
        res.status(403).json({ error: ACCESS_DENIED_MESSAGE });
        return;
      }
      next();
    } catch {
      res.status(401).json({
        error: 'Sesi autentikasi tidak valid atau telah kedaluwarsa. Silakan masuk kembali.',
      });
    }
  };
}
