import { z } from "zod";

/** Only the spexare link is edited here; the account, its roles and state are managed in Medlemskap. */
export const userFormSchema = z.object({
  spexareId: z.string().optional().nullable(),
  spexareAutoLink: z.boolean().optional(),
});

export type UserFormInput = z.input<typeof userFormSchema>;
export type UserFormOutput = z.output<typeof userFormSchema>;
