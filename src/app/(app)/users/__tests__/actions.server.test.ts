import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  addSpexareAction,
  getPageAction,
  removeSpexareAction,
  searchSpexareAction,
  setSpexareAutoLinkAction,
} from "@/app/(app)/users/actions.server";
import { addSpexare, getPaged, removeSpexare, setSpexareAutoLink } from "@/lib/user";
import { getPaged as getSpexarePaged } from "@/lib/spexare";
import { revalidateTag } from "next/cache";

vi.mock("@/utils/route.server", () => ({
  withPolicyAction: (_policy: unknown, cb: () => unknown) => cb(),
}));
vi.mock("@/utils/policy.server", () => {
  const deep = new Proxy({}, { get: () => deep });
  return { Policies: deep };
});
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));

vi.mock("@/lib/user", () => ({
  getPaged: vi.fn(),
  get: vi.fn(),
  exp: vi.fn(),
  revisions: vi.fn(),
  addSpexare: vi.fn(),
  removeSpexare: vi.fn(),
  setSpexareAutoLink: vi.fn(),
}));
vi.mock("@/lib/spexare", () => ({ getPaged: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("user getPageAction", () => {
  it.each([
    [true, true],
    ["true", true],
    [false, false],
    ["false", false],
    [undefined, false],
  ])("coerces full=%p to %p", async (input, expected) => {
    await getPageAction({ full: input as boolean | string | undefined });
    expect(getPaged).toHaveBeenCalledWith(expect.objectContaining({ full: expected }));
  });
});

describe("user spexare link", () => {
  it("links, unlinks and sets the automatic link, revalidating each time", async () => {
    await addSpexareAction("u1", "s1");
    await removeSpexareAction("u1");
    await setSpexareAutoLinkAction("u1", false);

    expect(addSpexare).toHaveBeenCalledWith("u1", "s1");
    expect(removeSpexare).toHaveBeenCalledWith("u1");
    expect(setSpexareAutoLink).toHaveBeenCalledWith("u1", false);
    expect(revalidateTag).toHaveBeenCalledTimes(3);
  });
});

describe("user searchSpexareAction", () => {
  it("builds a Lucene filter over name fields constrained to unlinked spexare and returns items", async () => {
    vi.mocked(getSpexarePaged).mockResolvedValue({
      items: [{ id: "s1" }],
      pageInfo: { hasNextPage: false, hasPreviousPage: false, startCursor: null, endCursor: null },
    } as never);

    const result = await searchSpexareAction("Ann");

    expect(getSpexarePaged).toHaveBeenCalledWith({
      first: 10,
      filter: "(firstName:*Ann* OR lastName:*Ann* OR nickName:*Ann*) AND user:NULL",
      full: false,
    });
    expect(result).toEqual([{ id: "s1" }]);
  });
});
