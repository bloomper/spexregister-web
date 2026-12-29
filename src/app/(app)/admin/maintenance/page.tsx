import { Policies } from "@/utils/policy.server";
import { withPolicyPage } from "@/utils/route.server";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { AdminTasks, SyncSources } from "@/components/admin";
import { getMaintenanceJobs, getSyncSources } from "@/lib/admin";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";

/**
 * For administrators: the scheduled maintenance jobs, which can also be run by hand, the copies of
 * other applications' data, and the way to the actors that could not be linked to a character.
 */
export default async function MaintenancePage() {
  return withPolicyPage(Policies.admin.requireAdmin, async () => {
    const [t, jobs, sources] = await Promise.all([getTranslations(), getMaintenanceJobs(), getSyncSources()]);

    return (
      <Page>
        <PageHeader title={t("Admin.maintenance")} />
        <p className="text-muted-foreground text-sm">{t("Admin.description")}</p>
        <AdminTasks jobs={jobs} />
        <h2 className="mt-4 text-xl font-semibold tracking-tight">{t("Admin.sync.heading")}</h2>
        <SyncSources sources={sources} />
        <h2 className="mt-4 text-xl font-semibold tracking-tight">{t("Admin.unlinkedActors.heading")}</h2>
        <p className="text-muted-foreground text-sm">{t("Admin.unlinkedActors.description")}</p>
        <Button
          variant="outline"
          className="w-fit"
          nativeButton={false}
          render={<Link href="/admin/maintenance/unlinked-actors" />}
        >
          {t("Admin.unlinkedActors.show")}
        </Button>
      </Page>
    );
  });
}
