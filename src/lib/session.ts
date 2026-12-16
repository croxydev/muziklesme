import { cookies } from "next/headers";
import { EncryptJWT, jwtDecrypt } from "jose";
import { createHash } from "node:crypto";
export type Session = { id: string; kind: "anonymous" };
const options = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};
function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32)
    throw new Error("SESSION_SECRET must be at least 32 characters");
  return createHash("sha256").update(secret).digest();
}
export async function seal(value: Record<string, unknown>, ttl: string) {
  return new EncryptJWT(value)
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuedAt()
    .setExpirationTime(ttl)
    .encrypt(key());
}
export async function unseal(token: string) {
  return (await jwtDecrypt(token, key())).payload;
}
export async function saveSession(session: Session) {
  (await cookies()).set("anonify_session", await seal(session, "7d"), {
    ...options,
    maxAge: 604800,
  });
}
export async function getSession(): Promise<Session | null> {
  try {
    const token = (await cookies()).get("anonify_session")?.value;
    if (!token) return null;
    const payload = await unseal(token);
    return payload.kind === "anonymous" && typeof payload.id === "string"
      ? { id: payload.id, kind: "anonymous" }
      : null;
  } catch {
    return null;
  }
}
export { options as cookieOptions };
