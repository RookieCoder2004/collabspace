import { prisma } from '../../config/database';
import { hashPassword, verifyPassword } from '../../lib/password';
import {
  signAccessToken, signRefreshToken, verifyRefreshToken,
  hashToken, generateRefreshTokenExpiry,
} from '../../lib/jwt';
import { AppError } from '../../lib/AppError';
import type { RegisterDto, LoginDto, RefreshDto } from './auth.schema';
import type { User } from '@prisma/client';

function sanitizeUser(user: User) {
  const { passwordHash, providerId, ...safe } = user;
  return safe;
}

function issueTokens(user: Pick<User, 'id' | 'email'>) {
  const accessToken  = signAccessToken({ sub: user.id, email: user.email });
  const refreshToken = signRefreshToken({ sub: user.id, email: user.email });
  return { accessToken, refreshToken };
}

export async function register(dto: RegisterDto) {
  const existing = await prisma.user.findUnique({ where: { email: dto.email } });
  if (existing) throw AppError.conflict('Email already in use', 'EMAIL_TAKEN');

  const passwordHash = await hashPassword(dto.password);
  const user = await prisma.user.create({
    data: { email: dto.email, name: dto.name, passwordHash },
  });

  const tokens = issueTokens(user);
  await prisma.refreshToken.create({
    data: {
      userId:    user.id,
      token:     hashToken(tokens.refreshToken),
      expiresAt: generateRefreshTokenExpiry(),
    },
  });

  return { user: sanitizeUser(user), tokens };
}

export async function login(dto: LoginDto) {
  const user = await prisma.user.findUnique({ where: { email: dto.email } });
  if (!user || !user.passwordHash) throw AppError.unauthorized('Invalid credentials');

  const valid = await verifyPassword(dto.password, user.passwordHash);
  if (!valid) throw AppError.unauthorized('Invalid credentials');

  const tokens = issueTokens(user);
  await prisma.refreshToken.create({
    data: {
      userId:    user.id,
      token:     hashToken(tokens.refreshToken),
      expiresAt: generateRefreshTokenExpiry(),
    },
  });

  return { user: sanitizeUser(user), tokens };
}

export async function refresh(dto: RefreshDto) {
  let payload;
  try {
    payload = verifyRefreshToken(dto.refreshToken);
  } catch {
    throw AppError.unauthorized('Invalid or expired refresh token');
  }

  const hashed = hashToken(dto.refreshToken);
  const stored = await prisma.refreshToken.findUnique({ where: { token: hashed } });

  if (!stored || stored.userId !== payload.sub || stored.expiresAt < new Date()) {
    throw AppError.unauthorized('Refresh token revoked or expired');
  }

  // Rotate — delete old, issue new
  await prisma.refreshToken.delete({ where: { id: stored.id } });

  const user = await prisma.user.findUniqueOrThrow({ where: { id: payload.sub } });
  const tokens = issueTokens(user);
  await prisma.refreshToken.create({
    data: {
      userId:    user.id,
      token:     hashToken(tokens.refreshToken),
      expiresAt: generateRefreshTokenExpiry(),
    },
  });

  return { tokens };
}

export async function logout(rawRefreshToken: string) {
  const hashed = hashToken(rawRefreshToken);
  await prisma.refreshToken.deleteMany({ where: { token: hashed } });
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  return sanitizeUser(user);
}
