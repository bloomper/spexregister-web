import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Role } from "@/types/auth";
import { AuditedType } from "@/gql/schema";
import { getMine, revisions } from "@/lib/spexare";
import { getRelatedRevisions } from "@/lib/audit/audit.server";
import { getRelatedTypeRevisionsAction, getRevisionsAction } from "../actions.server";

const caller = vi.hoisted(() => ({ roles: [] as Role[] }));

vi.mock("server-only", () => ({}));
vi.mock("@/utils/auth.server", () => ({
  requireAnyRole: async (required: Role[]) =>
    required.some((role) => caller.roles.includes(role))
      ? { ok: true, roles: caller.roles }
      : { ok: false, status: 403, message: "Not authorized" },
  requireUser: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("@/lib/spexare", () => ({ getMine: vi.fn(), revisions: vi.fn(), spexareFormSchema: {} }));
vi.mock("@/lib/audit/audit.server", () => ({
  getRelatedRevisions: vi.fn(),
  getRestorePreview: vi.fn(),
  restore: vi.fn(),
}));
vi.mock("@/lib/spexare/bulk", () => ({}));
vi.mock("@/lib/spexare/address", () => ({}));
vi.mock("@/lib/spexare/consent", () => ({}));
vi.mock("@/lib/spexare/membership", () => ({}));
vi.mock("@/lib/spexare/tagging", () => ({}));
vi.mock("@/lib/spexare/toggle", () => ({}));
vi.mock("@/lib/spexare/activity", () => ({}));
vi.mock("@/lib/spexare/activity/spex-activity", () => ({}));
vi.mock("@/lib/spexare/activity/task-activity", () => ({}));
vi.mock("@/lib/spexare/activity/task-activity/actor", () => ({}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getMine).mockResolvedValue({ id: "mine", partner: { id: "partner" } } as never);
  vi.mocked(revisions).mockResolvedValue([]);
  vi.mocked(getRelatedRevisions).mockResolvedValue([]);
});

describe("the history of a spexare", () => {
  it.each(["other", "partner"])("is refused to a user when the spexare is not their own (%s)", async (id) => {
    caller.roles = ["USER"];

    await expect(getRevisionsAction(id)).rejects.toThrow("Not authorized");
    await expect(getRelatedTypeRevisionsAction(id, AuditedType.Address)).rejects.toThrow("Not authorized");
    expect(revisions).not.toHaveBeenCalled();
    expect(getRelatedRevisions).not.toHaveBeenCalled();
  });

  it("is refused to a user without a spexare", async () => {
    caller.roles = ["USER"];
    vi.mocked(getMine).mockResolvedValue(null);

    await expect(getRevisionsAction("other")).rejects.toThrow("Not authorized");
  });

  it("is given to a user for their own spexare", async () => {
    caller.roles = ["USER"];

    await getRevisionsAction("mine");
    await getRelatedTypeRevisionsAction("mine", AuditedType.Address);

    expect(revisions).toHaveBeenCalledWith("mine");
    expect(getRelatedRevisions).toHaveBeenCalledWith(AuditedType.Spexare, "mine", AuditedType.Address);
  });

  it.each<Role>(["EDITOR", "ADMIN"])("is given to %s for any spexare", async (role) => {
    caller.roles = [role];

    await getRevisionsAction("other");
    await getRelatedTypeRevisionsAction("other", AuditedType.Address);

    expect(revisions).toHaveBeenCalledWith("other");
    expect(getRelatedRevisions).toHaveBeenCalledOnce();
    expect(getMine).not.toHaveBeenCalled();
  });
});
