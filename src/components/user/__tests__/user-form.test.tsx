import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { UserForm } from "@/components/user/user-form.client";
import type { User } from "@/gql/schema";

const actions = vi.hoisted(() => ({
  addSpexareAction: vi.fn(),
  removeSpexareAction: vi.fn(),
  searchSpexareAction: vi.fn(),
  setSpexareAutoLinkAction: vi.fn(),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("@/app/(app)/users/actions.server", () => actions);
vi.mock("sonner", () => ({ toast }));
vi.mock("@/components/edit-queue/edit-form-shell.client", () => ({
  EditFormShell: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
}));
vi.mock("@/components/edit-queue/edit-queue-form-state.client", () => ({ useReportEditQueueFormState: vi.fn() }));

const USER = {
  id: "7",
  email: "anna@example.com",
  externalId: "kc-7",
  authorities: [{ id: "ROLE_EDITOR", label: "Redaktör" }],
  spexare: { id: "s1", firstName: "Anna", lastName: "Andersson" },
  spexareAutoLink: true,
} as unknown as User;

/** Embedded, as in the edit queue: the page submits the form by its id. */
const show = (item: User, onSuccess = vi.fn(), onError = vi.fn()) => {
  const view = render(
    <UserForm
      item={item}
      onSuccess={onSuccess}
      onError={onError}
      embedded
      formId="user-form"
    />
  );

  return {
    ...view,
    submit: () => fireEvent.submit(view.container.querySelector("form#user-form")!),
    onSuccess,
    onError,
  };
};

/** The picker button; the search field in its open popover is a combobox too. */
const spexareBox = () => screen.getAllByRole("combobox")[0];

describe("UserForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.values(actions).forEach((action) => action.mockResolvedValue(undefined));
    actions.searchSpexareAction.mockResolvedValue([
      { id: "s2", firstName: "Bertil", lastName: "Berg", nickName: "Bebben" },
    ]);
  });

  it("shows the account and its roles without letting them be edited", () => {
    show(USER);

    expect(screen.getByText("anna@example.com")).toBeInTheDocument();
    expect(screen.getByText("kc-7")).toBeInTheDocument();
    expect(screen.getByText("Redaktör")).toBeInTheDocument();
    expect(screen.getByText("User.managedInMedlemskap")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("saves nothing when nothing changed", async () => {
    const { submit, onSuccess } = show(USER);

    submit();

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(actions.addSpexareAction).not.toHaveBeenCalled();
    expect(actions.removeSpexareAction).not.toHaveBeenCalled();
    expect(actions.setSpexareAutoLinkAction).not.toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("Common.updateSuccess");
  });

  it("unlinks the spexare", async () => {
    const { submit, onSuccess } = show(USER);

    expect(spexareBox()).toHaveTextContent("Anna Andersson");
    const buttons = screen.getAllByRole("button");

    await userEvent.click(buttons[buttons.length - 1]);
    expect(spexareBox()).toHaveTextContent("Common.select");
    submit();

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(actions.removeSpexareAction).toHaveBeenCalledWith("7");
  });

  it("links another spexare", async () => {
    const { submit, onSuccess } = show(USER);

    await userEvent.click(spexareBox());
    await userEvent.type(await screen.findByPlaceholderText("User.spexareSearchPlaceholder"), "Be");
    await userEvent.click(await screen.findByText("Bertil Berg"));
    expect(spexareBox()).toHaveTextContent("Bertil Berg");
    expect(actions.searchSpexareAction).toHaveBeenCalledWith("Be");
    submit();

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(actions.addSpexareAction).toHaveBeenCalledWith("7", "s2");
  });

  it("turns the automatic link to a spexare off", async () => {
    const { submit, onSuccess } = show(USER);

    await userEvent.click(screen.getByRole("switch", { name: "User.spexareAutoLink" }));
    submit();

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(actions.setSpexareAutoLinkAction).toHaveBeenCalledWith("7", false);
  });

  it("tells when saving fails", async () => {
    actions.removeSpexareAction.mockRejectedValue(new Error("FORBIDDEN"));
    const { submit, onSuccess, onError } = show(USER);

    const buttons = screen.getAllByRole("button");
    await userEvent.click(buttons[buttons.length - 1]);
    submit();

    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(toast.error).toHaveBeenCalledWith("Common.errorOccurred");
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
