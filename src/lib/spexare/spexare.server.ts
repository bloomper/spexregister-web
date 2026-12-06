import "server-only";

import {
  AggregationFilterInput,
  AuditedType,
  Facet,
  ImpexType,
  JobReference,
  ReportType,
  SortDirection,
  Spexare,
  SpexareCreate,
  SpexareEdge,
  SpexareUpdate,
} from "@/gql/schema";
import { SpexareWithFacetsPage } from "@/types/pagination";
import { mapConnection } from "@/utils/utils.server";
import axios from "@/lib/axios.server";
import { graphql } from "@/gql";
import { createResourceClient, runMutationField, runQuery } from "@/lib/graphql.server";

export const SpexareBase = graphql(`
    fragment SpexareBase on Spexare {
        id
        firstName
        lastName
        nickName
        deceased
        published
        graduation
        comment
        imageUrl
        permissions {
            write
            delete
        }
        partner {
            id
            firstName
            lastName
            nickName
            deceased
            published
            imageUrl
        }
    }
`);

export const SpexareSummary = graphql(`
    fragment SpexareSummary on Spexare {
        ...SpexareBase
    }
`);

export const SpexareFull = graphql(`
    fragment SpexareFull on Spexare {
        ...SpexareBase
        socialSecurityNumber
        activities {
            ...ActivityFull
        }
        addresses {
            ...AddressFull
        }
        consents {
            ...ConsentFull
        }
        memberships {
            ...MembershipFull
        }
        taggings {
            ...TaggingFull
        }
        toggles {
            ...ToggleFull
        }
        createdAt
        createdBy
        lastModifiedAt
        lastModifiedBy
    }
`);

const SpexarePagedSummary = graphql(`
    query SpexarePagedSummary($first: Int, $last: Int, $after: String, $before: String, $sort: [String], $direction: SortDirection, $filter: String) {
        spexarePaged(first: $first, last: $last, after: $after, before: $before, sort: $sort, direction: $direction, filter: $filter) {
            edges { cursor node { ...SpexareSummary } }
            pageInfo { hasNextPage hasPreviousPage startCursor endCursor }
            totalCount
        }
    }
`);

const SpexarePagedFull = graphql(`
    query SpexarePagedFull($first: Int, $last: Int, $after: String, $before: String, $sort: [String], $direction: SortDirection, $filter: String) {
        spexarePaged(first: $first, last: $last, after: $after, before: $before, sort: $sort, direction: $direction, filter: $filter) {
            edges { cursor node { ...SpexareFull } }
            pageInfo { hasNextPage hasPreviousPage startCursor endCursor }
            totalCount
        }
    }
`);

const SpexareCreateMutation = graphql(`
    mutation SpexareCreate($input: SpexareCreate!) {
        spexareCreate(input: $input) { ...SpexareFull }
    }
`);

const SpexareUpdateMutation = graphql(`
    mutation SpexareUpdate($input: SpexareUpdate!) {
        spexareUpdate(input: $input) { ...SpexareFull }
    }
`);

const SpexareDeleteMutation = graphql(`
    mutation SpexareDelete($id: ID!) {
        spexareDelete(id: $id)
    }
`);

const DeleteAndPurgeMutation = graphql(`
    mutation SpexareDeleteAndPurge($id: ID!) {
        spexareDelete(id: $id, purge: true)
    }
`);

const client = createResourceClient<Spexare, SpexareEdge, SpexareCreate, SpexareUpdate>({
  singular: "spexare",
  pagedSummaryQuery: SpexarePagedSummary,
  pagedFullQuery: SpexarePagedFull,
  createMutation: SpexareCreateMutation,
  updateMutation: SpexareUpdateMutation,
  deleteMutation: SpexareDeleteMutation,
  auditedType: AuditedType.Spexare,
  cacheTag: "spexare",
  restPath: "spexare",
  defaultSort: ["firstName"],
  defaultDirection: SortDirection.Asc,
  defaultFilter: "published:TRUE",
});

export const { getPaged, create, update, del, imp, revisions } = client;

const GetQuery = graphql(`
    query SpexareGet($id: ID!) {
        spexare(id: $id) { ...SpexareFull }
    }
`);

const MineSummaryQuery = graphql(`
    query SpexareMeSummary {
        spexareMe { ...SpexareSummary }
    }
`);

const MineFullQuery = graphql(`
    query SpexareMeFull {
        spexareMe { ...SpexareFull }
    }
`);

const AddPartnerMutation = graphql(`
    mutation SpexarePartnerAdd($spexareId: ID!, $id: ID!) {
        spexarePartnerAdd(spexareId: $spexareId, id: $id)
    }
`);

const RemovePartnerMutation = graphql(`
    mutation SpexarePartnerRemove($spexareId: ID!) {
        spexarePartnerRemove(spexareId: $spexareId)
    }
`);

const ExportQuery = graphql(`
    query SpexareExport($ids: [ID], $filter: String, $type: ImpexType!, $reportType: ReportType) {
        spexareExport(ids: $ids, filter: $filter, type: $type, reportType: $reportType) { id }
    }
`);

const ExportMineQuery = graphql(`
    query SpexareMeExport($type: ImpexType!) {
        spexareMeExport(type: $type) { id }
    }
`);

const RemovalRequestMutation = graphql(`
    mutation SpexareMeRemovalRequest($reason: String) {
        spexareMeRemovalRequest(reason: $reason)
    }
`);

