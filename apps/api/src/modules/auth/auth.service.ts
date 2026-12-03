
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { prisma } from "../../lib/prisma";
import type {
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
  ChangePasswordInput,
} from "./auth.validation";

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET!;
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET!;

if (!ACCESS_SECRET || !REFRESH_SECRET) {
  throw new Error("JWT secrets are missing");
}

const ACCESS_TTL = "15m";
const REFRESH_TTL = "7d";

function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function createAccessToken(userId: string) {
  return jwt.sign({ sub: userId }, ACCESS_SECRET, {
    algorithm: "HS256",
    expiresIn: ACCESS_TTL,
  });
}

function createRefreshToken(userId: string) {
  return jwt.sign({ sub: userId }, REFRESH_SECRET, {
    algorithm: "HS256",
    expiresIn: REFRESH_TTL,
  });
}

function getRefreshExpiry() {
  return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
}

function createAuthResult(
  user: { id: string; name: string; email: string },
  refreshToken: string
) {
  return {
    user,
    accessToken: createAccessToken(user.id),
    refreshToken,
  };
}

export async function registerUser(data: RegisterInput) {
  const email = data.email.toLowerCase();

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new Error("EMAIL_ALREADY_EXISTS");
  }

  const hashedPassword = await bcrypt.hash(data.password, 12);

  const user = await prisma.user.create({
    data: {
      name: data.name,
      email,
      password: hashedPassword,
    },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  const refreshToken = createRefreshToken(user.id);

  await prisma.session.create({
    data: {
      userId: user.id,
      refreshTokenHash: hashToken(refreshToken),
      expiresAt: getRefreshExpiry(),
    },
  });

  return createAuthResult(user, refreshToken);
}

export async function loginUser(data: LoginInput) {
  const email = data.email.toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const isValid = await bcrypt.compare(
    data.password,
    user.password
  );

  if (!isValid) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
  };

  const refreshToken = createRefreshToken(user.id);

  await prisma.session.create({
    data: {
      userId: user.id,
      refreshTokenHash: hashToken(refreshToken),
      expiresAt: getRefreshExpiry(),
    },
  });

  return createAuthResult(safeUser, refreshToken);
}

export async function refreshUserSession(token: string) {
  let payload: jwt.JwtPayload;

  try {
    const decoded = jwt.verify(token, REFRESH_SECRET, {
      algorithms: ["HS256"],
    });

    if (typeof decoded === "string" || !decoded.sub) {
      throw new Error("INVALID_TOKEN");
    }

    payload = decoded;
  } catch {
    throw new Error("INVALID_REFRESH_TOKEN");
  }

  const oldHash = hashToken(token);

  const session = await prisma.session.findUnique({
    where: { refreshTokenHash: oldHash },
    include: { user: true },
  });

  if (
    !session ||
    session.expiresAt <= new Date() ||
    session.userId !== payload.sub
  ) {
    throw new Error("INVALID_REFRESH_TOKEN");
  }

  // Rotate the refresh token.
  const newRefreshToken = createRefreshToken(session.userId);

  const updated = await prisma.session.updateMany({
    where: {
      id: session.id,
      refreshTokenHash: oldHash,
    },
    data: {
      refreshTokenHash: hashToken(newRefreshToken),
      expiresAt: getRefreshExpiry(),
    },
  });

  if (updated.count !== 1) {
    throw new Error("INVALID_REFRESH_TOKEN");
  }

  const user = {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
  };

  return createAuthResult(user, newRefreshToken);
}

export async function logoutUser(token?: string) {
  if (!token) return;

  await prisma.session.deleteMany({
    where: {
      refreshTokenHash: hashToken(token),
    },
  });
}

export async function getAuthenticatedUser(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
    },
  });
}

export async function revokeAllUserSessions(userId: string) {
  await prisma.session.deleteMany({
    where: { userId },
  });
}


// UPDATE AUTHENTICATED USER PROFILE
export async function updateAuthenticatedUser(
  userId: string,
  data: UpdateProfileInput
) {
  const existingUser = await prisma.user.findFirst({
    where: {
      email: data.email,
      NOT: { id: userId },
    },
    select: { id: true },
  });

  if (existingUser) {
    throw new Error("EMAIL_ALREADY_EXISTS");
  }

  return prisma.user.update({
    where: { id: userId },
    data: {
      name: data.name,
      email: data.email,
    },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
    },
  });
}

// CHANGE AUTHENTICATED USER PASSWORD
export async function changeUserPassword(
  userId: string,
  data: ChangePasswordInput
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      password: true,
    },
  });

  if (!user) {
    throw new Error("USER_NOT_FOUND");
  }

  const isValid = await bcrypt.compare(
    data.currentPassword,
    user.password
  );

  if (!isValid) {
    throw new Error("INVALID_CURRENT_PASSWORD");
  }

  const hashedPassword = await bcrypt.hash(
    data.newPassword,
    12
  );

  // Update password and revoke all refresh-token sessions atomically.
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    }),

    prisma.session.deleteMany({
      where: { userId },
    }),
  ]);
}