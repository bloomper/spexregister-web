import { DataTableSkeleton } from "@/components/data-table-skeleton";
import { Skeleton } from "@bloomper/fgv-web-ui/ui/skeleton";
import { Page } from "@bloomper/fgv-web-ui/shell/page-header";

export default function UnlinkedActorsLoading() {
  return (
    <Page>
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-8 w-37.5" />
      </div>
      <Skeleton className="h-4 w-80" />
      <DataTableSkeleton
        rowCount={15}
        columnCount={5}
      />
    </Page>
  );
}
