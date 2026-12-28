"use client";

import type * as React from "react";
import type { AbstractIntlMessages } from "use-intl/core";
import { AppProvider } from "@bloomper/fgv-web-ui/shell/app-provider";
import { EditQueueDrawer, EditQueueProvider } from "@/components/edit-queue";
import { signOut } from "@/lib/auth-client";

const loadMessages = async (locale: string): Promise<AbstractIntlMessages> =>
  (await import(`../../messages/${locale}.json`)).default;

export default function Provider({
  children,
  locale,
  messages,
}: Readonly<{
  children: React.ReactNode;
  locale: string;
  messages: AbstractIntlMessages;
}>) {
  return (
    <AppProvider
      locale={locale}
      messages={messages}
      loadMessages={loadMessages}
      signOut={signOut}
    >
      <EditQueueProvider>
        {children}
        <EditQueueDrawer />
      </EditQueueProvider>
    </AppProvider>
  );
}
