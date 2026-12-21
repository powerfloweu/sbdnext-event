import { EVENT } from "@/config/event";
import { volunteersOpen, type Phase } from "@/lib/phase";
import { formatDate, formatDateRange } from "@/lib/format";

export type HomeLocale = "hu" | "en";

export interface HomeContent {
  dateLabel: string;
  timeLabel: string;
  badgeLabel: string;
  badgeTone: "open" | "neutral" | "closed";
  description: string;
  primaryCta: { label: string; href: string };
  // Shorter label for the always-visible header button, when the full
  // primaryCta.label (used in the Hero and elsewhere) would otherwise be
  // repeated verbatim across header + hero + the registration teaser's own
  // form — defaults to primaryCta.label when not set.
  headerCtaLabel?: string;
  secondaryCta: { label: string; href: string } | null;
  countdown: { target: string; label: string } | null;
  showCapacity: boolean;
  showRegistrationTeaser: boolean;
  registrationNote?: string;
  earlyAccessNote?: string;
  registrationCtaLabel: string;
  registrationCtaHref: string;
  showVolunteerCta: boolean;
  // All false only during "announced": nothing below is real yet — no one
  // has registered, there's no schedule/heat sheet, no rulebook, no FAQ
  // about a registration process that doesn't exist. The teaser phase is
  // deliberately just Hero + photos + FeesTeaser + the notify signup.
  showKeyFacts: boolean;
  showInfoSection: boolean;
  showLists: boolean;
  showSchedule: boolean;
  showRules: boolean;
  showFaq: boolean;
}

const DESCRIPTION = {
  hu: "A következő szint. Nyílt erőemelő verseny újoncoknak és versenyzőknek, IPF szabályok szerint.",
  en: "The next level. An open powerlifting competition for novice and competitive lifters, under IPF rules.",
} as const;

