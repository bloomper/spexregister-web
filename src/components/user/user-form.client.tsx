"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { UserFormInput, UserFormOutput, userFormSchema } from "@/lib/user/schema";
import { Spexare, User } from "@/gql/schema";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  addSpexareAction,
  removeSpexareAction,
  searchSpexareAction,
  setSpexareAutoLinkAction,
} from "@/app/(app)/users/actions.server";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Switch } from "@bloomper/fgv-web-ui/ui/switch";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";
import { SheetClose, SheetFooter } from "@bloomper/fgv-web-ui/ui/sheet";
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel } from "@bloomper/fgv-web-ui/ui/field";
import { cn, translateError } from "@/utils/utils";
import { ScrollArea } from "@bloomper/fgv-web-ui/ui/scroll-area";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@bloomper/fgv-web-ui/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@bloomper/fgv-web-ui/ui/command";
import { EditFormShell } from "@/components/edit-queue/edit-form-shell.client";
import { useReportEditQueueFormState } from "@/components/edit-queue/edit-queue-form-state.client";

interface UserFormProps {
  item: User;
  onSuccess: (updated?: { id: string }) => void;
  onError?: () => void;
  embedded?: boolean;
  formId?: string;
}

/**
 * Links a user to their spexare. The account itself, its roles and state are managed in Medlemskap, so they are only
 * shown here.
 */
export function UserForm({ item, onSuccess, onError, embedded, formId }: UserFormProps) {
  const t = useTranslations();
  const [isPending, startTransition] = useTransition();
  const [spexareResults, setSpexareResults] = useState<Spexare[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [spexareSearchOpen, setSpexareSearchOpen] = useState(false);

  const {
    handleSubmit,
    control,
    setValue,
    formState: { errors, isDirty },
  } = useForm<UserFormInput, unknown, UserFormOutput>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      spexareId: item.spexare?.id ?? null,
      spexareAutoLink: item.spexareAutoLink ?? true,
    },
  });

  const selectedSpexareId = useWatch({ control, name: "spexareId" });
  const spexareAutoLink = useWatch({ control, name: "spexareAutoLink" });

  const handleSpexareSearch = async (query: string) => {
    if (query.length < 2) {
      return;
    }
    setIsSearching(true);
    try {
      const results = await searchSpexareAction(query);
      setSpexareResults(results);
    } finally {
      setIsSearching(false);
    }
  };

  useReportEditQueueFormState({ isDirty });

  const onSubmit = handleSubmit((data) => {
    startTransition(async () => {
      try {
        if (data.spexareId !== (item.spexare?.id ?? null)) {
          if (data.spexareId) {
            await addSpexareAction(item.id, data.spexareId);
          } else {
            await removeSpexareAction(item.id);
          }
        }

        // After the link, as removing a link by hand turns the automatic link off
        if (data.spexareAutoLink !== undefined && data.spexareAutoLink !== (item.spexareAutoLink ?? true)) {
          await setSpexareAutoLinkAction(item.id, data.spexareAutoLink);
        }

        toast.success(t("Common.updateSuccess"));
        onSuccess({ ...item, ...data });
      } catch (error) {
        void error;
        toast.error(t("Common.errorOccurred"));
        onError?.();
      }
    });
  });

  return (
    <EditFormShell
      embedded={embedded}
      title={t("User.editHeading")}
    >
      <form
        id={formId}
        onSubmit={onSubmit}
        className="flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        <ScrollArea className="min-h-0 flex-1 border-t">
          <div className="space-y-6 px-6 py-6 pb-12">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <dt className="text-sm font-medium">{t("User.email")}</dt>
                <dd className="text-muted-foreground text-sm break-all">{item.email}</dd>
              </div>
              <div className="space-y-1">
                <dt className="text-sm font-medium">{t("User.externalId")}</dt>
                <dd className="text-muted-foreground font-mono text-sm break-all">{item.externalId}</dd>
              </div>
              <div className="space-y-1">
                <dt className="text-sm font-medium">{t("User.authorities")}</dt>
                <dd className="flex flex-wrap gap-1">
                  {item.authorities?.length
                    ? item.authorities.map((auth) => (
                        <Badge
                          key={auth?.id}
                          variant="secondary"
                        >
                          {auth?.label}
                        </Badge>
                      ))
                    : "-"}
                </dd>
              </div>
            </dl>
            <p className="text-muted-foreground text-sm">{t("User.managedInMedlemskap")}</p>

            <Field data-invalid={!!errors.spexareId}>
              <FieldLabel>{t("User.spexareHeading")}</FieldLabel>
              <FieldContent>
                <div className="flex items-center gap-2">
                  <Popover
                    open={spexareSearchOpen}
                    onOpenChange={setSpexareSearchOpen}
                  >
                    <PopoverTrigger
                      render={
                        <Button
                          variant="outline"
                          role="combobox"
                          className="h-auto min-h-10 flex-1 justify-between py-2 text-left font-normal"
                          disabled={isPending}
                        />
                      }
                    >
                      <div className="truncate">
                        {selectedSpexareId
                          ? (spexareResults.find((s) => s.id === selectedSpexareId) ?? item.spexare)?.firstName +
                            " " +
                            (spexareResults.find((s) => s.id === selectedSpexareId) ?? item.spexare)?.lastName
                          : t("Common.select")}
                      </div>
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-(--anchor-width) p-0"
                      align="start"
                    >
                      <Command shouldFilter={false}>
                        <CommandInput
                          placeholder={t("User.spexareSearchPlaceholder")}
                          onValueChange={handleSpexareSearch}
                        />
                        <CommandList>
                          {isSearching && (
                            <div className="text-muted-foreground p-4 text-center text-sm">{t("Common.loading")}</div>
                          )}
                          <CommandEmpty>{t("Common.noDataFound")}</CommandEmpty>
                          <CommandGroup>
                            {spexareResults.map((s) => (
                              <CommandItem
                                key={s.id}
                                value={s.id}
                                onSelect={() => {
                                  setValue("spexareId", s.id);
                                  setSpexareSearchOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    selectedSpexareId === s.id ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                <div className="flex flex-col">
                                  <span>
                                    {s.firstName} {s.lastName}
                                  </span>
                                  {s.nickName && (
                                    <span className="text-muted-foreground text-xs italic">{s.nickName}</span>
                                  )}
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  {selectedSpexareId && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setValue("spexareId", null)}
                      disabled={isPending}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                <FieldError errors={[translateError(t, errors.spexareId)]} />
              </FieldContent>
            </Field>

            <Field orientation="horizontal">
              <Switch
                id="spexareAutoLink"
                checked={spexareAutoLink ?? true}
                onCheckedChange={(checked) => setValue("spexareAutoLink", checked, { shouldDirty: true })}
                disabled={isPending}
              />
              <FieldContent>
                <FieldLabel htmlFor="spexareAutoLink">{t("User.spexareAutoLink")}</FieldLabel>
                <FieldDescription>{t("User.spexareAutoLinkDescription")}</FieldDescription>
              </FieldContent>
            </Field>
          </div>
        </ScrollArea>

        {!embedded && (
          <SheetFooter className="bg-muted/30 mt-auto shrink-0 border-t p-6 pt-4">
            <SheetClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  disabled={isPending}
                />
              }
            >
              {t("Common.close")}
            </SheetClose>
            <Button
              type="submit"
              disabled={isPending}
            >
              {isPending ? t("Common.saving") : t("Common.save")}
            </Button>
          </SheetFooter>
        )}
      </form>
    </EditFormShell>
  );
}
