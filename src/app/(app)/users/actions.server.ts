"use server";

import { Policies } from "@/utils/policy.server";
import { withPolicyAction } from "@/utils/route.server";
import {
  addSpexare,
  exp,
  get,
  getPaged,
  removeSpexare,
  revisions,
  setSpexareAutoLink,
} from "@/lib/user";
import { getPaged as getSpexarePaged } from "@/lib/spexare";
import { getRestorePreview, restore } from "@/lib/audit/audit.server";
import { revalidateTag } from "next/cache";
import { AuditedType, ImpexType, SortDirection } from "@/gql/schema";
import { textFilter } from "@/utils/filter";

export async function getPageAction(args: {
  first?: number;
  last?: number;
  after?: string | null;
  before?: string | null;
  sort?: string[];
  direction?: SortDirection;
  filter?: string;
  full?: boolean | string;
}) {
  return withPolicyAction(Policies.user.requireRead, async () => {
    return getPaged({
      ...args,
      full: args.full === true || args.full === "true",
    });
  });
}

export async function getAction(id: string) {
  return withPolicyAction(Policies.user.requireRead, async () => {
    return get(id);
  });
}

export async function exportAction(ids: string[] | null, filter: string | null, type: ImpexType) {
  return withPolicyAction(Policies.user.requireExport, async () => {
    return await exp(ids, filter, type);
  });
}

export async function addSpexareAction(userId: string, id: string) {
  return withPolicyAction(Policies.user.requireUpdate, async () => {
    const result = await addSpexare(userId, id);
    revalidate();
    return result;
  });
}

export async function removeSpexareAction(userId: string) {
  return withPolicyAction(Policies.user.requireUpdate, async () => {
    const result = await removeSpexare(userId);
    revalidate();
    return result;
  });
}

export async function searchSpexareAction(query: string) {
  return withPolicyAction(Policies.user.requireRead, async () => {
    const nameFilter = textFilter(["firstName", "lastName", "nickName"], query);
    if (!nameFilter) {
      return [];
    }
    const result = await getSpexarePaged({
      first: 10,
      filter: `${nameFilter} AND user:NULL`,
      full: false,
    });
    return result.items;
  });
}

export async function getRevisionsAction(id: string) {
  return withPolicyAction(Policies.user.requireRead, async () => {
    return revisions(id);
  });
}

export async function getRestorePreviewAction(type: AuditedType, id: string, revision: number, cascade: boolean) {
  return withPolicyAction(Policies.audit.requireRestore, async () => {
    return getRestorePreview(type, id, revision, cascade);
  });
}

export async function restoreRevisionAction(
  type: AuditedType,
  id: string,
  revision: number,
  cascade: boolean,
  reason?: string
) {
  return withPolicyAction(Policies.audit.requireRestore, async () => {
    const result = await restore(type, id, revision, cascade, reason);
    revalidate();
    return result;
  });
}

function revalidate() {
  revalidateTag("user", "max");
}

export async function setSpexareAutoLinkAction(userId: string, enabled: boolean) {
  return withPolicyAction(Policies.user.requireUpdate, async () => {
    const result = await setSpexareAutoLink(userId, enabled);
    revalidate();
    return result;
  });
}
