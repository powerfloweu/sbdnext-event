import { getSupabaseAdmin } from "@/lib/supabase/server";

// Shared between app/admin/page.tsx (initial server render) and
// app/api/admin/shirt-distribution/route.ts (polled from the admin tab so
// the chart updates as new registrations come in, without a full page
// reload). See components/admin/shirt-distribution.tsx for the UI.

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL"];

interface ShirtRegistrationRow {
  email: string;
  last_name: string;
  first_name: string;
  shirt_cut: string | null;
  shirt_size: string | null;
  status: string;
  created_at: string;
}

export interface ShirtPerson {
  lastName: string;
  firstName: string;
  cut: string;
  size: string;
}

export interface ShirtSizeCount {
  size: string;
  ferfi: number;
  noi: number;
  total: number;
}

export interface ShirtDistribution {
  updatedAt: string;
  total: number;
  ferfi: number;
  noi: number;
  bySize: ShirtSizeCount[];
  people: ShirtPerson[];
}

const EMPTY: Omit<ShirtDistribution, "updatedAt"> = { total: 0, ferfi: 0, noi: 0, bySize: [], people: [] };

export async function getShirtDistribution(): Promise<ShirtDistribution | null> {
  const admin = getSupabaseAdmin();
  if (!admin) return null;

  const { data, error } = await admin
    .from("registrations")
    .select("email, last_name, first_name, shirt_cut, shirt_size, status, created_at")
    .eq("wants_shirt", true)
    .eq("is_preview_test", false)
    .neq("status", "cancelled")
    .order("created_at", { ascending: false })
    .returns<ShirtRegistrationRow[]>();

  if (error || !data) {
    return { updatedAt: new Date().toISOString(), ...EMPTY };
  }

  // Same person can end up with two rows (e.g. a pending_payment attempt
  // followed by a paid one) — dedupe by email, preferring the paid row,
  // otherwise the most recent (rows already come back newest-first).
  const byEmail = new Map<string, ShirtRegistrationRow>();
  for (const row of data) {
    const existing = byEmail.get(row.email);
    if (!existing) {
      byEmail.set(row.email, row);
    } else if (existing.status !== "paid" && row.status === "paid") {
      byEmail.set(row.email, row);
    }
  }

  const people: ShirtPerson[] = [...byEmail.values()]
    .filter((r): r is ShirtRegistrationRow & { shirt_cut: string; shirt_size: string } => Boolean(r.shirt_cut && r.shirt_size))
    .map((r) => ({ lastName: r.last_name, firstName: r.first_name, cut: r.shirt_cut, size: r.shirt_size }));

  const sizeIndex = new Map(SIZE_ORDER.map((s, i) => [s, i]));
  people.sort((a, b) => {
    if (a.cut !== b.cut) return a.cut === "Férfi" ? -1 : 1;
    const d = (sizeIndex.get(a.size) ?? 99) - (sizeIndex.get(b.size) ?? 99);
    if (d !== 0) return d;
    return a.lastName.localeCompare(b.lastName, "hu");
  });

  const bySizeMap = new Map<string, ShirtSizeCount>(SIZE_ORDER.map((s) => [s, { size: s, ferfi: 0, noi: 0, total: 0 }]));
  for (const p of people) {
    const entry = bySizeMap.get(p.size);
    if (!entry) continue;
    if (p.cut === "Férfi") entry.ferfi += 1;
    else if (p.cut === "Női") entry.noi += 1;
    entry.total += 1;
  }

  const bySize = SIZE_ORDER.map((s) => bySizeMap.get(s)!).filter((d) => d.total > 0);

  return {
    updatedAt: new Date().toISOString(),
    total: people.length,
    ferfi: people.filter((p) => p.cut === "Férfi").length,
    noi: people.filter((p) => p.cut === "Női").length,
    bySize,
    people,
  };
}
