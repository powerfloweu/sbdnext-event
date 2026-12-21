"use client";

// Póló méret-eloszlás a /admin "Pólók" fülön — mennyit rendeljünk méretenként,
// és kinek melyik méret kell (utóbbi később, a tényleges rendelésnél fontos).
// Kezdő adatként a szerver által renderelt értéket kapja, utána a saját
// /api/admin/shirt-distribution végpontját pollozza, hogy új nevezéskor a
// szám frissüljön anélkül, hogy D-nek újra kéne töltenie az oldalt.

import { useEffect, useRef, useState } from "react";

import { Card, CardContent } from "@/components/ui/card";
import type { ShirtDistribution, ShirtSizeCount } from "@/lib/shirt-distribution";

const POLL_INTERVAL_MS = 20_000;

function fmtTime(iso: string): string {
  return new Intl.DateTimeFormat("hu-HU", { timeStyle: "medium" }).format(new Date(iso));
}

function Bars({ title, data, field }: { title: string; data: ShirtSizeCount[]; field: "ferfi" | "noi" }) {
  const rows = data.filter((d) => d[field] > 0);
  const max = Math.max(1, ...rows.map((d) => d[field]));
  return (
    <div className="min-w-0">
      <h3 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nincs még adat.</p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {rows.map((d) => (
            <div key={d.size} className="grid grid-cols-[44px_1fr_28px] items-center gap-2 text-xs">
              <span className="text-right text-muted-foreground tabular-nums">{d.size}</span>
              <div className="h-3.5 min-w-0 overflow-hidden rounded bg-muted">
                <div className="h-full rounded bg-primary" style={{ width: `${(d[field] / max) * 100}%` }} />
              </div>
              <span className="tabular-nums">{d[field]}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ShirtDistributionAdmin({ initial }: { initial: ShirtDistribution }) {
  const [data, setData] = useState(initial);
  const [error, setError] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const id = window.setInterval(async () => {
      try {
        const res = await fetch("/api/admin/shirt-distribution", { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const next: ShirtDistribution = await res.json();
        if (mountedRef.current) {
          setData(next);
          setError(false);
        }
      } catch {
        if (mountedRef.current) setError(true);
      }
    }, POLL_INTERVAL_MS);
    return () => {
      mountedRef.current = false;
      window.clearInterval(id);
    };
  }, []);

  return (
    <section className="mb-10">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Póló méret-eloszlás</h2>
        <span className="text-xs text-muted-foreground">
          Frissítve: {fmtTime(data.updatedAt)}
          {error && " — a frissítés most nem sikerült, a legutóbbi adat látszik"}
        </span>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Csak a ténylegesen pólót kérő, nem törölt, nem teszt nevezések (fizetett vagy fizetésre váró), egy
        nevezőnként egyszer számolva. Automatikusan frissül kb. {Math.round(POLL_INTERVAL_MS / 1000)} másodpercenként,
        amíg ez a fül nyitva van.
      </p>

      <div className="mb-6 grid grid-cols-3 gap-4">
        {[
          { label: "Összesen", value: data.total },
          { label: "Férfi", value: data.ferfi },
          { label: "Női", value: data.noi },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="flex flex-col gap-1 p-4">
              <span className="text-xs text-muted-foreground">{s.label}</span>
              <span className="text-xl font-bold">{s.value}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mb-6 grid gap-6 sm:grid-cols-2">
        <Card>
          <CardContent className="p-4">
            <Bars title={`Férfi (${data.ferfi} db)`} data={data.bySize} field="ferfi" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <Bars title={`Női (${data.noi} db)`} data={data.bySize} field="noi" />
          </CardContent>
        </Card>
      </div>

      <Card className="mb-6 overflow-x-auto">
        <table className="w-full min-w-[320px] text-left text-sm">
          <thead className="border-b border-border text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-2.5">Méret</th>
              <th className="p-2.5 text-right">Férfi</th>
              <th className="p-2.5 text-right">Női</th>
              <th className="p-2.5 text-right">Összesen</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.bySize.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-4 text-center text-muted-foreground">
                  Nincs még póló-rendelés.
                </td>
              </tr>
            ) : (
              <>
                {data.bySize.map((d) => (
                  <tr key={d.size}>
                    <td className="p-2.5">{d.size}</td>
                    <td className="p-2.5 text-right tabular-nums">{d.ferfi}</td>
                    <td className="p-2.5 text-right tabular-nums">{d.noi}</td>
                    <td className="p-2.5 text-right font-medium tabular-nums">{d.total}</td>
                  </tr>
                ))}
                <tr className="font-medium">
                  <td className="p-2.5">Összesen</td>
                  <td className="p-2.5 text-right tabular-nums">{data.ferfi}</td>
                  <td className="p-2.5 text-right tabular-nums">{data.noi}</td>
                  <td className="p-2.5 text-right tabular-nums">{data.total}</td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      </Card>

      <details className="text-sm">
        <summary className="cursor-pointer font-medium">
          Kinek melyik méret — név szerinti lista ({data.people.length})
        </summary>
        <Card className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead className="border-b border-border text-xs uppercase text-muted-foreground">
              <tr>
                <th className="p-2.5">Vezetéknév</th>
                <th className="p-2.5">Keresztnév</th>
                <th className="p-2.5">Fazon</th>
                <th className="p-2.5">Méret</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.people.map((p, i) => (
                <tr key={`${p.lastName}-${p.firstName}-${i}`}>
                  <td className="p-2.5">{p.lastName}</td>
                  <td className="p-2.5">{p.firstName}</td>
                  <td className="p-2.5">{p.cut}</td>
                  <td className="p-2.5">{p.size}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </details>
    </section>
  );
}
