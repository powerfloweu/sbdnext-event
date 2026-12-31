// Költségvetés tab a /admin-on — D 2026-12-31-i kérésére ("tedd fel az
// egészet az adminra"): a tavalyi (2026, SBD Next I) "költségterv" Excel
// tételei D-vel szerkeszthető idei (2027) tervvel, élő bevétellel a
// registrations táblából. A 2026-os oszlop a terv, amit D feltöltött, NEM
// egy lezárt, auditált tényadat — a fájl neve is "költségterv", sosem
// mondja magáról, hogy végleges. Lásd app/admin/actions.ts
// (updateBudgetLine/updateBudgetAssumptions) + supabase migráció 0014.

import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatHUF } from "@/lib/format";
import { updateBudgetLine, updateBudgetAssumptions } from "@/app/admin/actions";
import { BudgetScenario } from "@/components/admin/budget-scenario";

export interface BudgetLineRow {
  id: string;
  section: string;
  category: string;
  note: string | null;
  amount_2026: number;
  amount_2027: number;
  is_one_time: boolean;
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

function groupBySection(lines: BudgetLineRow[]): Map<string, BudgetLineRow[]> {
  const map = new Map<string, BudgetLineRow[]>();
  for (const line of lines) {
    const list = map.get(line.section) ?? [];
    list.push(line);
    map.set(line.section, list);
  }
  return map;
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
  const totals2026 = lines.reduce((sum, l) => sum + l.amount_2026, 0);
  const totals2027All = lines.reduce((sum, l) => sum + l.amount_2027, 0);
  const totals2027NeededNow = lines
    .filter((l) => !l.is_one_time)
    .reduce((sum, l) => sum + l.amount_2027, 0);
  const oneTimeSaved2026 = lines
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
          {Array.from(groupBySection(lines)).map(([section, sectionLines]) => (
            <div key={section} className="flex flex-col gap-2">
              <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{section}</h4>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="text-xs text-muted-foreground">
                    <tr>
                      <th className="p-1.5">Tétel</th>
                      <th className="p-1.5">2026 (terv)</th>
                      <th className="p-1.5">2027 (terv)</th>
                      <th className="p-1.5">Egyszeri?</th>
                      <th className="p-1.5" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {sectionLines.map((line) => (
                      <tr key={line.id}>
                        <td className="p-1.5 align-top">
                          <div className="font-medium">{line.category}</div>
                          {line.note && <div className="mt-0.5 text-xs text-muted-foreground">{line.note}</div>}
                          {line.scales_with_days && (
                            <Badge variant="outline" className="mt-1">
                              nap-arányos
                            </Badge>
                          )}
                        </td>
                        <td className="p-1.5 align-top tabular-nums text-muted-foreground">
                          {huf(line.amount_2026)}
                        </td>
                        <td className="p-1.5 align-top" colSpan={3}>
                          <form action={updateBudgetLine} className="flex flex-wrap items-center gap-2">
                            <input type="hidden" name="id" value={line.id} />
                            <Input
                              name="amount2027"
                              type="number"
                              step="1000"
                              defaultValue={line.amount_2027}
                              className="w-32"
                            />
                            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Checkbox name="isOneTime" defaultChecked={line.is_one_time} />
                              egyszeri, nem kell újra
                            </label>
                            <Button type="submit" variant="ghost" size="sm">
                              Mentés
                            </Button>
                          </form>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}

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
