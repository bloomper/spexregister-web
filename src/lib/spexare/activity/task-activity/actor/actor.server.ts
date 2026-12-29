import "server-only";

import { Actor, ActorCreate, ActorUpdate, SortDirection, SpexCharacter } from "@/gql/schema";
import { graphql } from "@/gql";
import type { UnlinkedActorSummaryFragment } from "@/gql/graphql";
import { mutateForData, runMutationField, runQuery } from "@/lib/graphql.server";
import type { CursorPage } from "@/types/pagination";
import { mapConnection } from "@/utils/utils.server";

export const ActorSummary = graphql(`
    fragment ActorSummary on Actor {
        id
        role
        vocal {
            id
            label
        }
        character {
            id
            name
        }
    }
`);

export const ActorFull = graphql(`
    fragment ActorFull on Actor {
        ...ActorSummary
        createdAt
        createdBy
        lastModifiedAt
        lastModifiedBy
    }
`);

const ActorCreateMutation = graphql(`
    mutation ActorCreate($spexareId: ID!, $activityId: ID!, $taskActivityId: ID!, $vocalId: ID!, $input: ActorCreate!, $characterId: ID) {
        actorCreate(spexareId: $spexareId, activityId: $activityId, taskActivityId: $taskActivityId, vocalId: $vocalId, input: $input, characterId: $characterId) {
            ...ActorFull
        }
    }
`);

const ActorUpdateMutation = graphql(`
    mutation ActorUpdate($spexareId: ID!, $activityId: ID!, $taskActivityId: ID!, $vocalId: ID!, $input: ActorUpdate!, $characterId: ID) {
        actorUpdate(spexareId: $spexareId, activityId: $activityId, taskActivityId: $taskActivityId, vocalId: $vocalId, input: $input, characterId: $characterId) {
            ...ActorFull
        }
    }
`);

const SpexCharactersQuery = graphql(`
    query SpexCharacters($spexId: ID!) {
        spexCharacters(spexId: $spexId) {
            id
            name
            position
            retired
            spexId
        }
    }
`);

export const UnlinkedActorSummary = graphql(`
    fragment UnlinkedActorSummary on UnlinkedActor {
        id
        role
        vocal {
            id
        }
        activityId
        taskActivityId
        spexare {
            id
            firstName
            lastName
        }
        spex {
            id
            year
            title
        }
        task {
            id
            name
        }
    }
`);

const UnlinkedActorsPagedQuery = graphql(`
    query UnlinkedActorsPaged($first: Int, $last: Int, $after: String, $before: String, $sort: [String]!, $direction: SortDirection) {
        actorUnlinkedPaged(first: $first, last: $last, after: $after, before: $before, sort: $sort, direction: $direction) {
            edges { cursor node { ...UnlinkedActorSummary } }
            pageInfo { hasNextPage hasPreviousPage startCursor endCursor }
            totalCount
        }
    }
`);

const ActorDeleteMutation = graphql(`
    mutation ActorDelete($spexareId: ID!, $activityId: ID!, $taskActivityId: ID!, $vocalId: ID!, $id: ID!) {
        actorDelete(spexareId: $spexareId, activityId: $activityId, taskActivityId: $taskActivityId, vocalId: $vocalId, id: $id)
    }
`);

/**
 * The characters an actor of the spex may play, copied from Spexipedia: its own and, for a revival, its parent's.
 */
export async function getCharacters(spexId: string): Promise<SpexCharacter[]> {
  const data = await runQuery(SpexCharactersQuery, { spexId });

  return (data?.spexCharacters ?? []) as SpexCharacter[];
}

export type UnlinkedActor = UnlinkedActorSummaryFragment;

export const UNLINKED_PAGE_SIZE = 15;

const SPEX_YEAR = "taskActivity.activity.spexActivity.spex.year";

/**
 * A page of the actors whose free-text role could not be matched to a character of the spex, by the year of the spex
 * unless sorted, and then by role. For editors and administrators.
 */
export async function getUnlinkedPage(args: {
  first?: number;
  last?: number;
  after?: string | null;
  before?: string | null;
  sort?: string[];
  direction?: SortDirection;
}): Promise<CursorPage<UnlinkedActor>> {
  const sort = args.sort?.length ? args.sort : [SPEX_YEAR];
  const data = await runQuery(
    UnlinkedActorsPagedQuery,
    {
      first: args.first ?? null,
      last: args.last ?? null,
      after: args.after ?? null,
      before: args.before ?? null,
      sort: sort.includes("role") ? sort : [...sort, "role"],
      direction: args.direction ?? SortDirection.Asc,
    },
    { fetchOptions: { next: { tags: ["spexare"] } } }
  );

  return mapConnection(data?.actorUnlinkedPaged) as CursorPage<UnlinkedActor>;
}

export async function create(
  spexareId: string,
  activityId: string,
  taskActivityId: string,
  vocalId: string,
  input: ActorCreate,
  characterId?: string | null
): Promise<Actor> {
  return mutateForData(
    ActorCreateMutation,
    {
      spexareId,
      activityId,
      taskActivityId,
      vocalId,
      input,
      characterId: characterId ?? null,
    },
    "actorCreate",
    "No data created"
  ) as Promise<Actor>;
}

/**
 * Changes the actor. A null characterId clears the character.
 */
export async function update(
  spexareId: string,
  activityId: string,
  taskActivityId: string,
  vocalId: string,
  id: string,
  input: Omit<ActorUpdate, "id">,
  characterId: string | null
): Promise<Actor> {
  return mutateForData(
    ActorUpdateMutation,
    {
      spexareId,
      activityId,
      taskActivityId,
      vocalId,
      input: { ...input, id },
      characterId,
    },
    "actorUpdate",
    "No data updated"
  ) as Promise<Actor>;
}

export async function del(spexareId: string, activityId: string, taskActivityId: string, vocalId: string, id: string) {
  return runMutationField(ActorDeleteMutation, { spexareId, activityId, taskActivityId, vocalId, id }, "actorDelete");
}
