// Költségvetés tab a /admin-on — D 2026-12-31-i kérésére ("tedd fel az
// egészet az adminra"): a tavalyi (2026, SBD Next I) "költségterv" Excel
// tételei D-vel szerkeszthető idei (2027) tervvel, élő bevétellel a
// registrations táblából. A 2026-os oszlop a terv, amit D feltöltött, NEM
// egy lezárt, auditált tényadat — a fájl neve is "költségterv", sosem
// mondja magáról, hogy végleges. Az élő, azonnal újraszámoló, automatikusan
// mentő szerkesztőfelület a BudgetWorkspace kliens komponensben van. Lásd
// app/admin/actions.ts (updateBudgetLine/updateBudgetAssumptions) +
// supabase migráció 0014/0015.

import { BudgetWorkspace, type BudgetAssumptionsRow, type BudgetLineRow } from "@/components/admin/budget-workspace";

export type { BudgetAssumptionsRow, BudgetLineRow };

export interface PackageBreakdown {
  basic: number;
  shirt: number;
  premium: number;
  shirtPremium: number;
}

export function BudgetAdmin({
  lines,
  assumptions,
  paidTotalHuf,
  paidTotalEur,
  packageBreakdown,
}: {
  lines: BudgetLineRow[];
  assumptions: BudgetAssumptionsRow;
  paidTotalHuf: number;
  paidTotalEur: number;
  packageBreakdown: PackageBreakdown;
}) {
  return (
    <section className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">
        A 2026-os oszlop a D által feltöltött tavalyi &quot;költségterv&quot; Excelből jött — ez egy terv, nem egy
        lezárt végelszámolás, úgyhogy csak tájékoztató jellegű. A 2027-es oszlop szabadon szerkeszthető; az
        &quot;egyszeri tétel&quot; jelölésű sorokat (pl. pólódesign, háttérfal tervezés) a rendszer kihagyja az idei
        szükséges költségből, mert tavaly már kifizettük és nem kell újra megcsináltatni.
      </p>
      <BudgetWorkspace
        initialLines={lines}
        initialAssumptions={assumptions}
        paidTotalHuf={paidTotalHuf}
        paidTotalEur={paidTotalEur}
        packageBreakdown={packageBreakdown}
      />
    </section>
  );
}
