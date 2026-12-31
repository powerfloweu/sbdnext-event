import Link from "next/link";
import { AlertCircle } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { LogoutButton } from "@/components/admin/logout-button";
import { RegistrationFlowchart } from "@/components/admin/registration-flowchart";
import { WeightClassStats } from "@/components/admin/weight-class-stats";
import { ShirtDistributionAdmin } from "@/components/admin/shirt-distribution";
import { ResultsAdmin } from "@/components/admin/results-admin";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { FeedbackAnalysis } from "@/components/admin/feedback-analysis";
import { AdminTestTab } from "@/components/admin/admin-test-tab";
import { PrivacyNoticeAdmin, type PrivacyNoticeRow } from "@/components/admin/privacy-notice-admin";
import { BudgetAdmin, type BudgetLineRow, type BudgetAssumptionsRow } from "@/components/admin/budget-admin";
import { DEFAULT_PRIVACY_NOTICE, type PrivacyLocale } from "@/lib/privacy-notice";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { getSupabaseServerAuth } from "@/lib/supabase/server-auth";
import { getShirtDistribution } from "@/lib/shirt-distribution";
import { formatHUF, formatEUR, formatKg, formatAdminDateTime, formatAdminDateTimeShort } from "@/lib/format";
import {
  updateRegistrationStatus,
  resendRegistrationEmail,
  sendPaymentReminderEmailAction,
  sendEarlyAccessNotificationsNow,
  sendRegistrationOpenNotificationsNow,
} from "./actions";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

const STATUS_LABELS: Record<string, string> = {
  pending_payment: "Fizetésre vár",
  waitlist: "Várólista",
  paid: "Fizetve",
  cancelled: "Lemondva",
};

const STATUS_BADGE_VARIANT: Record<string, "primary" | "neutral" | "outline"> = {
  paid: "primary",
  pending_payment: "neutral",
  waitlist: "neutral",
  cancelled: "outline",
};

const NOTIFY_SOURCE_LABELS: Record<string, string> = {
  site: "Weboldal",
  newsletter: "Hírlevél",
};

interface RegistrationRow {
  id: string;
  created_at: string;
  status: string;
  last_name: string;
  first_name: string;
  email: string;
  birth_year: number;
  division: string;
  sex: string;
  club: string | null;
  bodyweight: number | null;
  opener_squat: number | null;
  opener_bench: number | null;
  opener_deadlift: number | null;
  mc_text: string | null;
  notes: string | null;
  wants_shirt: boolean;
  shirt_cut: string | null;
  shirt_size: string | null;
  premium_media: boolean;
  entry_fee: number;
  total_fee: number;
  currency: "HUF" | "EUR";
  utm: string | null;
  paid_at: string | null;
  face_photo_path: string | null;
}

function formatAmount(amount: number, currency: "HUF" | "EUR"): string {
  return currency === "EUR" ? `${formatEUR(amount)} €` : `${formatHUF(amount)} Ft`;
}

interface NotifySignupRow {
  id: string;
  created_at: string;
  email: string;
  locale: string;
  source: string;
  feedback_text: string | null;
  feedback_at: string | null;
  notified_at: string | null;
}

interface EventFeedbackRow {
  id: string;
  source: "sbd_next_1_form" | "newsletter";
  submitted_at: string | null;
  name: string | null;
  email: string | null;
  participation_role: string | null;
  nps: number | null;
  music: number | null;
  lights: number | null;
  mood: number | null;
  athlete_experience: number | null;
  schedule_score: number | null;
  flow: number | null;
  venue: number | null;
  staff: number | null;
  warmup_area: number | null;
  attend_next: string | null;
  best: string | null;
  improve: string | null;
  comment: string | null;
  allow_quote: boolean | null;
}

const FEEDBACK_SOURCE_LABELS: Record<string, string> = {
  sbd_next_1_form: "SBD Next 1 (visszajelzés űrlap)",
  newsletter: "Hírlevél (SBD Next 2)",
};

function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  return formatAdminDateTime(iso);
}

// Shorter form for the registrations table, where every extra character
// widens a column that's already fighting for space on a narrow screen.
function fmtDateShort(iso: string): string {
  return formatAdminDateTimeShort(iso);
}

function fmtKg(value: number | null): string {
  return value === null ? "—" : formatKg(value);
}

