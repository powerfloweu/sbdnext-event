import { FactCard } from "@/components/site/stat";

const STRINGS = {
  hu: {
    format: { eyebrow: "Formátum", line1: "SBD full power,", line2: "IPF szabályok" },
    categories: { eyebrow: "Kategóriák", line1: "Tehetségkutató · Versenyzői", line2: "Női · Férfi" },
    scoring: { eyebrow: "Pontozás", line1: "IPF GL pont,", line2: "nincs súlycsoport" },
    included: { eyebrow: "A díj tartalmazza", line1: "Média csomag,", line2: "profi fotók mindenkinek" },
  },
  en: {
    format: { eyebrow: "Format", line1: "SBD full power,", line2: "IPF rules" },
    categories: { eyebrow: "Categories", line1: "Rookie · Lifter", line2: "Women · Men" },
    scoring: { eyebrow: "Scoring", line1: "IPF GL points,", line2: "no weight classes" },
    included: { eyebrow: "The fee includes", line1: "Media package,", line2: "pro photos for everyone" },
  },
} as const;

export function KeyFacts({ locale = "hu" }: { locale?: "hu" | "en" }) {
  const t = STRINGS[locale];
  return (
    <div className="mx-auto -mt-2 grid max-w-6xl grid-cols-2 gap-3 px-4 pb-4 sm:px-8 lg:grid-cols-4">
      <FactCard
        eyebrow={t.format.eyebrow}
        value={
          <>
            {t.format.line1}
            <br />
            {t.format.line2}
          </>
        }
      />
      <FactCard
        eyebrow={t.categories.eyebrow}
        value={
          <>
            {t.categories.line1}
            <br />
            {t.categories.line2}
          </>
        }
      />
      <FactCard
        eyebrow={t.scoring.eyebrow}
        value={
          <>
            {t.scoring.line1}
            <br />
            {t.scoring.line2}
          </>
        }
      />
      <FactCard
        eyebrow={t.included.eyebrow}
        value={
          <>
            {t.included.line1}
            <br />
            {t.included.line2}
          </>
        }
      />
    </div>
  );
}
