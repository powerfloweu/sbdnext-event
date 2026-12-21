import { Info } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { Section } from "@/components/site/section";
import { EVENT } from "@/config/event";

const FAQ = {
  hu: [
    {
      q: "Kell sportorvosi vagy szövetségi engedély?",
      a: "Nem. Nem kell klubtagság és sportorvosi engedély sem, a verseny szabadidős esemény.",
    },
    {
      q: "Tehetségkutató vagy Versenyzői vagyok?",
      a: "Tehetségkutató: 2025-ben és/vagy 2026-ban nem indultál a MERSZ I. osztályú magyar bajnokságon, illetve külföldi (pl. Románia, Szlovákia) országos bajnokságon — II. osztályú vagy kisebb versenyen való részvétel nem zár ki. Versenyzői: indultál a MERSZ 2025-ös vagy 2026-os Felnőtt Magyar Bajnokságán, vagy elérted az Open I. osztályú szintet (ill. ennek nemzetközi megfelelőjét).",
    },
    {
      q: "Mi van, ha betelik a létszám?",
      a: "A jelentkezésed várólistára kerül. Ha felszabadul hely, e-mailben keresünk, fizetni csak akkor kell, ha visszaigazoljuk.",
    },
    {
      q: "Milyen felszerelés kötelező?",
      a: "A versenyzői kategóriában kantáros erőemelő mez, hosszú zokni, cipő és póló szükséges. A tehetségkutató kategóriában elegendő a testhez simuló ruházat. Részletek a Szabályok szekcióban.",
    },
    {
      q: "Hogyan fizethetek?",
      a: "Online, Stripe-on keresztül — a nevezés végén átirányítunk a fizetési oldalra.",
    },
    {
      q: "Mi van a nevezési díjban?",
      a: "Media csomag (profi fotók rólad). A póló csak a Nevezés + póló csomagban jár, külön felár ellenében. A póló egyedi, névre szóló. Prémium média csomag is külön vásárolható.",
    },
    {
      q: "Visszatérítést kérhetek, ha mégsem tudok elindulni?",
      a: "Nevezés kifizetése után a verseny színvonalának fenntartása érdekében visszatérítésre nincs lehetőségünk. Amennyiben névre szóló pólót is rendeltél, azt meg fogod kapni.",
    },
    {
      q: "Lesz élő közvetítés?",
      a: "Igen, a stream linkek a verseny napján lesznek élesben elérhetők ezen az oldalon.",
    },
  ],
  en: [
    {
      q: "Do I need a sports-medical or federation licence?",
      a: "No. No club membership or sports-medical clearance is needed either — this is a recreational event.",
    },
    {
      q: "Am I a Rookie or a Lifter?",
      a: "Rookie: you didn't compete at the MERSZ first-division Hungarian National Championship, or a foreign (e.g. Romania, Slovakia) national championship, in 2025 and/or 2026 — competing at a second-division or smaller meet doesn't disqualify you. Lifter: you competed at the MERSZ 2025 or 2026 Adult National Championship, or reached the Open first-division level (or its international equivalent).",
    },
    {
      q: "What happens if entries fill up?",
      a: "Your entry goes on the waitlist. If a spot opens up, we'll reach out by e-mail — you only need to pay once we confirm.",
    },
    {
      q: "What gear is mandatory?",
      a: "In the Lifter category you need a strapped powerlifting singlet, knee-high socks, shoes and a shirt. In the Rookie category, fitted clothing is enough. Details in the Rules section.",
    },
    {
      q: "How can I pay?",
      a: "Online, via Stripe — we redirect you to the payment page at the end of registration.",
    },
    {
      q: "What's included in the entry fee?",
      a: "A media package (professional photos of you). The shirt is only included in the Entry + shirt package, for an extra fee. The shirt is unique and name-printed. A premium media package can also be purchased separately.",
    },
    {
      q: "Can I get a refund if I end up not being able to compete?",
      a: "Once your entry fee is paid, we're unable to offer a refund, in order to maintain the standard of the competition. If you ordered a name-printed shirt, you'll still receive it.",
    },
    {
      q: "Will there be a livestream?",
      a: "Yes, the stream links will go live on this page on competition day.",
    },
  ],
} as const;

const STRINGS = {
  hu: { eyebrow: "GYIK", title: "Gyakori kérdések", more: "További kérdés esetén írj nekünk:" },
  en: { eyebrow: "FAQ", title: "Frequently asked questions", more: "For any other question, write to us:" },
} as const;

export function FaqSection({ locale = "hu" }: { locale?: "hu" | "en" }) {
  const t = STRINGS[locale];
  const faq = FAQ[locale];
  return (
    <Section id="faq" icon={Info} eyebrow={t.eyebrow} title={t.title}>
      <Card className="px-2 sm:px-4">
        <Accordion defaultValue="q-0">
          {faq.map((item, idx) => (
            <AccordionItem key={item.q} value={`q-${idx}`}>
              <AccordionTrigger value={`q-${idx}`} className="px-2 sm:px-2">
                {item.q}
              </AccordionTrigger>
              <AccordionContent value={`q-${idx}`} className="px-2 sm:px-2">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Card>
      <p className="mt-4 text-xs text-muted-foreground">
        {t.more}{" "}
        <a href={`mailto:${EVENT.contact.email}`} className="text-primary underline underline-offset-4">
          {EVENT.contact.email}
        </a>
      </p>
    </Section>
  );
}
