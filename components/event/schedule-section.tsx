import { CalendarDays } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Section } from "@/components/site/section";
import type { ScheduleRow } from "@/lib/sheets";

const STRINGS = {
  hu: {
    eyebrow: "Időrend",
    title: "Csoportbeosztás",
    description: "A beosztás a nevezések alapján készül. A szervezők fenntartják a jogot kisebb időbeli módosításokra.",
    empty: "A pontos flight- és platformbeosztást a nevezés lezárása után tesszük közzé.",
    platform: "platform",
    weighIn: "Mérlegelés:",
    competition: "Verseny:",
  },
  en: {
    eyebrow: "Schedule",
    title: "Flight assignment",
    description: "The schedule is built from registrations. The organisers reserve the right to make minor time changes.",
    empty: "The exact flight and platform assignment will be published once registration closes.",
    platform: "platform",
    weighIn: "Weigh-in:",
    competition: "Competition:",
  },
} as const;

export function ScheduleSection({ rows, locale = "hu" }: { rows: ScheduleRow[]; locale?: "hu" | "en" }) {
  const t = STRINGS[locale];
  return (
    <Section id="schedule" icon={CalendarDays} eyebrow={t.eyebrow} title={t.title} description={t.description}>
      {rows.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">{t.empty}</CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {rows.map((r, idx) => (
            <Card key={idx}>
              <CardContent className="grid gap-4 p-5 sm:grid-cols-[auto_1fr_1fr] sm:items-center">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-primary">{r.day}</span>
                  <Badge variant={r.platform.toUpperCase().startsWith("A") ? "primary" : "neutral"}>
                    {r.platform.toUpperCase().startsWith("A") ? `A ${t.platform}` : `${r.platform} ${t.platform}`}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{r.gender}</span>
                </div>
                <div className="flex flex-col text-sm text-foreground">
                  <span>
                    <span className="text-muted-foreground">{t.weighIn} </span>
                    <span className="font-semibold">{r.weighIn}</span>
                  </span>
                  <span>
                    <span className="text-muted-foreground">{t.competition} </span>
                    <span className="font-semibold">
                      {r.start} – {r.end}
                    </span>
                  </span>
                </div>
                <div className="text-sm text-foreground">{r.groups || "—"}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </Section>
  );
}
