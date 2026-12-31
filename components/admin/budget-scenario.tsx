"use client";

// Live "mi lenne, ha 1 napos lenne a verseny" szcenárió a Költségvetés
// tabon — D 2026-12-31: kevesebb nevező esetén rövidebb (akár 1 napos)
// esemény is szóba jöhet. Csak a megjelenítést számolja újra a böngészőben,
// semmit nem ment el — a mentett 2027-es terv mindig a (feltételezett)
// 2 napos változat marad, amíg admin át nem írja a konkrét sorokat.

import { useState } from "react";

import { formatHUF } from "@/lib/format";
import type { BudgetAssumptionsRow, BudgetLineRow } from "@/components/admin/budget-admin";

function huf(n: number): string {
  return `${formatHUF(Math.round(n))} Ft`;
}

export function BudgetScenario({
  lines,
  assumptions,
  totalRevenueHuf,
}: {
  lines: BudgetLineRow[];
  assumptions: BudgetAssumptionsRow;
  totalRevenueHuf: number;
}) {
  const [days, setDays] = useState(assumptions.event_days);

  const scenarioCost = lines
    .filter((l) => !l.is_one_time && !l.exclude_from_totals)
    .reduce((sum, l) => {
      if (l.scales_with_days && assumptions.event_days > 0) {
        return sum + (l.amount_2027 / assumptions.event_days) * days;
      }
      return sum + l.amount_2027;
    }, 0);
  const scenarioBalance = totalRevenueHuf - scenarioCost;

  return (
    <div className="mt-2 flex flex-col gap-2 rounded-lg border border-dashed border-border p-4">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-muted-foreground">Szcenárió — esemény hossza:</span>
        {[2, 1].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDays(d)}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              days === d ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            }`}
          >
            {d} nap
          </button>
        ))}
        <span className="text-xs text-muted-foreground">
          (a mentett 2027-es terv a {assumptions.event_days} napos alapot tartalmazza — ez a gomb csak előnézet, nem
          ment semmit)
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-2">
        <div>
          <div className="text-muted-foreground">Becsült kiadás {days} napra</div>
          <div className="font-medium tabular-nums">{huf(scenarioCost)}</div>
        </div>
        <div>
          <div className="text-muted-foreground">Egyenleg {days} napra</div>
          <div className={`font-semibold tabular-nums ${scenarioBalance >= 0 ? "text-green-600" : "text-destructive"}`}>
            {scenarioBalance >= 0 ? "+" : ""}
            {huf(scenarioBalance)}
          </div>
        </div>
      </div>
    </div>
  );
}
