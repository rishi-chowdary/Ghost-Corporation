import { scryptSync, randomBytes, timingSafeEqual, createHmac } from "crypto";
import { cookies } from "next/headers";

const JWT_SECRET = process.env.JWT_SECRET || "supersecretjwtkeychangeinproduction12345!";

/**
 * Hash a password using scryptSync.
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

/**
 * Verify a password against a stored scrypt hash.
 */
export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [salt, hash] = stored.split(":");
    if (!salt || !hash) return false;
    const testHash = scryptSync(password, salt, 64).toString("hex");
    return timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(testHash, "hex"));
  } catch (err) {
    return false;
  }
}

/**
 * Sign a payload as a simple secure signed session token (HMAC-SHA256).
 */
export function signSession(payload: any, expiresInDays = 7): string {
  const exp = Date.now() + expiresInDays * 24 * 60 * 60 * 1000;
  const dataObject = { ...payload, exp };
  
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const data = Buffer.from(JSON.stringify(dataObject)).toString("base64url");
  
  const signature = createHmac("sha256", JWT_SECRET)
    .update(`${header}.${data}`)
    .digest("base64url");
    
  return `${header}.${data}.${signature}`;
}

/**
 * Verify the signature and expiration of a signed session token.
 */
export function verifySession(token: string): any | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  
  const [header, data, signature] = parts;
  const expectedSignature = createHmac("sha256", JWT_SECRET)
    .update(`${header}.${data}`)
    .digest("base64url");
    
  try {
    const isSignatureValid = timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
    if (!isSignatureValid) return null;
    
    const payload = JSON.parse(Buffer.from(data, "base64url").toString());
    if (payload.exp && Date.now() > payload.exp) {
      return null; // Expired
    }
    return payload;
  } catch {
    return null;
  }
}

/**
 * Retrieve the current verified session from Request cookies.
 */
export function getSession(): any | null {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get("ghost_session")?.value;
    if (!token) return null;
    return verifySession(token);
  } catch (err) {
    return null;
  }
}
