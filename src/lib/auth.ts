import crypto from "crypto";
import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";

const SESSION_COOKIE = "autocare_session";

const globalForAuth = globalThis as unknown as { __devSecret?: string };

function getSecret(): string {
  const secret = process.env.APP_SECRET;
  if (process.env.NODE_ENV === "production") {
    if (!secret || secret.length < 32) {
      throw new Error(
        "APP_SECRET must be set to at least 32 characters in production."
      );
    }
    return secret;
  }
  if (secret && secret.length >= 16) return secret;
  if (!globalForAuth.__devSecret) {
    globalForAuth.__devSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalForAuth.__devSecret;
}

export interface SessionPayload {
  userId: string;
  role: string;
  tv: number;
  exp: number;
}

export function signSession(payload: SessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifySession(token: string): SessionPayload | null {
  try {
    const [data, sig] = token.split(".");
    if (!data || !sig) return null;
    const expectedSig = crypto
      .createHmac("sha256", getSecret())
      .update(data)
      .digest("base64url");
    if (sig.length !== expectedSig.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
      return null;
    }
    const parsed = JSON.parse(
      Buffer.from(data, "base64url").toString("utf8")
    ) as SessionPayload;
    if (
      typeof parsed.userId !== "string" ||
      typeof parsed.role !== "string" ||
      typeof parsed.tv !== "number" ||
      !Number.isFinite(parsed.tv) ||
      typeof parsed.exp !== "number" ||
      !Number.isFinite(parsed.exp)
    ) {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = verifySession(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      specialty: true,
      phone: true,
      active: true,
      tokenVersion: true,
    },
  });

  if (!user || !user.active || user.tokenVersion !== payload.tv) return null;
  return user;
}

export async function verifyCsrfOrigin(): Promise<boolean> {
  try {
    const hdrs = await headers();
    const origin = hdrs.get("origin");
    if (!origin) return true; // Same-origin/non-browser requests without Origin header
    const originHost = new URL(origin).host;
    const host = hdrs.get("x-forwarded-host") || hdrs.get("host");
    if (host && originHost === host) return true;
    if (process.env.APP_BASE_URL) {
      try {
        if (new URL(process.env.APP_BASE_URL).host === originHost) return true;
      } catch {
        // ignore invalid APP_BASE_URL
      }
    }
    return false;
  } catch {
    return false;
  }
}

export async function requireRole(allowedRoles?: string[]) {
  if (!(await verifyCsrfOrigin())) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Forbidden: invalid request origin" },
        { status: 403 }
      ),
    };
  }

  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Forbidden: insufficient role permissions" },
        { status: 403 }
      ),
    };
  }
  return { user, errorResponse: null };
}

export { SESSION_COOKIE };
