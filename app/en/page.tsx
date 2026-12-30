import type { Metadata } from "next";

import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { StickyMobileCta } from "@/components/site/sticky-cta";
import { SponsorGrid } from "@/components/site/sponsor-grid";
import { FogGlow } from "@/components/site/fog-glow";
import { Hero } from "@/components/event/hero";
import { KeyFacts } from "@/components/event/key-facts";
import { RegistrationTeaser } from "@/components/event/registration-teaser";
import { InfoSection } from "@/components/event/info-section";
import { ListsSection } from "@/components/event/lists-section";
import { ScheduleSection } from "@/components/event/schedule-section";
import { RulesSection } from "@/components/event/rules-section";
import { FeesSection } from "@/components/event/fees-section";
import { VenueSection } from "@/components/event/venue-section";
import { PhotoStrip } from "@/components/event/photo-strip";
import { MoodVideoRow } from "@/components/event/mood-video";
import { FaqSection } from "@/components/event/faq-section";

import { EVENT } from "@/config/event";
import { formatDateRange } from "@/lib/format";
import { getPhase, volunteersOpen } from "@/lib/phase";
import { getHomeContent } from "@/lib/home-content";
import { getSchedule } from "@/lib/sheets";
import { getPublicEntrantsLists, getRegisteredCount } from "@/lib/registrations";

const title = `SBD Next II – Open Powerlifting Competition | Thor Gym, Budapest, ${formatDateRange(EVENT.days, "en")}`;
const ogTitle = "SBD Next II – Open Powerlifting Competition";
const description =
  "SBD Next – an IPF-rules powerlifting competition for novice and competitive lifters at Thor Gym, Budapest. Full power meet with a media package and an optional name-printed SBD competition shirt.";
const ogDescription = "An IPF-rules powerlifting meet for novice and competitive lifters at Thor Gym, Budapest.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title: ogTitle,
    description: ogDescription,
    url: `${EVENT.siteUrl}/en`,
    siteName: EVENT.name,
    images: [
      {
        url: "/photos/hero-desktop.jpg",
        width: 1600,
        height: 900,
        alt: "SBD Next – powerlifting meet at Thor Gym",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: ogTitle,
    description: ogDescription,
    images: ["/photos/hero-desktop.jpg"],
  },
};

// English mirror of app/page.tsx — same sections, same data, same phase
// logic, translated. Keep this in sync whenever the Hungarian homepage
// changes sections or copy.
export const revalidate = 5;

export default async function EnglishHomePage() {
  const phase = getPhase();
  const content = getHomeContent(phase, "en");

  const [entrants, totalRegistered, schedule] = await Promise.all([
    getPublicEntrantsLists(),
    getRegisteredCount(),
    getSchedule(),
  ]);

  const navLinks = [
    { href: "#fees", label: "Registration", emphasized: true },
    content.showLists && { href: "#lists", label: "Entry list", emphasized: true },
    content.showFaq && { href: "#faq", label: "FAQ", emphasized: true },
    { href: "/en/results", label: "SBD Next I Results", wordmarkRoman: "I" },
  ].filter(Boolean) as { href: string; label: string; emphasized?: boolean; wordmarkRoman?: string }[];

  return (
    <div className="relative min-h-screen">
      {phase === "announced" && <FogGlow />}

      <Header
        ctaLabel={content.headerCtaLabel ?? content.primaryCta.label}
        ctaHref={content.primaryCta.href}
        showVolunteerLink={volunteersOpen() || phase === "closed"}
        navLinks={navLinks}
        locale="en"
      />

      <main id="main">
        <Hero
          dateLabel={content.dateLabel}
          timeLabel={content.timeLabel}
          badgeLabel={content.badgeLabel}
          badgeTone={content.badgeTone}
          description={content.description}
          primaryCta={phase === "announced" ? null : content.primaryCta}
          secondaryCta={content.secondaryCta}
          countdown={content.countdown}
          capacity={content.showCapacity ? { used: totalRegistered } : null}
          capacityUnitLabel="entries"
          locale="en"
        />

        {content.showKeyFacts && <KeyFacts locale="en" />}

        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          {content.showRegistrationTeaser && (
            <RegistrationTeaser
              ctaLabel={content.registrationCtaLabel}
              ctaHref={content.registrationCtaHref}
              note={content.registrationNote}
              earlyAccessNote={content.earlyAccessNote}
              notifyForm={phase === "announced"}
              locale="en"
            />
          )}

          {content.showLists && <ListsSection data={entrants} updatedLabel="Updates every minute" locale="en" />}

          {content.showInfoSection && <InfoSection locale="en" />}

          {content.showSchedule && <ScheduleSection rows={schedule} locale="en" />}

          {content.showRules && <RulesSection locale="en" />}

          <FeesSection locale="en" />

          <MoodVideoRow locale="en" />

          <VenueSection locale="en" />
        </div>

        <PhotoStrip locale="en" />

        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          {content.showFaq && <FaqSection locale="en" />}

          <div className="py-12">
            <SponsorGrid locale="en" />
          </div>
        </div>
      </main>

      <Footer showInvitation locale="en" />

      {phase === "registration" && (
        <>
          <div className="h-20 lg:hidden" aria-hidden="true" />
          <StickyMobileCta
            label="Registration open"
            sublabel={`${Math.max(EVENT.registration.capacity - totalRegistered, 0)} spots left`}
            href="/en/nevezes"
            ctaLabel="Register"
          />
        </>
      )}
    </div>
  );
}
