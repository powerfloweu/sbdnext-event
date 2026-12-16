import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/admin-auth";
import { getShirtDistribution } from "@/lib/shirt-distribution";

// Polled by components/admin/shirt-distribution.tsx so the /admin chart
// reflects new registrations without a full page reload.
export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Nincs jogosultság." }, { status: 403 });
  }

  const distribution = await getShirtDistribution();
  if (!distribution) {
    return NextResponse.json({ error: "Supabase nincs beállítva." }, { status: 500 });
  }

  return NextResponse.json(distribution);
}
