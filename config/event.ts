// SBD Next 2 — single source of truth for every event-specific date, price,
// link and piece of copy that used to be scattered across app/page.tsx and
// lib/utils.ts. See docs/UI_UX_ROBUSTNESS_PLAN.md section 3.
//
// Values marked TODO(event-2) are placeholders until the organiser confirms
// them — see docs/UI_UX_ROBUSTNESS_PLAN.md section 9.

export const EVENT = {
  slug: "sbd-next-2",
  edition: 2,
  // Displayed everywhere the edition number appears as branding (H1, page
  // title, meta) — the organiser wants it as a Roman numeral there.
  editionRoman: "II",
  name: "SBD Next",
  tagline: { hu: "A következő szint", en: "The next level" },
  timezone: "Europe/Budapest",

  // Confirmed as a two-day event per the organiser (2026-10-17) — already
  // announced on Instagram.
  days: [
    { date: "2027-02-13", start: "07:00", end: "21:00", confirmed: true },
    { date: "2027-02-14", start: "07:00", end: "21:00", confirmed: true },
  ],

  venue: {
    name: "Thor Gym (Újbuda)",
    address: "1116 Budapest, Nándorfejérvári út 40.",
    mapsUrl: "https://maps.google.com/?q=Thor+Gym+Budapest",
    mapEmbedSrc:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d4748.762520334373!2d19.04355177770303!3d47.46025827117686!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x4741dda23e15b409%3A0x59fe623bd00aa0be!2sThor%20Gym!5e1!3m2!1shu!2shu!4v1762941118132!5m2!1shu!2hu",
    parking:
      "Ingyenes parkolás a gyárépület területén belül (festékbolt előtt), illetve a Nándorfejérvári utcán.",
    parkingEn:
      "Free parking inside the factory grounds (in front of the paint shop), or on Nándorfejérvári utca.",
    amenities: "Öltöző és zuhany elérhető. Aldi, Tesco egy utcányira.",
    amenitiesEn: "Changing rooms and showers available. Aldi and Tesco supermarkets one block away.",
  },

  registration: {
    // Confirmed by the organiser 2026-11-12: opens Monday 2026-11-16 (moved
    // up from the earlier 2026-11-25 placeholder). Newsletter subscribers
    // (notify_signups) get a 1h early-access window before opensAt — see
    // earlyAccessOpensAt and app/api/notify/check.
    earlyAccessOpensAt: "2026-11-16T18:00:00+01:00",
    opensAt: "2026-11-16T19:00:00+01:00",
    // No fixed deadline yet — the organiser (2026-11-12) wants to see how
    // registration is going before announcing one, and specifically does
    // not want registration to close automatically on its own. Set to the
    // night before the event as a backstop so getPhase() never silently
    // moves to "closed" on some arbitrary earlier date; nothing in the UI
    // displays this value publicly (see lib/home-content.ts and
    // components/event/info-section.tsx) until a real deadline is set.
    closesAt: "2027-02-12T23:59:00+01:00",
    // Public registration deadline, set by the organiser 2026-12-14
    // (supersedes the 2026-11-12 "no deadline yet" decision — see
    // lib/home-content.ts and the versenykiírás pages for where this is
    // shown). Display-only: it does NOT gate /api/register or getPhase()
    // — closesAt above still does that, and stays untouched so
    // registration keeps accepting entries past this date unless the
    // organiser explicitly asks to wire this in as the real cutoff.
    publicDeadline: "2026-12-31T23:59:00+01:00",
    capacity: 220,
    waitlist: true,
    minBirthYear: 1927,
    maxBirthYear: 2013,
    // Self-service edit link (sent in the registration/payment e-mails).
    // Per the organiser: shirt cut/size lock a month before the event
    // (shirt orders need to go out), everything else stays editable until
    // two weeks before.
    editClosesAt: "2027-01-30T23:59:00+01:00",
    shirtEditClosesAt: "2027-01-13T23:59:00+01:00",
  },

  // Volunteer recruitment window, per the organiser: January 2027.
  volunteers: {
    opensAt: "2027-01-01T00:00:00+01:00",
    closesAt: "2027-02-06T23:59:00+01:00",
  },

  // Per the organiser (2026-09-27): the shirt is now a separate add-on
  // instead of being bundled into a single entry fee.
  fees: {
    currency: "HUF",
    // Confirmed 2026-10-21, price corrected by the organiser 2026-10-22 to
    // 32 980, then again 2026-11-03 to 32 990, then again 2026-11-04 once
    // the final shirt cost was set: entry 24 990 Ft, entry+shirt 35 980 Ft
    // (shirt add-on 10 990 Ft), entry+premium media 49 980 Ft,
    // entry+shirt+premium media 60 970 Ft.
    entryBase: 24990,
    entryWithShirt: 35980,
    spectator: 1000,
    premiumMedia: 24990,
  },

  // EUR pricing for foreign athletes (English registration flow). Confirmed
  // by the organiser 2026-11-04: entry 69€, +shirt 99€, +premium media
  // 137€, +shirt+premium 167€ (all "99-ending" per D).
  feesEur: {
    entryBase: 69,
    entryWithShirt: 99,
    premiumMedia: 68,
    // Confirmed by the organiser 2026-11-04: spectator ticket is 3 € for
    // the English site (was previously shown in HUF only).
    spectator: 3,
  },

  // Entry + shirt + premium-media are now built as a Stripe Checkout Session
  // (dynamic line items) instead of static Payment Links, since pricing has
  // two independent add-on dimensions (shirt, premium media). Needs
  // STRIPE_SECRET_KEY configured — see app/api/register/route.ts. Without
  // it the wizard still works end-to-end in a "demo" mode (no real charge).
  //
  // premiumOnly is unchanged: a single fixed-price Payment Link for the
  // standalone premium-media purchase (non-competitors), kept as-is since
  // that price didn't change.
  stripe: {
    premiumOnly: "https://buy.stripe.com/3cIdRabMbfhkeUb6IT1ck03",
  },

  divisions: ["Újonc", "Versenyző"],
  sexes: ["Nő", "Férfi"],
  shirt: {
    cuts: ["Női", "Férfi"],
    sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL"],
  },

  streams: [
    { label: "A platform", url: "https://www.youtube.com/@sbdhungary7034" },
    { label: "B platform", url: "https://www.youtube.com/@sbdhungary7034" },
  ],

  social: {
    igSbd: "https://instagram.com/sbd.hungary",
    igPowerflow: "https://instagram.com/powerfloweu",
  },

  contact: { email: "powerlifting@sbdnext.hu" },

  sponsors: [
    { name: "SBD Hungary", logo: "/sbd_logo_transparent.png", url: "https://www.sbdhungary.hu/" },
    { name: "PowerFlow", logo: "/powerflow_logo.png", url: "https://power-flow.eu/" },
    { name: "Avancus", logo: "/avancus_logo.png", url: "https://power-flow.eu/" },
    { name: "Thor Gym Újbuda", logo: "/thor_gym_logo.png", url: "https://ujbuda.thorgym.hu/" },
  ],

  mediaTeam: [
    { name: "Hunyás Kata", role: "Fotós", img: "/kata.jpg", instagram: "visualsofkata" },
    { name: "Lantos Bence", role: "Fotós", img: "/bence.jpg", instagram: "bencelantos" },
    { name: "Lakatos Márk", role: "Videós", img: "/mark.jpg", instagram: "mark_g_l_" },
    { name: "Schwalm Ákos", role: "Videós", img: "/akos.jpg", instagram: "akos.schwalm" },
  ],

  docs: {
    invitation: "/versenykiiras",
    rules: "/docs/IPF_MERSZ_szabalyzat_2025.pdf",
    qualification: "/docs/MERSZ_Open_Minositesi_Szintek_2026.pdf",
  },

  // Google Sheets "publish to web" CSV feeds. Kept from the live site as the
  // working data source for the preview; Phase 2 of the plan replaces this
  // with Supabase.
  sheets: {
    lists: {
      ujoncNoi:
        "https://docs.google.com/spreadsheets/d/e/2PACX-1vTa5DanERU2QFdihY7vLRKZCDY6U7MVBxN_r_YOEHXFuzB6_y1CYpddraoZvBie3pCRuQN7pX4uc00I/pub?gid=1482153429&single=true&output=csv",
      ujoncFerfi:
        "https://docs.google.com/spreadsheets/d/e/2PACX-1vTa5DanERU2QFdihY7vLRKZCDY6U7MVBxN_r_YOEHXFuzB6_y1CYpddraoZvBie3pCRuQN7pX4uc00I/pub?gid=862629266&single=true&output=csv",
      versenyzoNoi:
        "https://docs.google.com/spreadsheets/d/e/2PACX-1vTa5DanERU2QFdihY7vLRKZCDY6U7MVBxN_r_YOEHXFuzB6_y1CYpddraoZvBie3pCRuQN7pX4uc00I/pub?gid=672992038&single=true&output=csv",
      versenyzoFerfi:
        "https://docs.google.com/spreadsheets/d/e/2PACX-1vTa5DanERU2QFdihY7vLRKZCDY6U7MVBxN_r_YOEHXFuzB6_y1CYpddraoZvBie3pCRuQN7pX4uc00I/pub?gid=1696060010&single=true&output=csv",
    },
    schedule:
      "https://docs.google.com/spreadsheets/d/e/2PACX-1vTa5DanERU2QFdihY7vLRKZCDY6U7MVBxN_r_YOEHXFuzB6_y1CYpddraoZvBie3pCRuQN7pX4uc00I/pub?gid=540836351&single=true&output=csv",
  },

  siteUrl: "https://www.sbdnext.hu",
} as const;

export type EventConfig = typeof EVENT;
