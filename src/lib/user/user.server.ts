import "server-only";

import { AuditedType, Authority, SortDirection, User, UserEdge } from "@/gql/schema";
import { graphql } from "@/gql";
import { createResourceClient, runMutationField, runQuery } from "@/lib/graphql.server";

export const UserSummary = graphql(`
    fragment UserSummary on User {
        id
        externalId
        email
        authorities {
            id
            label
        }
        spexare {
            id
            firstName
            lastName
            nickName
        }
        spexareAutoLink
    }
`);

export const UserFull = graphql(`
    fragment UserFull on User {
        ...UserSummary
        createdAt
        createdBy
        lastModifiedAt
        lastModifiedBy
    }
`);

const UserPagedSummary = graphql(`
    query UserPagedSummary($first: Int, $last: Int, $after: String, $before: String, $sort: [String], $direction: SortDirection, $filter: String) {
        userPaged(first: $first, last: $last, after: $after, before: $before, sort: $sort, direction: $direction, filter: $filter) {
            edges { cursor node { ...UserSummary } }
            pageInfo { hasNextPage hasPreviousPage startCursor endCursor }
            totalCount
        }
    }
`);

const UserPagedFull = graphql(`
    query UserPagedFull($first: Int, $last: Int, $after: String, $before: String, $sort: [String], $direction: SortDirection, $filter: String) {
        userPaged(first: $first, last: $last, after: $after, before: $before, sort: $sort, direction: $direction, filter: $filter) {
            edges { cursor node { ...UserFull } }
            pageInfo { hasNextPage hasPreviousPage startCursor endCursor }
            totalCount
        }
    }
`);

const UserGetQuery = graphql(`
    query UserGet($id: ID!) {
        user(id: $id) { ...UserFull }
    }
`);

const UserExportQuery = graphql(`
    query UserExport($ids: [ID], $filter: String, $type: ImpexType!) {
        userExport(ids: $ids, filter: $filter, type: $type) { id }
    }
`);

// Read-only apart from the spexare link: accounts, their roles and state are managed in Medlemskap.
const client = createResourceClient<User, UserEdge, never, never>({
  singular: "user",
  pagedSummaryQuery: UserPagedSummary,
  pagedFullQuery: UserPagedFull,
  getQuery: UserGetQuery,
  exportQuery: UserExportQuery,
  auditedType: AuditedType.User,
  cacheTag: "user",
  restPath: "users",
  defaultSort: ["id"],
  defaultDirection: SortDirection.Asc,
  defaultFilter: "",
});

export const { getPaged, get, exp, revisions } = client;

const SpexareAddMutation = graphql(`
    mutation UserSpexareAdd($userId: ID!, $id: ID!) {
        userSpexareAdd(userId: $userId, id: $id)
    }
`);

const SpexareRemoveMutation = graphql(`
    mutation UserSpexareRemove($userId: ID!) {
        userSpexareRemove(userId: $userId)
    }
`);

const SpexareAutoLinkSetMutation = graphql(`
    mutation UserSpexareAutoLinkSet($userId: ID!, $enabled: Boolean!) {
        userSpexareAutoLinkSet(userId: $userId, enabled: $enabled)
    }
`);

const UserSearchQuery = graphql(`
    query UserSearch($query: String!, $first: Int!) {
        userSearch(query: $query, first: $first) { ...UserSummary }
    }
`);

const AuthoritiesQuery = graphql(`
    query Authorities {
        authorities {
            id
            label
        }
    }
`);

/**
 * Users to pick from, found by the email, username or name of their account or by the name of their spexare.
 */
export async function search(query: string, first = 20): Promise<User[]> {
  const data = await runQuery(UserSearchQuery, { query, first });
  return (data?.userSearch ?? []) as User[];
}

/**
 * The Spexregister roles, labelled in the user's language.
 */
export async function getAuthorities(): Promise<Authority[]> {
  const data = await runQuery(AuthoritiesQuery, {});
  return (data?.authorities ?? []) as Authority[];
}

/**
 * Links the user to their spexare.
 */
export async function addSpexare(userId: string, id: string) {
  return runMutationField(SpexareAddMutation, { userId, id }, "userSpexareAdd");
}

/**
 * Unlinks the user from their spexare.
 */
export async function removeSpexare(userId: string) {
  return runMutationField(SpexareRemoveMutation, { userId }, "userSpexareRemove");
}

/**
 * Whether the user is linked to their spexare by email when they have none: on until an admin removes a link by hand.
 */
export async function setSpexareAutoLink(userId: string, enabled: boolean) {
  return runMutationField(SpexareAutoLinkSetMutation, { userId, enabled }, "userSpexareAutoLinkSet");
}
