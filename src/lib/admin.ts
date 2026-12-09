function normalizeEnvEmail(value?: string): string {
  if (!value) return "";
  return value.trim().replace(/^['"]+|['"]+$/g, "").trim().toLowerCase();
}

export function isAdminEmail(email?: string | null): boolean {
  const configuredAdminEmail = normalizeEnvEmail(process.env.ADMIN_EMAIL);
  if (!configuredAdminEmail) {
    console.error("[admin] ADMIN_EMAIL env variable is not set. Admin login disabled.");
    return false;
  }
  return (email?.trim().toLowerCase() ?? "") === configuredAdminEmail;
}
