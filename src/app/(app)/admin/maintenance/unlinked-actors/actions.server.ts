"use server";

import type { SortDirection } from "@/gql/schema";
import { getUnlinkedPage } from "@/lib/spexare/activity/task-activity/actor";
import { Policies } from "@/utils/policy.server";
import { withPolicyAction } from "@/utils/route.server";

export async function getUnlinkedActorsPageAction(args: {
  first?: number;
  last?: number;
  after?: string | null;
  before?: string | null;
  sort?: string[];
  direction?: SortDirection;
}) {
  return withPolicyAction(Policies.unlinkedActor.requireRead, async () => getUnlinkedPage(args));
}
