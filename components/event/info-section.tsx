import { Info } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Section } from "@/components/site/section";
import { EVENT } from "@/config/event";

const STRINGS = {
  hu: {
    eyebrow: "Versenyinformációk",
    title: "Amit érdemes tudni",
    capacityLabel: "Nevezői limit:",
    capacitySuffix: (n: number) => `${n} fő. A helyek a sikeres `,
    capacityBold: "fizetés",
    capacitySuffix2: " sorrendjében telnek be.",
    gearLabel: "Felszerelés:",
    gearText:
      "Versenyzői kategóriában a MERSZ szabályai szerint, Tehetségkutató kategóriában elegendő a testhez simuló ruházat.",
  },
  en: {
    eyebrow: "Competition information",
    title: "Good to know",
    capacityLabel: "Entry capacity:",
    capacitySuffix: (n: number) => `${n} athletes. Spots fill up in the order of successful `,
    capacityBold: "payment",
    capacitySuffix2: ".",
    gearLabel: "Gear:",
    gearText:
      "In the Lifter category, per MERSZ rules. In the Rookie category, fitted clothing is enough.",
  },
} as const;

export function InfoSection({ locale = "hu" }: { locale?: "hu" | "en" }) {
  const t = STRINGS[locale];
  return (
    <Section id="info" icon={Info} eyebrow={t.eyebrow} title={t.title}>
      <Card>
        <CardContent className="grid gap-4 p-6 text-sm text-foreground sm:grid-cols-2">
          <div>
            <span className="font-medium">{t.capacityLabel}</span> {t.capacitySuffix(EVENT.registration.capacity)}
            <b>{t.capacityBold}</b>
            {t.capacitySuffix2}
          </div>
          <div>
            <span className="font-medium">{t.gearLabel}</span> {t.gearText}
          </div>
        </CardContent>
      </Card>
    </Section>
  );
}
