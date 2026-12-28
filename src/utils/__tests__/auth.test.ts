import { describe, expect, it } from "vitest";
import {
  extractRolesFromClaims,
  isAdmin,
  isAdminOrEditor,
  isEditor,
  isUser,
  loginHref,
  returnPath,
  silentLoginHref,
} from "@/utils/auth";
import type { AccessTokenClaims } from "@/types/auth";

describe("role predicates", () => {
  it("isAdmin / isEditor / isUser check membership", () => {
    expect(isAdmin(["ADMIN"])).toBe(true);
    expect(isAdmin(["EDITOR", "USER"])).toBe(false);
    expect(isEditor(["EDITOR"])).toBe(true);
    expect(isEditor(["ADMIN"])).toBe(false);
    expect(isUser(["USER"])).toBe(true);
    expect(isUser([])).toBe(false);
  });

  it("isAdminOrEditor is true for either role only", () => {
    expect(isAdminOrEditor(["ADMIN"])).toBe(true);
    expect(isAdminOrEditor(["EDITOR"])).toBe(true);
    expect(isAdminOrEditor(["USER"])).toBe(false);
    expect(isAdminOrEditor([])).toBe(false);
  });
});

describe("extractRolesFromClaims", () => {
  const claimsWith = (roles?: string[]): AccessTokenClaims => ({
    resource_access: { "fgv-spexregister": { roles } },
  });

  it("returns [] when resource_access is missing", () => {
    expect(extractRolesFromClaims({})).toEqual([]);
  });

  it("returns [] when the fgv-spexregister client is missing", () => {
    expect(extractRolesFromClaims({ resource_access: {} })).toEqual([]);
  });

  it("normalizes case and trims whitespace", () => {
    expect(extractRolesFromClaims(claimsWith(["admin", " Editor ", "user"])).sort()).toEqual([
      "ADMIN",
      "EDITOR",
      "USER",
    ]);
  });

  it("drops unknown roles", () => {
    expect(extractRolesFromClaims(claimsWith(["ADMIN", "SUPERUSER", "guest"]))).toEqual(["ADMIN"]);
  });

  it("de-duplicates roles", () => {
    expect(extractRolesFromClaims(claimsWith(["ADMIN", "admin", "ADMIN"]))).toEqual(["ADMIN"]);
  });
});

describe("coming back after logging in", () => {
  it("keeps a path in this application with its query and fragment", () => {
    expect(returnPath("/pages/42?tab=2#roles")).toBe("/pages/42?tab=2#roles");
    expect(returnPath("/")).toBe("/");
  });

  it("never leads to another site or to the API", () => {
    for (const value of [
      null,
      "",
      "pages",
      "//evil.example",
      "/\\evil.example",
      "/\t/evil.example",
      "/\n/evil.example",
      "https://evil.example/",
      "/api/auth/login",
    ]) {
      expect(returnPath(value)).toBe("/");
    }
  });

  it("builds the login addresses, leaving out the start page", () => {
    expect(loginHref("/pages/42?tab=2")).toBe("/api/auth/login?returnTo=%2Fpages%2F42%3Ftab%3D2");
    expect(loginHref("/")).toBe("/api/auth/login");
    expect(loginHref(null)).toBe("/api/auth/login");
    expect(silentLoginHref("/pages/42")).toBe("/api/auth/login?silent=1&returnTo=%2Fpages%2F42");
    expect(silentLoginHref("//evil.example")).toBe("/api/auth/login?silent=1");
  });
});
