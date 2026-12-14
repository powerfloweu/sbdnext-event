import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/site/section";
import { NotifySignupForm } from "@/components/notify-signup-form";
import { FogCard } from "@/components/site/fog-card";
import { Testimonials } from "@/components/event/testimonials";
import { Dumbbell, Zap } from "lucide-react";

const STEPS = {
  hu: [
    {
      n: 1,
      title: "Kitöltöd az űrlapot",
      body: "Öt rövid lépés, a piszkozatot elmentjük, ha félbehagyod.",
    },
    {
      n: 2,
      title: "Fizetsz kártyával",
      body: "Biztonságos Stripe fizetés. A helyed a fizetéssel válik véglegessé.",
    },
    {
      n: 3,
      title: "Visszaigazolás e-mailben",
      body: "Azonnal megkapod a visszaigazolást és a teendőket a versenyig.",
    },
  ],
  en: [
    {
      n: 1,
      title: "Fill out the form",
      body: "Five short steps — your draft is saved if you stop partway through.",
    },
    {
      n: 2,
      title: "Pay by card",
      body: "Secure payment via Stripe. Your spot becomes final once you've paid.",
    },
    {
      n: 3,
      title: "Confirmation by e-mail",
      body: "You'll get the confirmation and what to do before the event right away.",
    },
  ],
} as const;

const STRINGS = {
  hu: { eyebrow: "Nevezés", title: "Szólunk, amint indul", stepsTitle: "Három lépés a platformig" },
  en: { eyebrow: "Registration", title: "We'll let you know", stepsTitle: "Three steps to the platform" },
} as const;

interface RegistrationTeaserProps {
  ctaLabel: string;
  ctaHref: string;
  note?: string;
  earlyAccessNote?: string;
  notifyForm?: boolean;
  locale?: "hu" | "en";
}

export function RegistrationTeaser({
  ctaLabel,
  ctaHref,
  note,
  earlyAccessNote,
  notifyForm = false,
  locale = "hu",
}: RegistrationTeaserProps) {
  if (notifyForm) {
    const t = STRINGS[locale];
    return (
      <Section id="register" icon={Dumbbell} eyebrow={t.eyebrow} title={t.title}>
        <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr] lg:items-start">
          <FogCard className="flex flex-col gap-4 p-6">
            {note && <p className="text-sm text-muted-foreground">{note}</p>}
            {earlyAccessNote && (
              <p className="flex items-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-sm font-bold text-primary">
                <Zap className="size-4 shrink-0" aria-hidden="true" />
                {earlyAccessNote}
              </p>
            )}
            <NotifySignupForm locale={locale} />
            <a href={ctaHref} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground underline">
              {ctaLabel}
            </a>
          </FogCard>
          <Testimonials locale={locale} />
        </div>
      </Section>
    );
  }

  const t2 = STRINGS[locale];
  const steps = STEPS[locale];
  return (
    <Section id="register" icon={Dumbbell} eyebrow={t2.eyebrow} title={t2.stepsTitle}>
      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr] lg:items-center">
        <div className="flex flex-col gap-4">
          {note && <p className="text-sm text-muted-foreground">{note}</p>}
          <Button asChild size="lg" className="self-start">
            <a href={ctaHref}>{ctaLabel}</a>
          </Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {steps.map((s) => (
            <Card key={s.n}>
              <CardContent className="flex flex-col gap-2 p-5">
                <span className="font-display text-3xl font-extrabold text-primary">
                  {s.n}
                </span>
                <span className="text-sm font-semibold text-foreground">{s.title}</span>
                <span className="text-xs text-muted-foreground">{s.body}</span>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </Section>
  );
}
