import { expect, test } from "./fixtures";

test.use({ storageState: { cookies: [], origins: [] } });
// A page another FGV application links to, opened by someone not logged in here
const PAGE = "/spexare/search?q=Grace";

test("a link into the application comes back to its page after logging in", async ({ page }) => {
  await page.goto(PAGE);

  // The silent login finds no Keycloak session and comes back to the page, which offers the login button
  await page.waitForURL((url) => `${url.pathname}${url.search}` === PAGE);
  const login = page.locator(`a[href="/api/auth/login?returnTo=${encodeURIComponent(PAGE)}"]`);
  await expect(login).toBeVisible();

  await login.click();

  await page.waitForURL((url) => !url.pathname.startsWith("/api/auth"));
  expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe(PAGE);
  await expect(page.locator('[data-slot="sidebar"]').first()).toBeAttached();
});
