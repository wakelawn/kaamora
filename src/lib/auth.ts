// KAAMORA authentication — stateless JWT sessions in an httpOnly cookie.
// Passwords hashed with bcrypt. Roles are minted at registration time and can
// only be changed by an ADMIN via server-side operations; the token payload is
// verified on every request and re-checked against the database for sensitive
// operations (e.g. suspension).
import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, ROLES, type Role } from "@/lib/constants";

function getSecret(): Uint8Array {
  const rawSecret = process.env.AUTH_SECRET;
  if (process.env.NODE_ENV === "production" && !rawSecret) {
    throw new Error("AUTH_SECRET environment variable must be set in production.");
  }
  return new TextEncoder().encode(
    rawSecret ?? "kaamora-dev-secret-change-me-in-production"
  );
}

export type SessionPayload = {
  sub: string; // user id
  role: Role;
  email: string;
  name: string;
};

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ role: payload.role, email: payload.email, name: payload.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setIssuer("kaamora")
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecret());
}

export async function setSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await createSessionToken(payload);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_MAX_AGE_SECONDS,
    path: "/",
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", { httpOnly: true, maxAge: 0, path: "/" });
}

/** Read and verify the session cookie. Returns null when unauthenticated. */
export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret(), { issuer: "kaamora" });
    if (!payload.sub || !payload.role) return null;
    return {
      sub: payload.sub,
      role: payload.role as Role,
      email: String(payload.email ?? ""),
      name: String(payload.name ?? ""),
    };
  } catch {
    return null;
  }
}

/** Session + fresh database lookup; detects suspension between requests. */
export async function getActiveUser() {
  const session = await getSession();
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.sub },
    include: { professionalProfile: { include: { city: true, locality: true } }, city: true },
  });
  if (!user || !user.isActive || user.suspendedAt) return null;
  return user;
}

export async function requireRole(...roles: Role[]) {
  const user = await getActiveUser();
  if (!user || !roles.includes(user.role as Role)) return null;
  return user;
}

export function isValidRole(role: string): role is Role {
  return Object.values(ROLES).includes(role as Role);
}
