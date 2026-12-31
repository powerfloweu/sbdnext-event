// Költségvetés tab a /admin-on — D 2026-12-31-i kérésére ("tedd fel az
// egészet az adminra"): a tavalyi (2026, SBD Next I) "költségterv" Excel
// tételei D-vel szerkeszthető idei (2027) tervvel, élő bevétellel a
// registrations táblából. A 2026-os oszlop a terv, amit D feltöltött, NEM
// egy lezárt, auditált tényadat — a fájl neve is "költségterv", sosem
// mondja magáról, hogy végleges. Lásd app/admin/actions.ts
// (updateBudgetLine/updateBudgetAssumptions) + supabase migráció 0014.

import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatHUF } from "@/lib/format";
import { updateBudgetAssumptions } from "@/app/admin/actions";
import { BudgetScenario } from "@/components/admin/budget-scenario";
import { BudgetLinesTable } from "@/components/admin/budget-lines-table";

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

function huf(n: number): string {
  return `${formatHUF(Math.round(n))} Ft`;
}

export function BudgetAdmin({
  lines,
  assumptions,
  paidTotalHuf,
  paidTotalEur,
}: {
  lines: BudgetLineRow[];
  assumptions: BudgetAssumptionsRow;
  paidTotalHuf: number;
  paidTotalEur: number;
}) {
  // Media plus (actually 2026 income, not a cost line) and Fizetetlen (only
  // a balance-line deduction, not a cost) are kept as informational rows
  // but never counted as cost — see supabase migration 0015.
  const costLines = lines.filter((l) => !l.exclude_from_totals);
  const totals2026 = costLines.reduce((sum, l) => sum + l.amount_2026, 0);
  const totals2027All = costLines.reduce((sum, l) => sum + l.amount_2027, 0);
  const totals2027NeededNow = costLines
    .filter((l) => !l.is_one_time)
    .reduce((sum, l) => sum + l.amount_2027, 0);
  const oneTimeSaved2026 = costLines
    .filter((l) => l.is_one_time)
    .reduce((sum, l) => sum + l.amount_2026, 0);

  const grossRevenueHuf = paidTotalHuf + paidTotalEur * assumptions.eur_huf_rate;
  const netRevenueHuf = grossRevenueHuf * (1 - assumptions.stripe_fee_percent / 100);
  const totalRevenueHuf = netRevenueHuf + assumptions.spectator_revenue_huf;
  const balance2027 = totalRevenueHuf - totals2027NeededNow;

  return (
    <section className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">
        A 2026-os oszlop a D által feltöltött tavalyi &quot;költségterv&quot; Excelből jött — ez egy terv, nem egy
        lezárt végelszámolás, úgyhogy csak tájékoztató jellegű. A 2027-es oszlop szabadon szerkeszthető; az
        &quot;egyszeri tétel&quot; jelölésű sorokat (pl. pólódesign, háttérfal tervezés) a rendszer kihagyja az idei
        szükséges költségből, mert tavaly már kifizettük és nem kell újra megcsináltatni.
      </p>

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

          <form action={updateBudgetAssumptions} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              EUR/HUF árfolyam (becslés)
              <Input name="eurHufRate" type="number" step="0.01" defaultValue={assumptions.eur_huf_rate} />
            </label>
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              Stripe díj (%, becslés)
              <Input name="stripeFeePercent" type="number" step="0.01" defaultValue={assumptions.stripe_fee_percent} />
            </label>
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              Becsült nézői bevétel (Ft)
              <Input name="spectatorRevenueHuf" type="number" step="1000" defaultValue={assumptions.spectator_revenue_huf} />
            </label>
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              Esemény hossza (nap, 2027 terv alapja)
              <select
                name="eventDays"
                defaultValue={String(assumptions.event_days)}
                className="h-12 rounded-lg border border-input bg-card px-3.5 text-sm text-foreground"
              >
                <option value="2">2 nap</option>
                <option value="1">1 nap</option>
              </select>
            </label>
            <div className="col-span-2 sm:col-span-4">
              <Button type="submit" variant="secondary" size="sm">
                Feltételezések mentése
              </Button>
            </div>
          </form>

          <p className="text-xs text-muted-foreground">
            Az EUR/HUF árfolyam és a Stripe díj % itt csak becslés — a pontos Stripe-díjat a Stripe dashboardon
            lehet ellenőrizni. A nézői bevétel nem a Supabase-ből jön (nincs online jegyértékesítés), hanem a Te
            becslésed.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-4 p-6">
          <h3 className="text-lg font-semibold">Kiadások</h3>
          <BudgetLinesTable lines={lines} />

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
            (be nem folyt nevezési díj) — ez a fenti kiadások közt, az &quot;Egyéb&quot; szekcióban külön sorként
            szerepel, tehát benne van a fenti összegekben is.
          </p>
          <BudgetScenario lines={lines} assumptions={assumptions} totalRevenueHuf={totalRevenueHuf} />
        </CardContent>
      </Card>
    </section>
  );
}
