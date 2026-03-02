import { createHmac, timingSafeEqual } from "node:crypto";
import { config } from "../config.js";

const SESSION_COOKIE = "tm_session";

type SessionPayload = {
  userId: string;
  role: "PLATFORM_ADMIN" | "TOURNAMENT_ADMIN";
  exp: number;
};

const base64UrlEncode = (value: string) => Buffer.from(value).toString("base64url");
const base64UrlDecode = (value: string) => Buffer.from(value, "base64url").toString("utf8");

const sign = (payload: string) =>
  createHmac("sha256", config.SESSION_SECRET).update(payload).digest("base64url");

export const createSessionToken = (userId: string, role: SessionPayload["role"]) => {
  const payload = base64UrlEncode(
    JSON.stringify({
      userId,
      role,
      exp: Date.now() + 1000 * 60 * 60 * 12
    } satisfies SessionPayload)
  );

  return `${payload}.${sign(payload)}`;
};

export const verifySessionToken = (token?: string) => {
  if (!token) {
    return null;
  }

  const [payloadPart, signaturePart] = token.split(".");
  if (!payloadPart || !signaturePart) {
    return null;
  }

  const expectedSignature = sign(payloadPart);
  const provided = Buffer.from(signaturePart);
  const expected = Buffer.from(expectedSignature);
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return null;
  }

  try {
    const payload = JSON.parse(base64UrlDecode(payloadPart)) as SessionPayload;
    if (payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
};

export const readCookieValue = (cookieHeader: string | undefined, name: string) => {
  if (!cookieHeader) {
    return undefined;
  }

  const cookies = cookieHeader.split(";").map((part) => part.trim());
  const match = cookies.find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : undefined;
};

export const buildSessionCookie = (token: string) =>
  `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200`;

export const buildClearedSessionCookie = () =>
  `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;

export const sessionCookieName = SESSION_COOKIE;
