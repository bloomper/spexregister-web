// Both projects: what every test needs, in Node and in jsdom alike. The DOM part is in vitest.setup.dom.ts.
import { vi } from "vitest";

vi.mock("next-intl", () => ({
  useTranslations: () =>
    Object.assign(
      (key: string, values?: Record<string, unknown>) => (values ? `${key}:${JSON.stringify(values)}` : key),
      { has: () => false }
    ),
  useLocale: () => "sv",
}));

vi.mock("@/auth", () => ({
  auth: { api: { getSession: vi.fn(), getAccessToken: vi.fn() } },
}));
