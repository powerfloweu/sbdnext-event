import Link from "next/link";
import { redirect } from "next/navigation";

import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { EVENT } from "@/config/event";
import { isAdminSession } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { formatAdminDateTimeShort } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminVolunteersPage() {
  // Re-check the allowlisted session in the page itself, in addition to middleware.
  if (!(await isAdminSession())) redirect("/admin/login");

  const admin = getSupabaseAdmin();
  const result = admin
    ? await admin.from("volunteer_signups")
        .select("id, created_at, name, email, event_date, position, shirt_cut, shirt_size", { count: "exact" })
        .eq("event_slug", EVENT.slug)
        .order("created_at", { ascending: false })
        .limit(1000)
    : null;

  const rows = result?.data ?? [];
  const failed = !result || Boolean(result.error);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
      <Link href="/admin" className="mb-4 inline-block text-sm text-primary hover:underline">
        ← Vissza az admin felületre
      </Link>
      <h1 className="mb-4 text-2xl font-bold">
        Önkéntes jelentkezések{failed ? "" : ` (${result?.count ?? rows.length})`}
      </h1>
      {failed ? (
        <Alert variant="destructive">A jelentkezések betöltése nem sikerült. Próbáld újra később.</Alert>
      ) : (
        <>
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="p-3">Beérkezett</th>
                  <th className="p-3">Név / e-mail</th>
                  <th className="p-3">Nap</th>
                  <th className="p-3">Preferált pozíció</th>
                  <th className="p-3">Póló</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.length === 0 ? (
                  <tr><td colSpan={5} className="p-4 text-center text-muted-foreground">Még nem érkezett önkéntes jelentkezés.</td></tr>
                ) : rows.map((row) => (
                  <tr key={row.id}>
                    <td className="p-3 whitespace-nowrap">{formatAdminDateTimeShort(row.created_at)}</td>
                    <td className="p-3"><div className="font-medium">{row.name}</div><div className="text-muted-foreground">{row.email}</div></td>
                    <td className="p-3 whitespace-nowrap">{row.event_date}</td>
                    <td className="p-3">{row.position}</td>
                    <td className="p-3">{row.shirt_cut} · {row.shirt_size}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          {(result?.count ?? 0) > rows.length && (
            <p className="mt-3 text-sm text-muted-foreground">Az első {rows.length} jelentkezés látható, összesen {result?.count}.</p>
          )}
        </>
      )}
    </main>
  );
}