export function getHomeContent(phase: Phase, locale: HomeLocale = "hu"): HomeContent {
  const firstDay = EVENT.days[0];
  const secondDay = EVENT.days[1];
  const dateLabel =
    secondDay && !secondDay.confirmed
      ? locale === "en"
        ? `${formatDate(firstDay.date, "en")} (day 2 depends on entry numbers)`
        : `${formatDate(firstDay.date)} (2. nap a nevezői létszámtól függ)`
      : formatDateRange(EVENT.days, locale);
  const timeLabel = `${firstDay.start}–${firstDay.end}`;
  const description = DESCRIPTION[locale];

  const volunteersLive = volunteersOpen();
  // D, 2026-12-14: the English wizard (/en/nevezes) should be open to any
  // English-speaking visitor, no personal invite code required — the
  // FOREIGN_INVITE_CODES check in app/api/register/route.ts still exists
  // for a group D invites ahead of the public opening, but no longer gates
  // the page itself once registration is actually open (see
  // app/en/nevezes/page.tsx).
  const registrationHref = locale === "en" ? "/en/nevezes" : "/nevezes";
  const invitationHref = EVENT.docs.invitation;

  switch (phase) {
    case "announced":
      // Deliberately vague: real SBD Next 1 photos build the mood, but the
      // exact date and price aren't announced yet (matches the organiser's
      // own teaser emails/social posts — no logistics, just hype). Every
      // section below that implies an active registration process (capacity,
      // "who's registered so far", heat sheet, rulebook, registration FAQ)
      // is hidden — none of it exists yet, showing it as "hamarosan"
      // everywhere just reads as broken. This phase is Hero + photos +
      // FeesTeaser + the notify signup, nothing else.
      return locale === "en"
        ? {
            dateLabel,
            timeLabel: "Details coming soon",
            badgeLabel: "Registration and details coming soon",
            badgeTone: "neutral",
            description,
            primaryCta: { label: "Notify me", href: "#register" },
            headerCtaLabel: "Notify",
            secondaryCta: { label: "Competition Rules", href: "/en/versenykiiras" },
            countdown: null,
            showCapacity: false,
            showRegistrationTeaser: true,
            registrationNote:
              "We'll announce the registration details soon. Sign up to be the first to know by e-mail the moment registration opens!",
            earlyAccessNote: "Subscribers will be able to register 1 hour before everyone else.",
            registrationCtaLabel: "Follow @sbd.hungary on Instagram",
            registrationCtaHref: EVENT.social.igSbd,
            showVolunteerCta: false,
            showKeyFacts: false,
            showInfoSection: false,
            showLists: false,
            showSchedule: false,
            showRules: false,
            showFaq: false,
          }
        : {
            dateLabel,
            timeLabel: "Részletek hamarosan",
            badgeLabel: "Nevezés és részletek hamarosan",
            badgeTone: "neutral",
            description,
            primaryCta: { label: "Értesítést kérek", href: "#register" },
            headerCtaLabel: "Értesítés",
            secondaryCta: { label: "Versenykiírás", href: "/versenykiiras" },
            countdown: null,
            showCapacity: false,
            showRegistrationTeaser: true,
            registrationNote:
              "A nevezési részleteket hamarosan bejelentjük. Iratkozz fel, hogy e-mailben elsőként értesülj, amint megnyílik a nevezés!",
            earlyAccessNote: "A feliratkozók 1 órával korábban nevezhetnek majd, mint mindenki más.",
            registrationCtaLabel: "Kövesd az @sbd.hungary Instagramot",
            registrationCtaHref: EVENT.social.igSbd,
            showVolunteerCta: false,
            showKeyFacts: false,
            showInfoSection: false,
            showLists: false,
            showSchedule: false,
            showRules: false,
            showFaq: false,
          };
    case "early-access":
      // The wizard is already live behind the early-access gate
      // (app/nevezes, components/forms/early-access-gate.tsx) for
      // notify_signups subscribers only, for one hour before the public
      // opening. Most visitors land here — only they get the countdown +
      // the "subscribers only for now" note; the primary CTA still points
      // at /nevezes, which the gate handles.
      return locale === "en"
        ? {
            dateLabel,
            timeLabel: "Details coming soon",
            badgeLabel: "Registration open for newsletter subscribers now",
            badgeTone: "open",
            description,
            primaryCta: { label: "Register", href: registrationHref },
            secondaryCta: null,
            countdown: { target: EVENT.registration.opensAt, label: "Registration for everyone" },
            showCapacity: false,
            showRegistrationTeaser: true,
            registrationNote: "Newsletter subscribers can already register — everyone else, very soon.",
            registrationCtaLabel: "Start registration",
            registrationCtaHref: registrationHref,
            showVolunteerCta: false,
            showKeyFacts: false,
            showInfoSection: false,
            showLists: false,
            showSchedule: false,
            showRules: false,
            showFaq: false,
          }
        : {
            dateLabel,
            timeLabel: "Részletek hamarosan",
            badgeLabel: "Nevezés hírlevél-feliratkozóknak már most",
            badgeTone: "open",
            description,
            primaryCta: { label: "Nevezek", href: registrationHref },
            secondaryCta: null,
            countdown: { target: EVENT.registration.opensAt, label: "Nevezés mindenkinek" },
            showCapacity: false,
            showRegistrationTeaser: true,
            registrationNote: "A hírlevél-feliratkozók már nevezhetnek — mindenki másnak hamarosan megnyílik.",
            registrationCtaLabel: "Nevezés indítása",
            registrationCtaHref: registrationHref,
            showVolunteerCta: false,
            showKeyFacts: false,
            showInfoSection: false,
            showLists: false,
            showSchedule: false,
            showRules: false,
            showFaq: false,
          };
    case "registration": {
      // Public deadline announced by the organiser 2026-12-14 (supersedes
      // the 2026-11-12 "no deadline for now" decision). Shown as a
      // countdown in the Hero plus a plain-date note right by the
      // registration CTA — see config/event.ts's publicDeadline comment
      // for why this is separate from the closesAt gate.
      const deadlineNote =
        locale === "en"
          ? `Registration deadline: ${formatDate(EVENT.registration.publicDeadline, "en")}.`
          : `Nevezési határidő: ${formatDate(EVENT.registration.publicDeadline)}`;
      return locale === "en"
        ? {
            dateLabel,
            timeLabel,
            badgeLabel: "Registration is open",
            badgeTone: "open",
            description,
            primaryCta: { label: "Register", href: registrationHref },
            secondaryCta: { label: "Competition invitation (PDF)", href: invitationHref },
            countdown: { target: EVENT.registration.publicDeadline, label: "Registration deadline" },
            showCapacity: true,
            showRegistrationTeaser: true,
            registrationNote: deadlineNote,
            registrationCtaLabel: "Start registration",
            registrationCtaHref: registrationHref,
            showVolunteerCta: false,
            showKeyFacts: true,
            showInfoSection: false,
            showLists: true,
            // Also off for now, same reason as the Hungarian page: the
            // schedule section reads from the same stale last-year Sheet —
            // nonsensical before anyone's even registered yet.
            showSchedule: false,
            showRules: true,
            showFaq: true,
          }
        : {
            dateLabel,
            timeLabel,
            badgeLabel: "Nevezés nyitva",
            badgeTone: "open",
            description,
            primaryCta: { label: "Nevezek", href: registrationHref },
            secondaryCta: { label: "Versenykiírás (PDF)", href: invitationHref },
            countdown: { target: EVENT.registration.publicDeadline, label: "Nevezési határidő" },
            // Back on (2026-11-16): were briefly off right as registration opened
            // because both still read last year's stale Google Sheets CSV feed.
            // Now wired to the real Supabase registrations via lib/registrations.ts.
            showCapacity: true,
            showRegistrationTeaser: true,
            registrationNote: deadlineNote,
            registrationCtaLabel: "Nevezés indítása",
            registrationCtaHref: registrationHref,
            showVolunteerCta: false,
            showKeyFacts: true,
            showInfoSection: false,
            showLists: true,
            // Also off for now, same reason: the "Csoportbeosztás" (group/flight
            // assignment) section reads from the same stale last-year Sheet via
            // getSchedule() — nonsensical before anyone's even registered yet.
            showSchedule: false,
            showRules: true,
            showFaq: true,
          };
    }
    case "closed":
      return locale === "en"
        ? {
            dateLabel,
            timeLabel,
            badgeLabel: "Registration has closed",
            badgeTone: "neutral",
            description,
            primaryCta: { label: "Entry list", href: "#lists" },
            secondaryCta: volunteersLive
              ? { label: "Sign up as a volunteer", href: "/volunteers" }
              : { label: "Competition invitation (PDF)", href: invitationHref },
            countdown: { target: `${firstDay.date}T${firstDay.start}:00+01:00`, label: "Until the competition starts" },
            showCapacity: false,
            showRegistrationTeaser: true,
            registrationNote: "Registration has closed. The final list and the flight assignment will be available soon.",
            registrationCtaLabel: "View entry list",
            registrationCtaHref: "#lists",
            showVolunteerCta: volunteersLive,
            showKeyFacts: true,
            showInfoSection: false,
            showLists: false,
            showSchedule: false,
            showRules: true,
            showFaq: true,
          }
        : {
            dateLabel,
            timeLabel,
            badgeLabel: "Nevezés lezárult",
            badgeTone: "neutral",
            description,
            primaryCta: { label: "Nevezési lista", href: "#lists" },
            secondaryCta: volunteersLive
              ? { label: "Önkéntesnek jelentkezem", href: "/volunteers" }
              : { label: "Versenykiírás (PDF)", href: invitationHref },
            countdown: { target: `${firstDay.date}T${firstDay.start}:00+01:00`, label: "Verseny kezdetéig" },
            // Off for the same reason as "registration" above — see that case's
            // comment. Flip back on together with it once lib/public-entries.ts
            // is wired in.
            showCapacity: false,
            showRegistrationTeaser: true,
            registrationNote: "A nevezés lezárult. A végleges lista és a csoportbeosztás hamarosan elérhető.",
            registrationCtaLabel: "Nevezési lista megnézése",
            registrationCtaHref: "#lists",
            showVolunteerCta: volunteersLive,
            showKeyFacts: true,
            showInfoSection: false,
            showLists: false,
            showSchedule: false,
            showRules: true,
            showFaq: true,
          };
    case "live":
      return locale === "en"
        ? {
            dateLabel,
            timeLabel,
            badgeLabel: "The competition is live now",
            badgeTone: "open",
            description,
            primaryCta: { label: "Live stream", href: "#schedule" },
            secondaryCta: { label: "Schedule", href: "#schedule" },
            countdown: null,
            showCapacity: false,
            showRegistrationTeaser: false,
            registrationCtaLabel: "",
            registrationCtaHref: "#schedule",
            showVolunteerCta: false,
            showKeyFacts: true,
            showInfoSection: false,
            showLists: true,
            showSchedule: true,
            showRules: true,
            showFaq: true,
          }
        : {
            dateLabel,
            timeLabel,
            badgeLabel: "Most zajlik a verseny",
            badgeTone: "open",
            description,
            primaryCta: { label: "Élő közvetítés", href: "#schedule" },
            secondaryCta: { label: "Időrend", href: "#schedule" },
            countdown: null,
            showCapacity: false,
            showRegistrationTeaser: false,
            registrationCtaLabel: "",
            registrationCtaHref: "#schedule",
            showVolunteerCta: false,
            showKeyFacts: true,
            showInfoSection: false,
            showLists: true,
            showSchedule: true,
            showRules: true,
            showFaq: true,
          };
    case "post":
      return locale === "en"
        ? {
            dateLabel,
            timeLabel,
            badgeLabel: "The competition has ended",
            badgeTone: "neutral",
            description,
            primaryCta: { label: "Entry list", href: "#lists" },
            secondaryCta: { label: "Premium media package", href: "/en/premium-media" },
            countdown: null,
            showCapacity: false,
            showRegistrationTeaser: false,
            registrationCtaLabel: "",
            registrationCtaHref: "#lists",
            showVolunteerCta: false,
            showKeyFacts: true,
            showInfoSection: false,
            showLists: true,
            showSchedule: true,
            showRules: true,
            showFaq: true,
          }
        : {
            dateLabel,
            timeLabel,
            badgeLabel: "A verseny lezárult",
            badgeTone: "neutral",
            description,
            primaryCta: { label: "Nevezési lista", href: "#lists" },
            secondaryCta: { label: "Prémium média csomag", href: "/premium-media" },
            countdown: null,
            showCapacity: false,
            showRegistrationTeaser: false,
            registrationCtaLabel: "",
            registrationCtaHref: "#lists",
            showVolunteerCta: false,
            showKeyFacts: true,
            showInfoSection: false,
            showLists: true,
            showSchedule: true,
            showRules: true,
            showFaq: true,
          };
  }
}
