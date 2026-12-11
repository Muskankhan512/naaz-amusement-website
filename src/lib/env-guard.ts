type SecretEnvName =
  | "SCAN_SECRET"
  | "COUNTER_SECRET"
  | "ADMIN_SECRET"
  | "USER_SECRET";

const MIN_PROD_SECRET_LEN = 32;

/**
 * Read a signing secret strictly from process.env with NO fallback value.
 * In NODE_ENV==="production", also enforces minimum length of 32 characters.
 */
export function requireSigningSecret(name: SecretEnvName): string {
  const value = process.env[name]?.trim() ?? "";
  if (!value) {
    const msg = `[security] ${name} environment variable is missing. Refusing to proceed.`;
    console.error(msg);
    throw new Error(msg);
  }
  if (process.env.NODE_ENV === "production" && value.length < MIN_PROD_SECRET_LEN) {
    const msg = `[security] ${name} must be at least ${MIN_PROD_SECRET_LEN} characters in production. Refusing to proceed.`;
    console.error(msg);
    throw new Error(msg);
  }
  return value;
}

/**
 * Startup/login guard for production: fails closed if any required secret is missing/short
 * or if ADMIN_EMAIL is missing when required.
 */
export function validateLoginEnvironment(options: {
  secrets: SecretEnvName[];
  requireAdminEmail?: boolean;
}): { ok: boolean; error?: string } {
  if (process.env.NODE_ENV !== "production") {
    try {
      for (const secretName of options.secrets) {
        requireSigningSecret(secretName);
      }
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Security configuration error.",
      };
    }
  }

  for (const secretName of options.secrets) {
    const raw = process.env[secretName]?.trim() ?? "";
    if (!raw || raw.length < MIN_PROD_SECRET_LEN) {
      const msg = `[security] Production guard failed: ${secretName} is missing or shorter than ${MIN_PROD_SECRET_LEN} characters.`;
      console.error(msg);
      return { ok: false, error: msg };
    }
  }

  if (options.requireAdminEmail) {
    const adminEmail =
      process.env.ADMIN_EMAIL?.trim().replace(/^['"]+|['"]+$/g, "").trim() ?? "";
    if (!adminEmail) {
      const msg =
        "[security] Production guard failed: ADMIN_EMAIL environment variable is missing.";
      console.error(msg);
      return { ok: false, error: msg };
    }
  }

  return { ok: true };
}