const SearchQuery = graphql(`
    query SpexareSearch($q: String!, $aggregationFilters: [AggregationFilterInput], $first: Int, $last: Int, $after: String, $before: String, $sort: [String], $direction: SortDirection) {
        spexareSearchPaged(q: $q, aggregationFilters: $aggregationFilters, first: $first, last: $last, after: $after, before: $before, sort: $sort, direction: $direction) {
            edges { cursor node { ...SpexareSummary } }
            facets {
                id
                label
                groups {
                    id
                    label
                    values {
                        id
                        label
                        count
                    }
                }
            }
            pageInfo { hasNextPage hasPreviousPage startCursor endCursor }
            totalCount
        }
    }
`);

/**
 * A page of the free-text spexare search with the facets of all hits, by relevance unless sorted.
 */
export async function search(args: {
  q: string;
  aggregationFilters?: AggregationFilterInput[];
  first?: number;
  last?: number;
  after?: string | null;
  before?: string | null;
  sort?: string[];
  direction?: SortDirection;
}): Promise<SpexareWithFacetsPage> {
  const data = await runQuery(
    SearchQuery,
    {
      q: args.q,
      aggregationFilters: args.aggregationFilters ?? [],
      first: args.first ?? null,
      last: args.last ?? null,
      after: args.after ?? null,
      before: args.before ?? null,
      sort: args.sort ?? ["score"],
      direction: args.direction ?? SortDirection.Desc,
    },
    {
      fetchOptions: {
        next: { tags: ["spexare"] },
      },
    }
  );

  const connection = data?.spexareSearchPaged;
  const safeConnection = connection
    ? {
        edges: connection.edges ?? [],
        pageInfo: connection.pageInfo ?? {
          hasNextPage: false,
          hasPreviousPage: false,
          startCursor: null,
          endCursor: null,
        },
        totalCount: connection.totalCount ?? 0,
      }
    : undefined;
  const page = mapConnection<Spexare, SpexareEdge>(
    safeConnection as Parameters<typeof mapConnection<Spexare, SpexareEdge>>[0]
  );

  return {
    ...page,
    facets: (connection?.facets ?? []).filter(Boolean) as Facet[],
  };
}

/**
 * A spexare with everything that belongs to it.
 */
export async function get(id: string) {
  const data = await runQuery(GetQuery, { id });
  return data?.spexare as Spexare | undefined;
}

/**
 * The user's own spexare, or null when their user has none.
 */
export async function getMine(args?: { full?: boolean }): Promise<Spexare | null> {
  const context = {
    fetchOptions: {
      next: { tags: ["spexare", "me"] },
    },
  };

  if (args?.full) {
    const data = await runQuery(MineFullQuery, {}, context);
    return (data?.spexareMe as Spexare | undefined) ?? null;
  }

  const data = await runQuery(MineSummaryQuery, {}, context);
  return (data?.spexareMe as Spexare | undefined) ?? null;
}

/**
 * Starts an export of the given spexare, or of those matching the filter, as a spreadsheet or the PDF report.
 */
export async function exp(
  ids: string[] | null,
  filter: string | null,
  type: ImpexType,
  reportType: ReportType
): Promise<JobReference> {
  const data = await runQuery(ExportQuery, { ids, filter, type, reportType });
  return data!.spexareExport as JobReference;
}

/**
 * Removes a spexare and its audit history, which only administrators may purge.
 */
export async function delAndPurge(id: string) {
  return runMutationField(DeleteAndPurgeMutation, { id }, "spexareDelete");
}

/**
 * Starts an export of the user's own spexare.
 */
export async function expMine(type: ImpexType): Promise<JobReference> {
  const data = await runQuery(ExportMineQuery, { type });
  return data!.spexareMeExport as JobReference;
}

/**
 * Mails the administrators a request to remove the user from the register.
 */
export async function requestRemoval(reason: string | null) {
  return runMutationField(RemovalRequestMutation, { reason }, "spexareMeRemovalRequest");
}

/**
 * Makes the two spexare each other's partner, parting either from a previous one.
 */
export async function addPartner(spexareId: string, id: string) {
  return runMutationField(AddPartnerMutation, { spexareId, id }, "spexarePartnerAdd");
}

/**
 * Parts the spexare and its partner.
 */
export async function removePartner(spexareId: string) {
  return runMutationField(RemovePartnerMutation, { spexareId }, "spexarePartnerRemove");
}

/** Image types by extension, for files the browser gave no type: HEIC/HEIF above all, outside Apple's browsers. */
const IMAGE_TYPES_BY_EXTENSION: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  tif: "image/tiff",
  tiff: "image/tiff",
  heic: "image/heic",
  heif: "image/heif",
  svg: "image/svg+xml",
};

/**
 * Replaces the spexare's image through the REST API. The server reads the type from the content, stores TIFF as PNG
 * and HEIC/HEIF as JPEG, and refuses an SVG with script or external references.
 */
export async function uploadImage(id: string, file: File) {
  const arrayBuffer = await file.arrayBuffer();
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const response = await axios.put(`${process.env.API_REST_BASE_URL}/api/spexare/${id}/image`, arrayBuffer, {
    headers: {
      "Content-Type": file.type || IMAGE_TYPES_BY_EXTENSION[extension] || "application/octet-stream",
    },
  });
  return response.data;
}

export async function deleteImage(id: string) {
  await axios.delete(`${process.env.API_REST_BASE_URL}/api/spexare/${id}/image`);
  return { success: true };
}
