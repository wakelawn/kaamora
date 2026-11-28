import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { SESSION_COOKIE } from "@/lib/constants";

function getSecret(): Uint8Array {
  const rawSecret = process.env.AUTH_SECRET;
  if (process.env.NODE_ENV === "production" && !rawSecret) {
    throw new Error("AUTH_SECRET environment variable must be set in production.");
  }
  return new TextEncoder().encode(
    rawSecret ?? "kaamora-dev-secret-change-me-in-production"
  );
}

const ROLE_HOME: Record<string, string> = {
  CUSTOMER: "/customer",
  PROFESSIONAL: "/professional",
  ADMIN: "/admin",
};

async function readSession(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret(), { issuer: "kaamora" });
    return payload as { sub: string; role: string };
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await readSession(req);
  const role = session?.role;

  const isAuthPage = pathname === "/login" || pathname === "/register" || pathname === "/forgot-password" || pathname === "/reset-password";
  if (isAuthPage && role) {
    return NextResponse.redirect(new URL(ROLE_HOME[role] ?? "/", req.url));
  }

  if (pathname.startsWith("/onboarding/professional") && role !== "PROFESSIONAL") {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  const dashboards: Array<[string, string]> = [
    ["/customer", "CUSTOMER"],
    ["/professional", "PROFESSIONAL"],
    ["/admin", "ADMIN"],
  ];
  for (const [prefix, requiredRole] of dashboards) {
    if (pathname.startsWith(prefix)) {
      if (!session) {
        const url = new URL("/login", req.url);
        url.searchParams.set("next", pathname);
        return NextResponse.redirect(url);
      }
      if (role !== requiredRole) {
        return NextResponse.redirect(new URL((role && ROLE_HOME[role]) ?? "/", req.url));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/customer/:path*", "/professional/:path*", "/admin/:path*", "/onboarding/professional", "/login", "/register", "/forgot-password", "/reset-password"],
};
