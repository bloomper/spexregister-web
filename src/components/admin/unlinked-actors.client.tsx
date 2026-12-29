"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ChevronsUpDown } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@bloomper/fgv-web-ui/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@bloomper/fgv-web-ui/ui/popover";
import { useIsClient } from "@bloomper/fgv-web-ui/hooks/use-is-client";
import { getUnlinkedActorsPageAction } from "@/app/(app)/admin/maintenance/unlinked-actors/actions.server";
import { getSpexCharactersAction, updateActorAction } from "@/app/(app)/spexare/actions.server";
import { DataTable } from "@/components/data-table.client";
import { columnHelper } from "@/components/data-table-columns.client";
import type { DataTableColumnDef } from "@/components/data-table-features";
import { DataTableSkeleton } from "@/components/data-table-skeleton";
import { AuditedType, SpexCharacter } from "@/gql/schema";
import { useRefresh } from "@/hooks/use-refresh.client";
import type { UnlinkedActor } from "@/lib/spexare/activity/task-activity/actor/actor.server";
import type { CursorPage } from "@/types/pagination";
import { auditEntityHref } from "@/utils/audit";

/**
 * The actors without a character as a table, each opening the spexare's activities, with the spex's characters to pick
 * from. An actor whose character is picked leaves the list.
 */
export function UnlinkedActors({ initialData }: { initialData: CursorPage<UnlinkedActor> }) {
  const t = useTranslations("Admin.unlinkedActors");
  const isClient = useIsClient();
  const refresh = useRefresh();
  const refreshTableRef = useRef<(() => void) | null>(null);
  const rowsOnPageRef = useRef(initialData.items.length);

  useEffect(() => {
    rowsOnPageRef.current = initialData.items.length;
  }, [initialData]);

  const columns = useMemo<DataTableColumnDef<UnlinkedActor>[]>(
    () => [
      columnHelper.text("role", "Admin.unlinkedActors.role"),
      {
        ...columnHelper.text<UnlinkedActor>("spexare", "Admin.unlinkedActors.spexare"),
        cell: ({ row }) => (
          <Link
            href={auditEntityHref({ type: AuditedType.Spexare, id: row.original.spexare.id }, AuditedType.Actor) ?? "/"}
            className="row-link hover:text-link font-medium"
          >
            {`${row.original.spexare.firstName} ${row.original.spexare.lastName}`}
          </Link>
        ),
        meta: { sortKey: "taskActivity.activity.spexare.lastName" },
      },
      {
        ...columnHelper.text<UnlinkedActor>("spex", "Admin.unlinkedActors.spex"),
        cell: ({ row }) => `${row.original.spex.title} (${row.original.spex.year})`,
        meta: { sortKey: "taskActivity.activity.spexActivity.spex.year", className: "hidden sm:table-cell" },
      },
      {
        ...columnHelper.text<UnlinkedActor>("task", "Admin.unlinkedActors.task"),
        cell: ({ row }) => row.original.task.name,
        meta: { sortKey: "taskActivity.task.name", className: "hidden md:table-cell" },
      },
      {
        id: "character",
        header: () => t("character"),
        cell: ({ row }) => (
          <CharacterPicker
            actor={row.original}
            onPicked={() => {
              // The last row of a page takes the page with it, so start over; otherwise stay where the editor is
              if (rowsOnPageRef.current > 1 && refreshTableRef.current) {
                refreshTableRef.current();
              } else {
                refresh();
              }
            }}
          />
        ),
        enableSorting: false,
      },
    ],
    [refresh, t]
  );

  if (!isClient) {
    return (
      <DataTableSkeleton
        columnCount={5}
        rowCount={15}
      />
    );
  }

  return (
    <DataTable
      columns={columns}
      initialData={initialData}
      initialSorting={[{ id: "spex", desc: false }]}
      rowClassName={() => "link-row"}
      onFetch={async (args) => {
        const page = await getUnlinkedActorsPageAction(args);

        rowsOnPageRef.current = page.items.length;
        return page;
      }}
      meta={{
        setRefresh: (handler) => {
          refreshTableRef.current = handler;
        },
      }}
    />
  );
}

/**
 * Picks the actor's character among those of the spex, loaded when opened.
 */
function CharacterPicker({ actor, onPicked }: { actor: UnlinkedActor; onPicked: () => void }) {
  const t = useTranslations("Admin.unlinkedActors");
  const common = useTranslations("Common");
  const [open, setOpen] = useState(false);
  const [characters, setCharacters] = useState<SpexCharacter[] | null>(null);
  const [isPending, startTransition] = useTransition();

  const load = () => {
    getSpexCharactersAction(actor.spex.id)
      .then((all) => setCharacters(all.filter((character) => !character.retired)))
      .catch(() => {
        setOpen(false);
        toast.error(common("couldNotLoadData"));
      });
  };

  const pick = (character: SpexCharacter) => {
    setOpen(false);
    startTransition(async () => {
      try {
        await updateActorAction(
          actor.spexare.id,
          actor.activityId,
          actor.taskActivityId,
          actor.vocal.id,
          actor.id,
          { vocalId: actor.vocal.id, role: actor.role, characterId: character.id }
        );
        toast.success(t("linked", { role: actor.role, character: character.name }));
        onPicked();
      } catch (error) {
        void error;
        toast.error(common("errorOccurred"));
      }
    });
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) {
          load();
        }
        setOpen(next);
      }}
    >
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            disabled={isPending}
            aria-label={t("pickFor", { role: actor.role })}
          />
        }
      >
        {isPending ? common("saving") : t("pick")}
        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
      </PopoverTrigger>
      <PopoverContent
        className="w-72 p-0"
        align="end"
      >
        <Command>
          <CommandInput placeholder={t("search")} />
          <CommandList>
            {characters === null ? (
              <div className="text-muted-foreground p-4 text-center text-sm">{common("loading")}</div>
            ) : (
              <CommandEmpty>{t(characters.length === 0 ? "noCharacters" : "noMatch")}</CommandEmpty>
            )}
            <CommandGroup>
              {characters?.map((character) => (
                <CommandItem
                  key={character.id}
                  value={character.id}
                  keywords={[character.name]}
                  onSelect={() => pick(character)}
                >
                  {character.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
