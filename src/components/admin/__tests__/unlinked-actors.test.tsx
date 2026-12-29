import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { UnlinkedActors } from "@/components/admin/unlinked-actors.client";
import { getUnlinkedActorsPageAction } from "@/app/(app)/admin/maintenance/unlinked-actors/actions.server";
import { getSpexCharactersAction, updateActorAction } from "@/app/(app)/spexare/actions.server";
import { pageOf } from "@/test/table-harness";
import type { UnlinkedActor } from "@/lib/spexare/activity/task-activity/actor/actor.server";

const refresh = vi.hoisted(() => vi.fn());

vi.mock("@/hooks/use-refresh.client", () => ({ useRefresh: () => refresh }));
vi.mock("@/app/(app)/admin/maintenance/unlinked-actors/actions.server", () => ({
  getUnlinkedActorsPageAction: vi.fn(),
}));
vi.mock("@/app/(app)/spexare/actions.server", () => ({
  getRestorePreviewAction: vi.fn(),
  restoreRevisionAction: vi.fn(),
  getSpexCharactersAction: vi.fn(),
  updateActorAction: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const actor = (id: string, role: string): UnlinkedActor => ({
  id,
  role,
  vocal: { id: "B1" },
  activityId: `activity-${id}`,
  taskActivityId: `task-activity-${id}`,
  spexare: { id: `spexare-${id}`, firstName: "Ada", lastName: `Lovelace ${id}` },
  spex: { id: "spex-1", year: "1984", title: "Lasse-Maja" },
  task: { id: "task-1", name: "Skådespelare" },
});

const character = (id: string, name: string, retired = false) => ({
  id,
  name,
  retired,
  position: 1,
  spexId: "spex-1",
});

async function pick(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getAllByRole("button", { name: /pickFor/ })[0]);
  await user.click(await screen.findByRole("option", { name }));
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getSpexCharactersAction).mockResolvedValue([
    character("c1", "Länsman"),
    character("c2", "Struken", true),
  ] as never);
  vi.mocked(updateActorAction).mockResolvedValue({ id: "1" } as never);
});

describe("UnlinkedActors", () => {
  it("links each row to the spexare's activities", () => {
    render(<UnlinkedActors initialData={pageOf([actor("1", "Lansmannen")])} />);

    expect(screen.getByText("Lansmannen")).toBeInTheDocument();
    expect(screen.getByText("Lasse-Maja (1984)")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ada Lovelace 1" })).toHaveAttribute(
      "href",
      "/spexare?open=spexare-1&tab=activities"
    );
  });

  it("links the actor to the picked character, keeping the role, and stays on the page", async () => {
    const user = userEvent.setup();

    vi.mocked(getUnlinkedActorsPageAction).mockResolvedValue(pageOf([actor("2", "Turisten")]));
    render(<UnlinkedActors initialData={pageOf([actor("1", "Lansmannen"), actor("2", "Turisten")])} />);
    await pick(user, "Länsman");

    expect(updateActorAction).toHaveBeenCalledWith("spexare-1", "activity-1", "task-activity-1", "B1", "1", {
      vocalId: "B1",
      role: "Lansmannen",
      characterId: "c1",
    });
    await waitFor(() => expect(screen.queryByText("Lansmannen")).not.toBeInTheDocument());
    expect(toast.success).toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("starts over when the last actor of the page is linked", async () => {
    render(<UnlinkedActors initialData={pageOf([actor("1", "Lansmannen")])} />);
    await pick(userEvent.setup(), "Länsman");

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(getUnlinkedActorsPageAction).not.toHaveBeenCalled();
  });

  it("offers no retired characters", async () => {
    render(<UnlinkedActors initialData={pageOf([actor("1", "Lansmannen")])} />);
    await userEvent.setup().click(screen.getByRole("button", { name: /pickFor/ }));

    expect(await screen.findByRole("option", { name: "Länsman" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Struken" })).not.toBeInTheDocument();
  });

  it("keeps the actor in the list when linking fails", async () => {
    vi.mocked(updateActorAction).mockRejectedValue(new Error("boom"));
    render(<UnlinkedActors initialData={pageOf([actor("1", "Lansmannen")])} />);
    await pick(userEvent.setup(), "Länsman");

    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(screen.getByText("Lansmannen")).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
  });
});
