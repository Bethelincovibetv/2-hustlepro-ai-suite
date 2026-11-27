import crypto from "node:crypto";

export interface AdminIdentity {
  id: string;
  email: string;
  display_name: string;
}

interface StoredAdminCredential {
  email: string;
  salt: string;
  hash: string;
}

interface ActiveSession {
  email: string;
  expiresAt: number;
}

export class AdminAuthError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "AdminAuthError";
    this.status = status;
  }
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function timingSafeTextMatch(a: string, b: string): boolean {
  const digestA = crypto.createHash("sha256").update(a).digest();
  const digestB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function hashPassword(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString("hex");
}

function verifyPasswordHash(password: string, saltHex: string, expectedHashHex: string): boolean {
  const derived = crypto.scryptSync(password, saltHex, 64);
  const expected = Buffer.from(expectedHashHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function createAdminAuthManager(getEnv: () => NodeJS.ProcessEnv = () => process.env) {
  let claimedAdmin: StoredAdminCredential | null = null;
  const ephemeralSecret = crypto.randomBytes(32).toString("hex");
  const activeTokens = new Map<string, ActiveSession>();

  function getSessionSecret(): string {
    return getEnv().ADMIN_SESSION_SECRET?.trim() || ephemeralSecret;
  }

  function getEnvConfig(): { passcode: string; email: string } {
    const env = getEnv();
    return {
      passcode: env.ADMIN_PASSCODE?.trim() || "",
      email: env.ADMIN_EMAIL?.trim().toLowerCase() || "",
    };
  }

  function issueToken(email: string): { token: string; admin: AdminIdentity } {
    const jti = crypto.randomBytes(24).toString("hex");
    const expiresAt = Date.now() + SESSION_TTL_MS;
    const payload = Buffer.from(JSON.stringify({ email, jti, exp: expiresAt })).toString("base64url");
    const sig = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
    const token = `${payload}.${sig}`;
    activeTokens.set(jti, { email, expiresAt });

    return {
      token,
      admin: {
        id: "admin-" + crypto.createHash("sha256").update(email).digest("hex").slice(0, 12),
        email,
        display_name: "Administrator",
      },
    };
  }

  function parseAndVerifyToken(token: string): { email: string; jti: string } | null {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    if (!payload || !sig) return null;

    const expectedSig = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
    if (!timingSafeTextMatch(sig, expectedSig)) return null;

    try {
      const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
        email?: string;
        jti?: string;
        exp?: number;
      };
      if (!decoded.email || !decoded.jti || !decoded.exp) return null;
      if (Date.now() > decoded.exp) {
        activeTokens.delete(decoded.jti);
        return null;
      }
      const record = activeTokens.get(decoded.jti);
      if (!record || Date.now() > record.expiresAt) {
        activeTokens.delete(decoded.jti);
        return null;
      }
      return { email: decoded.email, jti: decoded.jti };
    } catch {
      return null;
    }
  }

  return {
    getStatus(): { envConfigured: boolean; claimed: boolean } {
      const { passcode } = getEnvConfig();
      return {
        envConfigured: Boolean(passcode),
        claimed: Boolean(claimedAdmin),
      };
    },

    setupFirstAdmin(emailRaw: string, passwordRaw: string): { token: string; admin: AdminIdentity } {
      const { passcode } = getEnvConfig();
      if (passcode || claimedAdmin) {
        throw new AdminAuthError(409, "Administrator credentials are already configured.");
      }

      const email = String(emailRaw || "").trim().toLowerCase();
      const password = String(passwordRaw || "");
      if (!EMAIL_REGEX.test(email)) {
        throw new AdminAuthError(400, "Please enter a valid administrator email address.");
      }
      if (password.length < 8) {
        throw new AdminAuthError(400, "Administrator password must be at least 8 characters.");
      }

      const salt = crypto.randomBytes(16).toString("hex");
      const hash = hashPassword(password, salt);
      claimedAdmin = { email, salt, hash };

      return issueToken(email);
    },

    login(emailRaw: string, passwordRaw: string): { token: string; admin: AdminIdentity } {
      const email = String(emailRaw || "").trim().toLowerCase();
      const password = String(passwordRaw || "");
      if (!EMAIL_REGEX.test(email) || !password) {
        throw new AdminAuthError(400, "Email and password are required.");
      }

      const envCfg = getEnvConfig();
      if (envCfg.passcode) {
        if (envCfg.email && !timingSafeTextMatch(email, envCfg.email)) {
          throw new AdminAuthError(401, "Invalid administrator credentials.");
        }
        if (!timingSafeTextMatch(password, envCfg.passcode)) {
          throw new AdminAuthError(401, "Invalid administrator credentials.");
        }
        return issueToken(envCfg.email || email);
      }

      if (!claimedAdmin) {
        throw new AdminAuthError(403, "Administrator setup has not been completed yet.");
      }

      if (!timingSafeTextMatch(email, claimedAdmin.email)) {
        throw new AdminAuthError(401, "Invalid administrator credentials.");
      }
      if (!verifyPasswordHash(password, claimedAdmin.salt, claimedAdmin.hash)) {
        throw new AdminAuthError(401, "Invalid administrator credentials.");
      }

      return issueToken(claimedAdmin.email);
    },

    verifyBearer(authHeader?: string): AdminIdentity {
      const raw = String(authHeader || "");
      const token = raw.startsWith("Bearer ") ? raw.slice(7).trim() : "";
      if (!token) {
        throw new AdminAuthError(401, "Missing administrator token.");
      }
      const parsed = parseAndVerifyToken(token);
      if (!parsed) {
        throw new AdminAuthError(401, "Invalid or expired administrator session.");
      }
      return {
        id: "admin-" + crypto.createHash("sha256").update(parsed.email).digest("hex").slice(0, 12),
        email: parsed.email,
        display_name: "Administrator",
      };
    },

    logoutBearer(authHeader?: string): void {
      const raw = String(authHeader || "");
      const token = raw.startsWith("Bearer ") ? raw.slice(7).trim() : "";
      if (!token) return;
      const parsed = parseAndVerifyToken(token);
      if (parsed) {
        activeTokens.delete(parsed.jti);
      }
    },
  };
}

export const adminAuthManager = createAdminAuthManager();
