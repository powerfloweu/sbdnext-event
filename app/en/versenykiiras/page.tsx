import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { CompetitionRulesDocumentEn } from "@/components/event/competition-rules-document-en";
import { getPhase, volunteersOpen } from "@/lib/phase";

export const dynamic = "force-dynamic";

const title = "SBD Next II – Competition Rules";
const description = "Official competition rules for the SBD Next II open powerlifting competition.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    images: [{ url: "/photos/hero-desktop.jpg", width: 1600, height: 900, alt: "SBD Next" }],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/photos/hero-desktop.jpg"],
  },
};

export default function VersenykiirasEnPage() {
  const phase = getPhase();

  return (
    <div className="relative min-h-screen">
      <Header
        ctaLabel={phase === "announced" ? "Notify me" : "Register"}
        ctaHref={phase === "announced" ? "/en#register" : "/en/nevezes"}
        showVolunteerLink={volunteersOpen() || phase === "closed"}
        navLinks={[{ href: "/en", label: "SBD Next II" }]}
        locale="en"
      />
      <main id="main">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-8 sm:py-16">
          <Link
            href="/en"
            className="pdf-skip mb-6 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> Back to home
          </Link>
          <p className="pdf-skip mb-6 text-center text-sm text-muted-foreground">The current competition rules are below; an updated PDF will follow.</p>
          <CompetitionRulesDocumentEn />
        </div>
      </main>
      <Footer showInvitation={false} locale="en" />
    </div>
  );
}
