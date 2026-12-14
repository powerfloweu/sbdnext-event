import { ShieldCheck, ExternalLink } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Section } from "@/components/site/section";
import { EVENT } from "@/config/event";

const STRINGS = {
  hu: {
    eyebrow: "Szabályok",
    title: "Szabályok és felszerelés",
    lifterTitle: "Versenyzői kategória",
    lifterText:
      "A MERSZ szabályai szerint kell versenyezni: kantáros erőemelő mez, hosszú zokni, cipő és póló kötelező. Ezen felül minden használható, ami az IPF RAW szabályain belül megengedett.",
    rookieTitle: "Tehetségkutató kategória",
    rookieText1:
      "Nem kötelező a kantáros erőemelő mez, elegendő a testhez simuló rövid- vagy hosszúnadrág és felső. Rövid nadrág esetén a felhúzáshoz hosszú szárú zokni szükséges.",
    rookieText2:
      "Nem kell klubtagság és sportorvosi engedély. Felszerelés bemutatása nem kötelező, de a szabályzatban nem engedélyezett felszerelés előbb figyelmeztetéssel, később kizárással szankcionálható.",
    docs: [
      { href: EVENT.docs.rules, title: "IPF/MERSZ szabályzat (PDF)", subtitle: "Hivatalos szabálykönyv" },
      { href: EVENT.docs.invitation, title: "SBD Next versenykiírás (PDF)", subtitle: "Hivatalos kiírás, részletes infók" },
      { href: EVENT.docs.qualification, title: "MERSZ minősítési szintek", subtitle: "Férfi és női open szintek" },
    ],
  },
  en: {
    eyebrow: "Rules",
    title: "Rules and gear",
    lifterTitle: "Lifter category",
    lifterText:
      "Competed per MERSZ rules: a strapped powerlifting singlet, knee-high socks, shoes and a shirt are mandatory. Beyond that, anything allowed under IPF RAW rules may be used.",
    rookieTitle: "Rookie category",
    rookieText1:
      "A strapped singlet isn't required — fitted shorts or leggings and a top are enough. With shorts, knee-high socks are needed for the deadlift.",
    rookieText2:
      "No club membership or sports-medical clearance is required. Showing your gear isn't mandatory, but gear not allowed by the rulebook can be sanctioned, first with a warning and later with disqualification.",
    docs: [
      { href: EVENT.docs.rules, title: "IPF/MERSZ rulebook (PDF)", subtitle: "Official rulebook" },
      { href: EVENT.docs.invitation, title: "SBD Next competition invitation (PDF)", subtitle: "Official invitation, full details" },
      { href: EVENT.docs.qualification, title: "MERSZ qualification levels", subtitle: "Men's and women's open levels" },
    ],
  },
} as const;

export function RulesSection({ locale = "hu" }: { locale?: "hu" | "en" }) {
  const t = STRINGS[locale];
  return (
    <Section id="rules" icon={ShieldCheck} eyebrow={t.eyebrow} title={t.title}>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="flex flex-col gap-3 p-6 text-sm text-foreground">
            <div className="font-semibold text-foreground">{t.lifterTitle}</div>
            <p className="text-muted-foreground">{t.lifterText}</p>
            <div className="font-semibold text-foreground">{t.rookieTitle}</div>
            <p className="text-muted-foreground">{t.rookieText1}</p>
            <p className="text-muted-foreground">{t.rookieText2}</p>
          </CardContent>
        </Card>
        <div className="grid gap-3">
          {t.docs.map((doc) => (
            <a
              key={doc.href}
              href={doc.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3.5 text-sm transition-colors hover:border-primary/50"
            >
              <span className="flex flex-col">
                <span className="font-medium text-foreground">{doc.title}</span>
                <span className="text-xs text-muted-foreground">{doc.subtitle}</span>
              </span>
              <ExternalLink className="size-4 shrink-0 text-primary" aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>
    </Section>
  );
}