// The DB keeps the original enum values ("Újonc"/"Versenyző") so existing
// rows stay intact, but the versenykiírás's public category names are
// "Tehetségkutató" and "Versenyzői" — show those here instead.
function divisionLabel(division: string): string {
  if (division === "Újonc") return "Tehetségkutató";
  if (division === "Versenyző") return "Versenyzői";
  return division;
}

function openerTotal(r: Pick<RegistrationRow, "opener_squat" | "opener_bench" | "opener_deadlift">): number | null {
  if (r.opener_squat === null || r.opener_bench === null || r.opener_deadlift === null) return null;
  return r.opener_squat + r.opener_bench + r.opener_deadlift;
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function buildQuery(params: Record<string, string | undefined>): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) sp.set(key, value);
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const auth = await getSupabaseServerAuth();
  const {
    data: { user },
  } = await auth.auth.getUser();

  const admin = getSupabaseAdmin();

  if (!admin) {
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-4 px-4 text-center">
        <AlertCircle className="size-10 text-destructive" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">
          A Supabase nincs beállítva ezen a környezeten (hiányzó SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).
        </p>
      </div>
    );
  }

  const sp = await searchParams;
  const q = firstValue(sp.q)?.trim() || "";
  const status = firstValue(sp.status) || "all";
  const page = Math.max(1, Number.parseInt(firstValue(sp.page) ?? "1", 10) || 1);

  const nq = firstValue(sp.nq)?.trim() || "";
  const nsource = firstValue(sp.nsource) || "all";
  const npage = Math.max(1, Number.parseInt(firstValue(sp.npage) ?? "1", 10) || 1);

  // Result banner for the "send now" buttons below — see
  // sendEarlyAccessNotificationsNow/sendRegistrationOpenNotificationsNow in
  // ./actions, which redirect here with ?notifyResult=<kind>:<sent>:<failed>.
  const notifyResultRaw = firstValue(sp.notifyResult);
  const notifyResultMatch = notifyResultRaw?.match(/^(early|open):(\d+):(\d+)$/);
  const notifyResult = notifyResultMatch
    ? {
        kind: notifyResultMatch[1] as "early" | "open",
        sent: Number(notifyResultMatch[2]),
        failed: Number(notifyResultMatch[3]),
      }
    : null;

  const regFrom = (page - 1) * PAGE_SIZE;
  const regTo = regFrom + PAGE_SIZE - 1;
  const notifyFrom = (npage - 1) * PAGE_SIZE;
  const notifyTo = notifyFrom + PAGE_SIZE - 1;

  let regQuery = admin
    .from("registrations")
    .select(
      "id, created_at, status, last_name, first_name, email, birth_year, division, sex, club, bodyweight, opener_squat, opener_bench, opener_deadlift, mc_text, notes, wants_shirt, shirt_cut, shirt_size, premium_media, entry_fee, total_fee, currency, utm, paid_at, face_photo_path",
      { count: "exact" }
    )
    // Admin-test walkthroughs (see components/admin/admin-test-tab.tsx) live
    // in the same table but must never show up in the real roster or stats.
    .eq("is_preview_test", false)
    .order("created_at", { ascending: false });
  if (status !== "all") regQuery = regQuery.eq("status", status);
  if (q) {
    const escaped = q.replace(/[%_,]/g, "");
    if (escaped) {
      regQuery = regQuery.or(
        `last_name.ilike.%${escaped}%,first_name.ilike.%${escaped}%,email.ilike.%${escaped}%,club.ilike.%${escaped}%`
      );
    }
  }

  let notifyQuery = admin
    .from("notify_signups")
    .select("id, created_at, email, locale, source, feedback_text, notified_at", { count: "exact" })
    .order("created_at", { ascending: false });
  if (nsource !== "all") notifyQuery = notifyQuery.eq("source", nsource);
  if (nq) {
    const escaped = nq.replace(/[%_,]/g, "");
    if (escaped) notifyQuery = notifyQuery.ilike("email", `%${escaped}%`);
  }

  const [
    { data: registrations, count: regCount },
    { data: notifySignups, count: notifyCount },
    { data: statsRows },
    { count: totalNotifyCount },
    { data: feedbackSignups },
    { data: priorYearRows },
    { data: sbdNext1FeedbackRows },
    { data: testRegistrations },
    { data: priorYearSample },
    { data: privacyNoticeRows },
    shirtDistribution,
    { data: budgetLines },
    { data: budgetAssumptions },
  ] = await Promise.all([
    regQuery.range(regFrom, regTo).returns<RegistrationRow[]>(),
    notifyQuery.range(notifyFrom, notifyTo).returns<NotifySignupRow[]>(),
    admin
      .from("registrations")
      .select("status, total_fee, currency, wants_shirt, premium_media")
      .eq("is_preview_test", false)
      .returns<
        { status: string; total_fee: number; currency: "HUF" | "EUR"; wants_shirt: boolean; premium_media: boolean }[]
      >(),
    admin.from("notify_signups").select("id", { count: "exact", head: true }),
    // Independent of the notify-signups table's own pagination/search above —
    // the feedback list below always shows every submitted answer.
    admin
      .from("notify_signups")
      .select("id, email, feedback_text, feedback_at")
      .not("feedback_text", "is", null)
      .order("feedback_at", { ascending: false })
      .returns<Pick<NotifySignupRow, "id" | "email" | "feedback_text" | "feedback_at">[]>(),
    admin
      .from("prior_year_registrations")
      .select("sex, division, bodyweight")
      .returns<{ sex: string; division: string; bodyweight: number | null }[]>(),
    admin
      .from("event_feedback")
      .select(
        "id, source, submitted_at, name, email, participation_role, nps, music, lights, mood, athlete_experience, schedule_score, flow, venue, staff, warmup_area, attend_next, best, improve, comment, allow_quote"
      )
      .eq("source", "sbd_next_1_form")
      .order("submitted_at", { ascending: false })
      .returns<EventFeedbackRow[]>(),
    admin
      .from("registrations")
      .select("id, created_at, status, last_name, first_name, email, total_fee")
      .eq("is_preview_test", true)
      .order("created_at", { ascending: false })
      .returns<
        { id: string; created_at: string; status: string; last_name: string; first_name: string; email: string; total_fee: number }[]
      >(),
    // A single real example so the "Teszt nevezés" guide can tell Miki/D a
    // concrete e-mail to test the "tavaly már versenyeztél?" prefill with —
    // the Súlycsoport-statisztika tab only ever shows aggregated counts, not
    // emails, so there was previously no way to find one from /admin at all
    // (D, 2026-10-30).
    admin
      .from("prior_year_registrations")
      .select("email, last_name, first_name")
      .not("email", "ilike", "%e2e%")
      .limit(1)
      .maybeSingle()
      .returns<{ email: string; last_name: string; first_name: string } | null>(),
    // Falls back to an empty list below if the migration (0011) hasn't run
    // yet on this environment — same degrade-gracefully pattern as the rest
    // of this page when a table isn't there.
    admin.from("privacy_notice").select("*").returns<PrivacyNoticeRow[]>(),
    getShirtDistribution(),
    // Falls back to empty below if migration 0014 hasn't run yet on this
    // environment — same degrade-gracefully pattern as privacy_notice above.
    admin
      .from("budget_lines")
      .select("*")
      .order("sort_order", { ascending: true })
      .returns<BudgetLineRow[]>(),
    admin
      .from("budget_assumptions")
      .select("eur_huf_rate, spectator_revenue_huf, stripe_fee_percent, event_days")
      .eq("id", true)
      .maybeSingle()
      .returns<BudgetAssumptionsRow | null>(),
  ]);

  const rows = registrations ?? [];
  const notify = notifySignups ?? [];
  const sbdNext1Feedback = sbdNext1FeedbackRows ?? [];

  // Unified feedback list for the admin tab: the newsletter question
  // (notify_signups.feedback_text) plus the SBD Next 1 organiser's post-event
  // form, imported once into event_feedback (see
  // supabase/migrations/0008_event_feedback.sql) — same tab, sorted together
  // by date, each row tagged with its source.
  const unifiedFeedback = [
    ...(feedbackSignups ?? []).map((n) => ({
      id: n.id,
      source: "newsletter" as const,
      submittedAt: n.feedback_at,
      name: null as string | null,
      email: n.email,
      nps: null as number | null,
      text: n.feedback_text,
      allowQuote: null as boolean | null,
    })),
    ...sbdNext1Feedback.map((f) => ({
      id: f.id,
      source: f.source,
      submittedAt: f.submitted_at,
      name: f.name,
      email: f.email,
      nps: f.nps,
      text: [f.best, f.improve, f.comment].filter(Boolean).join("\n\n"),
      allowQuote: f.allow_quote,
    })),
  ].sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""));

  const allStats = statsRows ?? [];
  // The overview card should reflect active entrants, not lemondott (cancelled)
  // rows that are kept in the table for history (D, 2026-12-18: 97 shown vs. 82
  // actual included 15 cancelled registrations).
  const totalRegistrations = allStats.filter((r) => r.status !== "cancelled").length;
  const totalPaid = allStats.filter((r) => r.status === "paid").length;
  const paidRows = allStats.filter((r) => r.status === "paid");
  const paidTotalHuf = paidRows.filter((r) => r.currency !== "EUR").reduce((sum, r) => sum + r.total_fee, 0);
  const paidTotalEur = paidRows.filter((r) => r.currency === "EUR").reduce((sum, r) => sum + r.total_fee, 0);

  // Basic/shirt/premium-media package split for the budget tab's income
  // card — D asked (2026-12-31) where this ratio can be seen; nothing in
  // the admin showed it yet (shirt-distribution.tsx only breaks down size,
  // not package).
  const packageBreakdown = {
    basic: paidRows.filter((r) => !r.wants_shirt && !r.premium_media).length,
    shirt: paidRows.filter((r) => r.wants_shirt && !r.premium_media).length,
    premium: paidRows.filter((r) => !r.wants_shirt && r.premium_media).length,
    shirtPremium: paidRows.filter((r) => r.wants_shirt && r.premium_media).length,
  };

  const regTotalPages = Math.max(1, Math.ceil((regCount ?? 0) / PAGE_SIZE));
  const notifyTotalPages = Math.max(1, Math.ceil((notifyCount ?? 0) / PAGE_SIZE));

  const regFilterQs = { q: q || undefined, status: status !== "all" ? status : undefined };
  const notifyFilterQs = { nq: nq || undefined, nsource: nsource !== "all" ? nsource : undefined };

  const overview = (
    <>
      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Nevezések", value: totalRegistrations },
          { label: "Fizetve", value: totalPaid },
          {
            label: "Bevétel (fizetett)",
            value: paidTotalEur > 0 ? `${formatHUF(paidTotalHuf)} Ft + ${formatEUR(paidTotalEur)} €` : `${formatHUF(paidTotalHuf)} Ft`,
          },
          { label: "Notify feliratkozók", value: totalNotifyCount ?? 0 },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="flex flex-col gap-1 p-4">
              <span className="text-xs text-muted-foreground">{s.label}</span>
              <span className="text-xl font-bold">{s.value}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      <RegistrationFlowchart />
    </>
  );

  const registrationsTab = (
    <>
      <section className="mb-10">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">
            Nevezések ({regCount ?? 0})
          </h2>
          <div className="flex flex-wrap gap-4">
            <a
              href={`/api/admin/export/registrations${buildQuery(regFilterQs)}`}
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              CSV export
            </a>
            <a
              href="/api/admin/export/face-photos"
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Arcfotók ZIP export (Excire Photo)
            </a>
          </div>
        </div>

        <form className="mb-3 flex flex-wrap gap-2" action="/admin">
          <Input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Keresés: név, e-mail, klub…"
            className="max-w-xs"
          />
          <select
            name="status"
            defaultValue={status}
            className="h-12 rounded-lg border border-input bg-card px-3.5 text-sm text-foreground"
          >
            <option value="all">Minden státusz</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <Button type="submit" variant="secondary" size="sm">
            Szűrés
          </Button>
          {(q || status !== "all") && (
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin">Törlés</Link>
            </Button>
          )}
        </form>

        {/* Bounded height + its own scrollbars: the table's horizontal
            scrollbar sits right under the visible rows instead of after
            the full (up to 25-row) page, and the sticky header keeps the
            column labels in view while scrolling down. Columns are grouped
            (name+email+club+category+sex, the four lifts+total, status+fee,
            actions+photo) and long values are truncated with a title
            tooltip, so most screens — including a half-width browser
            window — show every column without needing to scroll sideways
            at all (D, 2026-11-16: had to scroll to the bottom of the page
            just to drag the table sideways). */}
        <Card className="overflow-hidden p-0">
          <div className="max-h-[70vh] overflow-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-border bg-card text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="p-2.5">Beérkezett</th>
                  <th className="p-2.5">Versenyző</th>
                  <th className="p-2.5">Nyitók (kg)</th>
                  <th className="p-2.5">Fizetés</th>
                  <th className="p-2.5">Műveletek</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-4 text-center text-muted-foreground">
                      Nincs a szűrésnek megfelelő nevezés.
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => {
                    const redirectTo = `/admin${buildQuery({ ...regFilterQs, page: page !== 1 ? String(page) : undefined })}`;
                    return (
                      <tr key={r.id}>
                        <td className="p-2.5 align-top whitespace-nowrap text-muted-foreground">
                          {fmtDateShort(r.created_at)}
                        </td>
                        <td className="p-2.5 align-top">
                          <div className="font-medium">
                            {r.last_name} {r.first_name}
                          </div>
                          <div className="max-w-[170px] truncate text-muted-foreground" title={r.email}>
                            {r.email}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {divisionLabel(r.division)} · {r.sex} · {r.club || "—"}
                          </div>
                        </td>
                        <td className="p-2.5 align-top whitespace-nowrap">
                          <div className="text-muted-foreground">Ts {fmtKg(r.bodyweight)}</div>
                          <div>
                            {fmtKg(r.opener_squat)} / {fmtKg(r.opener_bench)} / {fmtKg(r.opener_deadlift)}
                          </div>
                          <div className="font-medium">Σ {fmtKg(openerTotal(r))}</div>
                        </td>
                        <td className="p-2.5 align-top whitespace-nowrap">
                          <Badge variant={STATUS_BADGE_VARIANT[r.status] ?? "neutral"}>
                            {STATUS_LABELS[r.status] ?? r.status}
                          </Badge>
                          <div className="mt-1 text-muted-foreground">{formatAmount(r.total_fee, r.currency)}</div>
                        </td>
                        <td className="p-2.5 align-top">
                          <div className="flex flex-col items-start gap-1">
                            {r.status !== "paid" && (
                              <form action={updateRegistrationStatus}>
                                <input type="hidden" name="id" value={r.id} />
                                <input type="hidden" name="status" value="paid" />
                                <input type="hidden" name="redirectTo" value={redirectTo} />
                                <Button type="submit" variant="secondary" size="sm" className="h-7 px-2.5 text-xs">
                                  Fizetve
                                </Button>
                              </form>
                            )}
                            {r.status !== "cancelled" && (
                              <form action={updateRegistrationStatus}>
                                <input type="hidden" name="id" value={r.id} />
                                <input type="hidden" name="status" value="cancelled" />
                                <input type="hidden" name="redirectTo" value={redirectTo} />
                                <Button type="submit" variant="ghost" size="sm" className="h-7 px-2.5 text-xs">
                                  Lemondás
                                </Button>
                              </form>
                            )}
                            <form action={resendRegistrationEmail}>
                              <input type="hidden" name="id" value={r.id} />
                              <input type="hidden" name="redirectTo" value={redirectTo} />
                              <Button
                                type="submit"
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2.5 text-xs"
                                title="Visszaigazoló email újraküldése a jelenlegi státusz/nyelv/pénznem alapján"
                              >
                                Email újraküldése
                              </Button>
                            </form>
                            {r.status === "pending_payment" && (
                              <form action={sendPaymentReminderEmailAction}>
                                <input type="hidden" name="id" value={r.id} />
                                <input type="hidden" name="redirectTo" value={redirectTo} />
                                <Button
                                  type="submit"
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 px-2.5 text-xs"
                                  title="Fizetési emlékeztető küldése, benne egy linkkel, ami egyenesen egy friss Stripe fizetési oldalra visz"
                                >
                                  Fizetési emlékeztető
                                </Button>
                              </form>
                            )}
                            {r.face_photo_path && (
                              <a
                                href={`/api/admin/face-photo/${r.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                              >
                                Fotó megnézése
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {regTotalPages > 1 && (
          <div className="mt-3 flex items-center justify-center gap-3 text-sm">
            <Button asChild variant="secondary" size="sm" disabled={page <= 1}>
              <Link href={`/admin${buildQuery({ ...regFilterQs, page: page > 1 ? String(page - 1) : undefined })}`}>
                Előző
              </Link>
            </Button>
            <span className="text-muted-foreground">
              {page} / {regTotalPages}
            </span>
            <Button asChild variant="secondary" size="sm" disabled={page >= regTotalPages}>
              <Link href={`/admin${buildQuery({ ...regFilterQs, page: String(page + 1) })}`}>Következő</Link>
            </Button>
          </div>
        )}
      </section>
    </>
  );

  const notifyTab = (
    <>
      <section className="mb-10">
        {notifyResult && (
          <Alert variant={notifyResult.failed > 0 ? "destructive" : "success"} className="mb-3">
            {notifyResult.kind === "early"
              ? "Korai hozzáférés e-mail kiküldve"
              : "Nyilvános nyitás e-mail kiküldve"}
            : {notifyResult.sent} sikeres{notifyResult.failed > 0 ? `, ${notifyResult.failed} sikertelen` : ""}.
          </Alert>
        )}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Notify feliratkozók ({notifyCount ?? 0})</h2>
          <a
            href={`/api/admin/export/notify${buildQuery(notifyFilterQs)}`}
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            CSV export
          </a>
        </div>

        <div className="mb-3 flex flex-wrap gap-2">
          <form action={sendEarlyAccessNotificationsNow}>
            <Button type="submit" variant="secondary" size="sm">
              Korai hozzáférés e-mail kiküldése most
            </Button>
          </form>
          <form action={sendRegistrationOpenNotificationsNow}>
            <Button type="submit" variant="secondary" size="sm">
              Nyilvános nyitás e-mail kiküldése most
            </Button>
          </form>
        </div>

        <form className="mb-3 flex flex-wrap gap-2" action="/admin">
          {/* preserve the registrations filters as hidden fields so this form doesn't reset them */}
          {q && <input type="hidden" name="q" value={q} />}
          {status !== "all" && <input type="hidden" name="status" value={status} />}
          <Input type="search" name="nq" defaultValue={nq} placeholder="Keresés: e-mail…" className="max-w-xs" />
          <select
            name="nsource"
            defaultValue={nsource}
            className="h-12 rounded-lg border border-input bg-card px-3.5 text-sm text-foreground"
          >
            <option value="all">Minden forrás</option>
            {Object.entries(NOTIFY_SOURCE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <Button type="submit" variant="secondary" size="sm">
            Szűrés
          </Button>
          {(nq || nsource !== "all") && (
            <Button asChild variant="ghost" size="sm">
              <Link href={`/admin${buildQuery(regFilterQs)}`}>Törlés</Link>
            </Button>
          )}
        </form>

        <Card className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b border-border text-xs uppercase text-muted-foreground">
              <tr>
                <th className="p-3">Feliratkozott</th>
                <th className="p-3">E-mail</th>
                <th className="p-3">Nyelv</th>
                <th className="p-3">Forrás</th>
                <th className="p-3">Értesítve</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {notify.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-muted-foreground">
                    Nincs a szűrésnek megfelelő feliratkozó.
                  </td>
                </tr>
              ) : (
                notify.map((n) => (
                  <tr key={n.id}>
                    <td className="p-3 whitespace-nowrap text-muted-foreground">{fmtDate(n.created_at)}</td>
                    <td className="p-3">{n.email}</td>
                    <td className="p-3 uppercase">{n.locale}</td>
                    <td className="p-3 text-muted-foreground">{NOTIFY_SOURCE_LABELS[n.source] ?? n.source}</td>
                    <td className="p-3 text-muted-foreground">{fmtDate(n.notified_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card>

        {notifyTotalPages > 1 && (
          <div className="mt-3 flex items-center justify-center gap-3 text-sm">
            <Button asChild variant="secondary" size="sm" disabled={npage <= 1}>
              <Link
                href={`/admin${buildQuery({ ...notifyFilterQs, npage: npage > 1 ? String(npage - 1) : undefined })}`}
              >
                Előző
              </Link>
            </Button>
            <span className="text-muted-foreground">
              {npage} / {notifyTotalPages}
            </span>
            <Button asChild variant="secondary" size="sm" disabled={npage >= notifyTotalPages}>
              <Link href={`/admin${buildQuery({ ...notifyFilterQs, npage: String(npage + 1) })}`}>Következő</Link>
            </Button>
          </div>
        )}
      </section>
    </>
  );

  const testTab = (
    <AdminTestTab registrations={testRegistrations ?? []} priorYearSample={priorYearSample ?? null} />
  );

  const privacyRowsByLocale = new Map((privacyNoticeRows ?? []).map((r) => [r.locale, r]));
  const privacyRows: PrivacyNoticeRow[] = (["hu", "en"] as PrivacyLocale[]).map(
    (locale) =>
      privacyRowsByLocale.get(locale) ?? {
        locale,
        draft_text: DEFAULT_PRIVACY_NOTICE[locale],
        note: null,
        updated_by: null,
        updated_at: new Date().toISOString(),
        published_text: null,
        published_by: null,
        published_at: null,
      }
  );
  const privacyTab = <PrivacyNoticeAdmin rows={privacyRows} />;

  const shirtsTab = (
    <ShirtDistributionAdmin
      initial={shirtDistribution ?? { updatedAt: new Date().toISOString(), total: 0, ferfi: 0, noi: 0, bySize: [], people: [] }}
    />
  );

  const budgetTab = (
    <BudgetAdmin
      lines={budgetLines ?? []}
      assumptions={
        budgetAssumptions ?? {
          eur_huf_rate: 363.7,
          spectator_revenue_huf: 0,
          stripe_fee_percent: 2.5,
          event_days: 2,
        }
      }
      paidTotalHuf={paidTotalHuf}
      paidTotalEur={paidTotalEur}
      packageBreakdown={packageBreakdown}
    />
  );

  const feedbackTab = (
    <section>
      <FeedbackAnalysis sbdNext1Rows={sbdNext1Feedback} newsletterCount={(feedbackSignups ?? []).length} />

      <h2 className="mb-3 text-lg font-semibold">Összes válasz ({unifiedFeedback.length})</h2>
      <p className="mb-3 text-sm text-muted-foreground">
        A hírlevél-feliratkozók válasza (SBD Next 2) és az SBD Next 1 szervezői visszajelzés-űrlapjának importált
        válaszai együtt, forrás szerint jelölve.
      </p>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="border-b border-border text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Beérkezett</th>
              <th className="p-3">Forrás</th>
              <th className="p-3">Név / e-mail</th>
              <th className="p-3">NPS</th>
              <th className="p-3">Visszajelzés</th>
              <th className="p-3">Idézhető</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {unifiedFeedback.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-4 text-center text-muted-foreground">
                  Még nem érkezett visszajelzés.
                </td>
              </tr>
            ) : (
              unifiedFeedback.map((f) => (
                <tr key={`${f.source}-${f.id}`}>
                  <td className="p-3 whitespace-nowrap text-muted-foreground">{fmtDate(f.submittedAt)}</td>
                  <td className="p-3 whitespace-nowrap text-muted-foreground">
                    {FEEDBACK_SOURCE_LABELS[f.source] ?? f.source}
                  </td>
                  <td className="p-3">{f.name || f.email || "—"}</td>
                  <td className="p-3">{f.nps ?? "—"}</td>
                  <td className="p-3 whitespace-pre-wrap text-muted-foreground">{f.text || "—"}</td>
                  <td className="p-3">{f.allowQuote === null ? "—" : f.allowQuote ? "Igen" : "Nem"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>
    </section>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">SBD Next — Admin</h1>
          <p className="text-sm text-muted-foreground">Bejelentkezve: {user?.email}</p>
        </div>
        <div className="flex items-center gap-3">
          <Button asChild variant="secondary" size="sm"><Link href="/admin/volunteers">Önkéntesek</Link></Button>
          <LogoutButton />
        </div>
      </div>

      <AdminTabs
        overview={overview}
        registrations={registrationsTab}
        notifySignups={notifyTab}
        feedback={feedbackTab}
        weightClassStats={<WeightClassStats rows={priorYearRows ?? []} />}
        results={<ResultsAdmin />}
        testRegistration={testTab}
        privacyNotice={privacyTab}
        shirts={shirtsTab}
        budget={budgetTab}
      />
    </div>
  );
}
