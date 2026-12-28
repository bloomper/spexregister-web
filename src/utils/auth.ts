import { AccessTokenClaims, type Role } from "@/types/auth";

// Signing in and out is the same in every application
export {
  SSO_CHECKED_COOKIE,
  RETURN_TO_HEADER,
  normalizeTheme,
  returnPath,
  loginHref,
  silentLoginHref,
} from "@bloomper/fgv-web-ui/shell/auth";

export const isAdmin = (roles: Role[]) => roles.includes("ADMIN");
export const isEditor = (roles: Role[]) => roles.includes("EDITOR");
export const isUser = (roles: Role[]) => roles.includes("USER");
export const isAdminOrEditor = (roles: Role[]) => roles.some((r) => ["ADMIN", "EDITOR"].includes(r));

function normalizeRole(value: string): Role | null {
  const v = value.trim().toUpperCase();
  if (v === "ADMIN" || v === "EDITOR" || v === "USER") {
    return v;
  }
  return null;
}

/**
 * The Spexregister roles in an access token, from the `fgv-spexregister` client's roles, once each.
 */
export function extractRolesFromClaims(claims: AccessTokenClaims): Role[] {
  const rawRoles = claims.resource_access?.["fgv-spexregister"]?.roles ?? [];
  const roles = rawRoles.map(normalizeRole).filter((r): r is Role => r !== null);

  return Array.from(new Set(roles));
}
