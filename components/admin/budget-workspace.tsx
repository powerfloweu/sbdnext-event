"use client";

// Teljesen kliensoldali, élőben újraszámoló Költségvetés munkaterület — D
// 2026-12-31-i kérésére ("told ki, számoljon automatikusan ha bármit
// átírunk"): minden mező (2027 összeg, egyszeri jelölő, feltételezések,
// 1/2 nap) a helyi state-et azonnal frissíti (ezért minden összeg/egyenleg
// újraszámolódik mentés gomb nélkül is), a mentés pedig a háttérben,
// automatikusan történik (checkbox/select azonnal, szöveges mező rövid
// debounce-szal), kis "Mentve"/"Hiba" jelzéssel soronként.
//
// A szűrő csak megjelenítést szűr — a végső összegek/egyenleg mindig MINDEN
// sort számolnak, hogy a szűrés ne tudjon szebb képet mutatni a valóságnál.

import { useEffect, useMemo, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { formatHUF } from "@/lib/format";
import { updateBudgetAssumptions, updateBudgetLine } from "@/app/admin/actions";

export interface BudgetLineRow {
  id: string;
  section: string;
  category: string;
  note: string | null;
  amount_2026: number;
  amount_2027: number;
  is_one_time: boolean;
  exclude_from_totals: boolean;
  scales_with_days: boolean;
}

export interface BudgetAssumptionsRow {
  eur_huf_rate: number;
  spectator_revenue_huf: number;
  stripe_fee_percent: number;
  event_days: number;
}

export interface PackageBreakdown {
  basic: number;
  shirt: number;
  premium: number;
  shirtPremium: number;
}

type SaveStatus = "idle" | "saving" | "saved" | "error";

function huf(n: number): string {
  return `${formatHUF(Math.round(n))} Ft`;
}

function parseHuf(raw: string): number {
  const n = Math.round(Number(raw.replace(/\s/g, "").replace(",", ".")));
  return Number.isFinite(n) ? n : 0;
}

// D (2026-12-31) reported in a real admin-login test that the save status
// was easy to miss (plain small text, at the end of a wrapping row) - this
// renders a visible badge, reserving its own space so the row doesn't jump,
// and keeps the error state visible until a save actually succeeds.
function StatusTag({ status }: { status: SaveStatus | undefined }) {
  if (status === "saving") {
    return <Badge variant="outline">Mentés…</Badge>;
  }
  if (status === "saved") {
    return (
      <Badge variant="outline" className="border-green-600 bg-green-600/10 text-green-700">
        ✓ Mentve
      </Badge>
    );
  }
  if (status === "error") {
    return (
      <Badge variant="outline" className="border-destructive bg-destructive/10 text-destructive">
        Hiba, nem mentődött
      </Badge>
    );
  }
  return <span className="inline-block h-[22px]" aria-hidden />;
}

const DEBOUNCE_MS = 700;
const SAVED_TAG_MS = 3000;

export function BudgetWorkspace({
  initialLines,
  initialAssumptions,
  paidTotalHuf,
  paidTotalEur,
  packageBreakdown,
}: {
  initialLines: BudgetLineRow[];
  initialAssumptions: BudgetAssumptionsRow;
  paidTotalHuf: number;
  paidTotalEur: number;
  packageBreakdown: PackageBreakdown;
}) {
  const [lines, setLines] = useState<BudgetLineRow[]>(initialLines);
  const [assumptions, setAssumptions] = useState<BudgetAssumptionsRow>(initialAssumptions);
  const [lineStatus, setLineStatus] = useState<Record<string, SaveStatus>>({});
  const [assumptionsStatus, setAssumptionsStatus] = useState<SaveStatus>("idle");
  const [sectionFilter, setSectionFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "one_time" | "recurring">("all");
  const [scenarioDays, setScenarioDays] = useState<number>(initialAssumptions.event_days);

  const debounceTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const savedTagTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    const timers = debounceTimers.current;
    const tags = savedTagTimers.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
      Object.values(tags).forEach(clearTimeout);
    };
  }, []);

  function flashSaved(key: string, setFn: (s: SaveStatus) => void) {
    clearTimeout(savedTagTimers.current[key]);
    savedTagTimers.current[key] = setTimeout(() => setFn("idle"), SAVED_TAG_MS);
  }

  async function saveLine(line: BudgetLineRow) {
    setLineStatus((prev) => ({ ...prev, [line.id]: "saving" }));
    const fd = new FormData();
    fd.set("id", line.id);
    fd.set("amount2027", String(line.amount_2027));
    if (line.is_one_time) fd.set("isOneTime", "on");
    try {
      await updateBudgetLine(fd);
      setLineStatus((prev) => ({ ...prev, [line.id]: "saved" }));
      flashSaved(line.id, (s) => setLineStatus((prev) => ({ ...prev, [line.id]: s })));
    } catch {
      setLineStatus((prev) => ({ ...prev, [line.id]: "error" }));
    }
  }

  async function saveAssumptions(next: BudgetAssumptionsRow) {
    setAssumptionsStatus("saving");
    const fd = new FormData();
    fd.set("eurHufRate", String(next.eur_huf_rate));
    fd.set("stripeFeePercent", String(next.stripe_fee_percent));
    fd.set("spectatorRevenueHuf", String(next.spectator_revenue_huf));
    fd.set("eventDays", String(next.event_days));
    try {
      await updateBudgetAssumptions(fd);
      setAssumptionsStatus("saved");
      flashSaved("assumptions", setAssumptionsStatus);
    } catch {
      setAssumptionsStatus("error");
    }
  }

  function updateLineAmount(id: string, raw: string) {
    const amount = parseHuf(raw);
    setLines((prev) => {
      const next = prev.map((l) => (l.id === id ? { ...l, amount_2027: amount } : l));
      clearTimeout(debounceTimers.current[id]);
      debounceTimers.current[id] = setTimeout(() => {
        const line = next.find((l) => l.id === id);
        if (line) void saveLine(line);
      }, DEBOUNCE_MS);
      return next;
    });
  }

  function updateLineOneTime(id: string, checked: boolean) {
    setLines((prev) => {
      const next = prev.map((l) => (l.id === id ? { ...l, is_one_time: checked } : l));
      const line = next.find((l) => l.id === id);
      if (line) void saveLine(line);
      return next;
    });
  }

  function updateAssumptionDebounced(patch: Partial<BudgetAssumptionsRow>) {
    setAssumptions((prev) => {
      const next = { ...prev, ...patch };
      clearTimeout(debounceTimers.current.assumptions);
      debounceTimers.current.assumptions = setTimeout(() => void saveAssumptions(next), DEBOUNCE_MS);
      return next;
    });
  }

  function updateAssumptionImmediate(patch: Partial<BudgetAssumptionsRow>) {
    setAssumptions((prev) => {
      const next = { ...prev, ...patch };
      void saveAssumptions(next);
      return next;
    });
  }

  // Media plus (ami valójában 2026-os bevétel, nem kiadás) és Fizetetlen
  // (csak az egyenleg-sor levonása, nem kiadás) sosem számít bele — lásd
  // supabase migráció 0015.
  const costLines = lines.filter((l) => !l.exclude_from_totals);
  const totals2026 = costLines.reduce((sum, l) => sum + l.amount_2026, 0);
  const totals2027All = costLines.reduce((sum, l) => sum + l.amount_2027, 0);
  const totals2027NeededNow = costLines.filter((l) => !l.is_one_time).reduce((sum, l) => sum + l.amount_2027, 0);
  const oneTimeSaved2026 = costLines.filter((l) => l.is_one_time).reduce((sum, l) => sum + l.amount_2026, 0);

  const grossRevenueHuf = paidTotalHuf + paidTotalEur * assumptions.eur_huf_rate;
  const netRevenueHuf = grossRevenueHuf * (1 - assumptions.stripe_fee_percent / 100);
  const totalRevenueHuf = netRevenueHuf + assumptions.spectator_revenue_huf;
  const balance2027 = totalRevenueHuf - totals2027NeededNow;

  const scenarioCost = costLines
    .filter((l) => !l.is_one_time)
    .reduce((sum, l) => {
      if (l.scales_with_days) {
        return sum + (l.amount_2027 / assumptions.event_days) * scenarioDays;
      }
      return sum + l.amount_2027;
    }, 0);
  const scenarioBalance = totalRevenueHuf - scenarioCost;

  const sections = useMemo(() => Array.from(new Set(lines.map((l) => l.section))), [lines]);
  const filteredLines = lines.filter((l) => {
    if (sectionFilter !== "all" && l.section !== sectionFilter) return false;
    if (typeFilter === "one_time" && !l.is_one_time) return false;
    if (typeFilter === "recurring" && l.is_one_time) return false;
    return true;
  });
  const filteredSubtotal2027 = filteredLines
    .filter((l) => !l.exclude_from_totals)
    .reduce((sum, l) => sum + l.amount_2027, 0);

  const grouped = new Map<string, BudgetLineRow[]>();
  for (const line of filteredLines) {
    const arr = grouped.get(line.section) ?? [];
    arr.push(line);
    grouped.set(line.section, arr);
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent className="flex flex-col gap-4 p-6">
          <h3 className="text-lg font-semibold">Bevétel (élő adat + feltételezések)</h3>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
            <div>
              <div className="text-muted-foreground">Befolyt nevezési díj (HUF)</div>
              <div className="font-medium tabular-nums">{huf(paidTotalHuf)}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Befolyt nevezési díj (EUR)</div>
              <div className="font-medium tabular-nums">{paidTotalEur} €</div>
            </div>
            <div>
              <div className="text-muted-foreground">Bruttó összesen (HUF-ra váltva)</div>
              <div className="font-medium tabular-nums">{huf(grossRevenueHuf)}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Nettó (Stripe díj levonva)</div>
              <div className="font-medium tabular-nums">{huf(netRevenueHuf)}</div>
            </div>
          </div>

          <div className="flex flex-col gap-1 border-t border-border pt-3">
            <h4 className="text-sm font-semibold text-muted-foreground">Alap / póló / prémium média arány</h4>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
              <div>
                <div className="text-muted-foreground">Alap (póló és prémium média nélkül)</div>
                <div className="font-medium tabular-nums">{packageBreakdown.basic} fő</div>
              </div>
              <div>
                <div className="text-muted-foreground">Pólóval</div>
                <div className="font-medium tabular-nums">{packageBreakdown.shirt} fő</div>
              </div>
              <div>
                <div className="text-muted-foreground">Prémium médiával</div>
                <div className="font-medium tabular-nums">{packageBreakdown.premium} fő</div>
              </div>
              <div>
                <div className="text-muted-foreground">Pólóval és prémium médiával</div>
                <div className="font-medium tabular-nums">{packageBreakdown.shirtPremium} fő</div>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Összesen {packageBreakdown.shirt + packageBreakdown.shirtPremium} fő kért pólót és{" "}
              {packageBreakdown.premium + packageBreakdown.shirtPremium} fő prémium médiát, a fizetett nevezők közül
              (preview-tesztek nélkül). Csak megjelenítés, nem szerkeszthető.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              EUR/HUF árfolyam (becslés)
              <Input
                type="number"
                step="0.01"
                value={assumptions.eur_huf_rate}
                onChange={(e) => updateAssumptionDebounced({ eur_huf_rate: Number(e.target.value) || 0 })}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              Stripe díj (%, becslés)
              <Input
                type="number"
                step="0.01"
                value={assumptions.stripe_fee_percent}
                onChange={(e) => updateAssumptionDebounced({ stripe_fee_percent: Number(e.target.value) || 0 })}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              Becsült nézői bevétel (Ft)
              <Input
                type="number"
                step="1000"
                value={assumptions.spectator_revenue_huf}
                onChange={(e) => updateAssumptionDebounced({ spectator_revenue_huf: parseHuf(e.target.value) })}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              Esemény hossza (nap, 2027 terv alapja)
              <select
                value={String(assumptions.event_days)}
                onChange={(e) => updateAssumptionImmediate({ event_days: e.target.value === "1" ? 1 : 2 })}
                className="h-12 rounded-lg border border-input bg-card px-3.5 text-sm text-foreground"
              >
                <option value="2">2 nap</option>
                <option value="1">1 nap</option>
              </select>
            </label>
            <div className="col-span-2 sm:col-span-4">
              <StatusTag status={assumptionsStatus} />
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Minden mező szerkesztése azonnal frissíti a fenti és a lenti összegeket is, és a háttérben
            automatikusan el is mentődik — nincs külön mentés gomb. Az EUR/HUF árfolyam és a Stripe díj % itt csak
            becslés — a pontos Stripe-díjat a Stripe dashboardon lehet ellenőrizni. A nézői bevétel nem a
            Supabase-ből jön (nincs online jegyértékesítés), hanem a Te becslésed.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-4 p-6">
          <h3 className="text-lg font-semibold">Kiadások</h3>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              Szekció
              <select
                value={sectionFilter}
                onChange={(e) => setSectionFilter(e.target.value)}
                className="h-10 rounded-lg border border-input bg-card px-3 text-sm text-foreground"
              >
                <option value="all">Összes szekció</option>
                {sections.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              Típus
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
                className="h-10 rounded-lg border border-input bg-card px-3 text-sm text-foreground"
              >
                <option value="all">Összes tétel</option>
                <option value="recurring">Visszatérő (idén is kell)</option>
                <option value="one_time">Egyszeri (nem kell újra)</option>
              </select>
            </label>
            {(sectionFilter !== "all" || typeFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSectionFilter("all");
                  setTypeFilter("all");
                }}
                className="h-10 self-end rounded-lg border border-input px-3 text-sm text-muted-foreground hover:bg-accent"
              >
                Szűrés törlése
              </button>
            )}
            {(sectionFilter !== "all" || typeFilter !== "all") && (
              <div className="self-end text-xs text-muted-foreground">
                Szűrt részösszeg (2027): <span className="font-medium tabular-nums">{huf(filteredSubtotal2027)}</span>{" "}
                — csak tájékoztató, a lenti végösszeg mindig minden tételt számolja.
              </div>
            )}
          </div>

          {filteredLines.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nincs a szűrésnek megfelelő tétel.</p>
          ) : (
            Array.from(grouped.entries()).map(([section, sectionLines]) => (
              <div key={section} className="flex flex-col gap-2">
                <h4 className="text-sm font-semibold text-muted-foreground">{section}</h4>
                <div className="flex flex-col gap-2">
                  {sectionLines.map((line) => (
                    <div
                      key={line.id}
                      className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3 text-sm"
                    >
                      <div className="min-w-[160px] flex-1">
                        <div className="font-medium">{line.category}</div>
                        {line.note && <div className="text-xs text-muted-foreground">{line.note}</div>}
                        <div className="mt-1 flex flex-wrap gap-1">
                          {line.scales_with_days && (
                            <Badge variant="outline">nap-arányos</Badge>
                          )}
                          {line.exclude_from_totals && (
                            <Badge variant="outline">nem kiadás, kimarad az összegekből</Badge>
                          )}
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        2026: <span className="tabular-nums">{huf(line.amount_2026)}</span>
                      </div>
                      <div className="flex items-end gap-2">
                        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                          2027
                          <Input
                            type="number"
                            step="1"
                            className="w-32"
                            value={line.amount_2027}
                            onChange={(e) => updateLineAmount(line.id, e.target.value)}
                          />
                        </label>
                        <StatusTag status={lineStatus[line.id]} />
                      </div>
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Checkbox
                          checked={line.is_one_time}
                          onCheckedChange={(checked) => updateLineOneTime(line.id, checked === true)}
                        />
                        Egyszeri tétel
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}

          <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-2 border-t border-border pt-4 text-sm sm:grid-cols-4">
            <div>
              <div className="text-muted-foreground">2026 teljes költség (terv)</div>
              <div className="font-medium tabular-nums">{huf(totals2026)}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Egyszeri tételek, nem kellenek újra</div>
              <div className="font-medium tabular-nums">{huf(oneTimeSaved2026)}</div>
            </div>
            <div>
              <div className="text-muted-foreground">2027 teljes terv (minden sor)</div>
              <div className="font-medium tabular-nums">{huf(totals2027All)}</div>
            </div>
            <div>
              <div className="text-muted-foreground">2027 szükséges (egyszeriek nélkül)</div>
              <div className="font-medium tabular-nums">{huf(totals2027NeededNow)}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-3 p-6">
          <h3 className="text-lg font-semibold">Egyenleg</h3>
          <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
            <div>
              <div className="text-muted-foreground">Teljes bevétel (nettó + nézői)</div>
              <div className="font-medium tabular-nums">{huf(totalRevenueHuf)}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Idén szükséges kiadás (egyszeriek nélkül)</div>
              <div className="font-medium tabular-nums">{huf(totals2027NeededNow)}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Egyenleg</div>
              <div className={`font-semibold tabular-nums ${balance2027 >= 0 ? "text-green-600" : "text-destructive"}`}>
                {balance2027 >= 0 ? "+" : ""}
                {huf(balance2027)}
              </div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            A 2026-os −1 804 750 Ft szaldó (az Excelben) tartalmaz egy 200 000 Ft-os &quot;fizetetlen&quot; tételt is
            (be nem folyt nevezési díj) — ez a kiadások közt, az &quot;Egyéb&quot; szekcióban külön sorként szerepel,
            de nem számít bele a fenti összegekbe, mert nem idei kiadás.
          </p>

          <div className="mt-2 flex flex-col gap-2 border-t border-border pt-4">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Mi lenne, ha a verseny:</span>
              <button
                type="button"
                onClick={() => setScenarioDays(2)}
                className={`rounded-lg border px-3 py-1 text-sm ${
                  scenarioDays === 2 ? "border-primary bg-primary/10 text-primary" : "border-input text-muted-foreground"
                }`}
              >
                2 nap
              </button>
              <button
                type="button"
                onClick={() => setScenarioDays(1)}
                className={`rounded-lg border px-3 py-1 text-sm ${
                  scenarioDays === 1 ? "border-primary bg-primary/10 text-primary" : "border-input text-muted-foreground"
                }`}
              >
                1 nap
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              Ez csak egy előnézet, nem ment semmit — a nap-arányos tételeket (takarítás, rezsi, fénytechnika, kaja)
              arányosan átszámolja.
            </p>
            <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
              <div>
                <div className="text-muted-foreground">Kiadás {scenarioDays} napra</div>
                <div className="font-medium tabular-nums">{huf(scenarioCost)}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Egyenleg {scenarioDays} napra</div>
                <div
                  className={`font-semibold tabular-nums ${
                    scenarioBalance >= 0 ? "text-green-600" : "text-destructive"
                  }`}
                >
                  {scenarioBalance >= 0 ? "+" : ""}
                  {huf(scenarioBalance)}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
