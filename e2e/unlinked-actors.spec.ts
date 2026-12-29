import { expect, test } from "./fixtures";
import { MOCK_PORT } from "./constants";

test("an actor leaves the list when its character is picked", async ({ page }) => {
  await page.goto("/admin/maintenance");
  await page.getByRole("link", { name: "Visa okopplade skådespelare" }).click();

  await expect(page.getByRole("heading", { name: "Okopplade skådespelare", level: 1 })).toBeVisible();

  const row = page.getByRole("row").filter({ hasText: "Alfred" });
  await expect(row).toContainText("Nobel (2024)");

  await row.getByRole("button", { name: "Välj roll för Alfred" }).click();
  await expect(page.getByRole("option", { name: "Struken roll" })).toHaveCount(0);
  await page.getByRole("option", { name: "Alfred Nobel" }).click();

  await expect(page.getByText("Alfred kopplades till Alfred Nobel")).toBeVisible();
  await expect(row).toHaveCount(0);
  await expect(page.getByRole("row").filter({ hasText: "Dynamitgubben" })).toBeVisible();
});

test("an unlinked actor's row opens the spexare's activities", async ({ page }) => {
  await page.goto("/admin/maintenance/unlinked-actors");

  await page.getByRole("row").filter({ hasText: "Alfred" }).getByRole("cell").first().click();

  await expect(page).toHaveURL(/\/spexare\?open=1&tab=activities/);
});

test.describe("by role", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("an editor reaches the unlinked actors but not the maintenance jobs", async ({ page, request }) => {
    await request.post(`http://localhost:${MOCK_PORT}/__roles`, { data: { roles: ["EDITOR"] } });
    await page.goto("/api/auth/login");
    await page.goto("/admin/maintenance/unlinked-actors");

    await expect(page.getByText("Dynamitgubben")).toBeVisible();

    await page.goto("/admin/maintenance");
    await expect(page.getByRole("heading", { name: "Du har inte behörighet" })).toBeVisible();
  });

  test("a user does not see the unlinked actors", async ({ page, request }) => {
    await request.post(`http://localhost:${MOCK_PORT}/__roles`, { data: { roles: ["USER"] } });
    await page.goto("/api/auth/login");
    await page.goto("/admin/maintenance/unlinked-actors");
    await expect(page.getByRole("heading", { name: "Du har inte behörighet" })).toBeVisible();
  });
});
