"use client";

// Szűrhető kiadás-tábla a Költségvetés tabon — D 2026-12-31: "hogy lehet
// tételeket szűrni". Szekció (pl. "Pólók", "Látvány és streaming") és
// egyszeri/visszatérő szerint szűr, a táblázat alatti részösszeg követi a
// szűrést — de a lap alján lévő teljes Egyenleg (components/admin/budget-
// admin.tsx) MINDIG az összes sort veszi figyelembe, hogy egy szűrés ne
// tudja jobbnak mutatni a helyzetet, mint amilyen valójában.

import { useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatHUF } from "@/lib/format";
import { updateBudgetLine } from "@/app/admin/actions";
import type { BudgetLineRow } from "@/components/admin/budget-admin";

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

type TypeFilter = "all" | "one_time" | "recurring";

export function BudgetLinesTable({ lines }: { lines: BudgetLineRow[] }) {
  const sections = useMemo(() => Array.from(new Set(lines.map((l) => l.section))), [lines]);
  const [sectionFilter, setSectionFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");

  const filtered = lines.filter((l) => {
    if (sectionFilter !== "all" && l.section !== sectionFilter) return false;
    if (typeFilter === "one_time" && !l.is_one_time) return false;
    if (typeFilter === "recurring" && l.is_one_time) return false;
    return true;
  });

  // Csak tájékoztató jellegű részösszeg a szűrt sorokra — a kiadás-kártya
  // alján lévő "2027 szükséges" és az Egyenleg kártya mindig a teljes
  // (szűretlen) listából számol, lásd budget-admin.tsx.
  const filteredSubtotal2027 = filtered
    .filter((l) => !l.exclude_from_totals)
    .reduce((sum, l) => sum + l.amount_2027, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-xs text-muted-foreground">Szűrés:</span>
        <select
          value={sectionFilter}
          onChange={(e) => setSectionFilter(e.target.value)}
          className="h-9 rounded-lg border border-input bg-card px-2.5 text-sm text-foreground"
        >
          <option value="all">Minden szekció</option>
          {sections.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
          className="h-9 rounded-lg border border-input bg-card px-2.5 text-sm text-foreground"
        >
          <option value="all">Egyszeri és visszatérő is</option>
          <option value="recurring">Csak visszatérő</option>
          <option value="one_time">Csak egyszeri</option>
        </select>
        {(sectionFilter !== "all" || typeFilter !== "all") && (
          <Button type="button" variant="ghost" size="sm" onClick={() => { setSectionFilter("all"); setTypeFilter("all"); }}>
            Szűrés törlése
          </Button>
        )}
        <span className="ml-auto text-xs text-muted-foreground">
          Szűrt részösszeg (2027): <span className="font-medium text-foreground">{huf(filteredSubtotal2027)}</span>
          {" — "}a teljes egyenleg lent mindig minden tételt számol.
        </span>
      </div>

      {Array.from(groupBySection(filtered)).map(([section, sectionLines]) => (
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
                      {line.exclude_from_totals && (
                        <Badge variant="outline" className="mt-1">
                          nem kiadás, kimarad az összegekből
                        </Badge>
                      )}
                    </td>
                    <td className="p-1.5 align-top tabular-nums text-muted-foreground">{huf(line.amount_2026)}</td>
                    <td className="p-1.5 align-top" colSpan={3}>
                      <form action={updateBudgetLine} className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="id" value={line.id} />
                        <Input name="amount2027" type="number" step="1000" defaultValue={line.amount_2027} className="w-32" />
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

      {filtered.length === 0 && (
        <p className="text-sm text-muted-foreground">Nincs a szűrésnek megfelelő tétel.</p>
      )}
    </div>
  );
}
