import Image from "next/image";

import { EVENT } from "@/config/event";
import { formatDate, formatDateRange } from "@/lib/format";
import type { RegistrationLocale } from "@/lib/validation/registration";

const DEADLINE_LABEL = {
  hu: (date: string) => `Nevezési határidő: ${date}`,
  en: (date: string) => `Registration deadline: ${date}`,
} as const;

// The registration wizard is a focused, logo-free funnel by design (one
// task per screen) — this is the one place it borrows the homepage's "this
// is a real competition" visual language (event photo, logo, dates, venue)
// before the lifter commits to filling out the form. Shown once, above
// step 1 only, so it doesn't compete with the step content on every screen.
export function EventBanner({ locale = "hu" }: { locale?: RegistrationLocale } = {}) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-border">
      <div className="relative aspect-[16/9] sm:aspect-[21/9]">
        <Image
          src="/photos/hero-desktop.jpg"
          alt=""
          fill
          priority
          sizes="(min-width: 640px) 576px, 100vw"
          style={{ objectPosition: "50% 20%" }}
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        {/* Bottom-anchored, not centered: the hero photo's subject sits in
            the upper/middle portion, and a centered badge used to land
            right on their face. The bottom third is always covered by the
            gradient above, so it stays legible regardless of which photo
            is used. */}
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-1.5 p-4 pb-5 text-center sm:gap-2">
          <Image
            src="/sbd_next_logo_transparent.png"
            alt="SBD Next"
            width={36}
            height={36}
            className="size-8 object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] sm:size-9"
          />
          <h2 className="text-xl font-extrabold sm:text-2xl">
            SBD Next <span className="text-primary">{EVENT.editionRoman}</span>
          </h2>
          <p className="text-xs font-semibold text-foreground/90 sm:text-sm">
            {formatDateRange(EVENT.days, locale)} · {EVENT.venue.name}
          </p>
        </div>
      </div>
      <div className="border-t border-border bg-primary/10 px-4 py-2 text-center">
        <span className="text-xs font-bold text-primary sm:text-sm">
          {DEADLINE_LABEL[locale](formatDate(EVENT.registration.publicDeadline, locale))}
        </span>
      </div>
    </div>
  );
}
