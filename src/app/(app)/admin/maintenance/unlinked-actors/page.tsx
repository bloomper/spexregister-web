import { getTranslations } from "next-intl/server";
import { UnlinkedActors } from "@/components/admin";
import { getUnlinkedPage, UNLINKED_PAGE_SIZE } from "@/lib/spexare/activity/task-activity/actor";
import { Policies } from "@/utils/policy.server";
import { withPolicyPage } from "@/utils/route.server";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";

/**
 * For editors and administrators: the actors whose role could not be matched to a character in Spexipedia, to pick the
 * character of or leave as free text.
 */
export default async function UnlinkedActorsPage() {
  return withPolicyPage(Policies.unlinkedActor.requireRead, async () => {
    const [t, initialData] = await Promise.all([getTranslations(), getUnlinkedPage({ first: UNLINKED_PAGE_SIZE })]);

    return (
      <Page>
        <PageHeader title={t("Admin.unlinkedActors.heading")} />
        <p className="text-muted-foreground text-sm">{t("Admin.unlinkedActors.description")}</p>
        <UnlinkedActors initialData={initialData} />
      </Page>
    );
  });
}
