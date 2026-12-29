"use client";

import { createContext, ReactNode, useContext } from "react";
import { useRoles } from "@/components/roles-provider.client";
import { isAdminOrEditor } from "@/utils/auth";

const OwnRecordContext = createContext(false);

/**
 * Tells the history shown inside whether the spexare is the user's own.
 */
export function OwnRecordProvider({ isMe, children }: { isMe: boolean; children: ReactNode }) {
  return <OwnRecordContext.Provider value={isMe}>{children}</OwnRecordContext.Provider>;
}

/**
 * Whether the user may look back: editors and administrators in every record, others only in their own spexare, not in
 * their partner's. The server decides; this only keeps from asking for what it refuses.
 */
export function useMayReadHistory(): boolean {
  const isMe = useContext(OwnRecordContext);

  return isAdminOrEditor(useRoles()) || isMe;
}
