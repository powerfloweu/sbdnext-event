import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AlertCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { RegistrationWizard } from "@/components/forms/registration-wizard/registration-wizard";
import { EarlyAccessGate } from "@/components/forms/early-access-gate";
import { AdminTestBanner } from "@/components/admin/admin-test-banner";
import { EVENT } from "@/config/event";
import { getPhase } from "@/lib/phase";
import { isAdminTestActive } from "@/lib/admin-test";

export const revalidate = 60;

const title = "SBD Next II – Registration";
const description = "Register for SBD Next II, 13–14 February 2027 at Thor Gym, Budapest.";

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

// English counterpart of app/nevezes/page.tsx — same phase gating, same
// admin-test / early-access handling, so it mirrors the Hungarian page
// exactly instead of special-casing English visitors. The only English-only
// extra is the optional `?code=...` invite code (still honoured, for a
// group D invites ahead of the public opening — see
// app/api/register/route.ts's isValidInviteCode), but it's no longer
// required to see the wizard once registration is actually open (D,
// 2026-12-14: anyone should be able to register in English, no personal
// link needed).
function ClosedNotice() {
  const phase = getPhase();
  const heading = phase === "closed" || phase === "live" || phase === "post" ? "Registration has closed." : "Registration hasn't started yet.";

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      <Image
        src="/sbd_next_logo_transparent.png"
        alt="SBD Next"
        width={56}
        height={56}
        className="size-12 object-contain"
      />
      <AlertCircle className="size-10 text-primary" aria-hidden="true" />
      <h1 className="text-2xl font-bold">{heading}</h1>
      <Button asChild variant="secondary">
        <Link href="/en">Back to the homepage</Link>
      </Button>
    </div>
  );
}

export default async function EnglishRegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;
  const phase = getPhase();

  if (phase !== "registration" && (await isAdminTestActive())) {
    return (
      <>
        <AdminTestBanner />
        <RegistrationWizard locale="en" isAdminTest inviteCode={code} />
      </>
    );
  }

  if (phase === "early-access" && !code) {
    return <EarlyAccessGate opensAt={EVENT.registration.opensAt} locale="en" />;
  }

  if (phase !== "registration" && phase !== "early-access" && !code) {
    return <ClosedNotice />;
  }

  return <RegistrationWizard locale="en" inviteCode={code} />;
}
