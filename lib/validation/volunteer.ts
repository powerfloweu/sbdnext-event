import { z } from "zod";
import { EVENT } from "@/config/event";

export const VOLUNTEER_POSITIONS = ["higiéniai felelős", "terelő", "karszalag felelős", "admin", "biztonsági"] as const;

export const volunteerSchema = z.object({
  name: z.string().trim().min(1, "Add meg a neved.").max(200, "A név túl hosszú."),
  email: z.string().trim().min(1, "Add meg az e-mail címed.").max(254).email("Érvénytelen e-mail cím."),
  // Legacy field name retained for already-open forms; confirms Feb 13 full-day availability.
  day14: z.literal(true, { message: "Erősítsd meg, hogy a teljes napra tudsz jönni." }),
  position: z.enum(VOLUNTEER_POSITIONS, { message: "Válaszd ki a preferált pozíciót." }),
  shirtCut: z.enum(EVENT.shirt.cuts as unknown as [string, ...string[]], {
    message: "Válaszd ki a póló fazonját.",
  }),
  shirtSize: z.enum(EVENT.shirt.sizes as unknown as [string, ...string[]], {
    message: "Válaszd ki a pólóméretet.",
  }),
  honeypot: z.string().max(0).optional(),
});

export type VolunteerInput = z.infer<typeof volunteerSchema>;
