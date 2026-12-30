import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { EVENT } from "@/config/event";
import { volunteersOpen } from "@/lib/phase";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { volunteerSchema } from "@/lib/validation/volunteer";

export async function POST(req: NextRequest) {
  // Date gate is independent of athlete registration or PHASE_OVERRIDE.
  if (!volunteersOpen()) {
    return NextResponse.json({ ok: false, error: "volunteer_closed" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  // Reject filled honeypots without returning a false stored-success receipt.
  if (typeof body === "object" && body !== null && "honeypot" in body) {
    const hp = (body as Record<string, unknown>).honeypot;
    if (typeof hp === "string" && hp.length > 0) {
      return NextResponse.json({ ok: false, error: "validation" }, { status: 400 });
    }
  }

  const parsed = volunteerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "validation", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  // Supabase is the sole system of record. Never claim a demo submission was saved.
  const { name, email, position, shirtCut, shirtSize } = parsed.data;
  const row = {
    event_slug: EVENT.slug,
    event_date: EVENT.days[0].date,
    name: name.normalize("NFC"),
    email: email.toLowerCase(),
    full_day: true,
    position,
    shirt_cut: shirtCut,
    shirt_size: shirtSize,
  };
  // Same normalized submission = same key, including after a lost response/retry.
  // Never overwrite a previous application; an intentional changed submission is
  // a separate record the organizer can reconcile.
  const submissionKey = createHash("sha256").update(JSON.stringify(row)).digest("hex");

  try {
    const admin = getSupabaseAdmin();
    if (!admin) {
      return NextResponse.json({ ok: false, error: "storage" }, { status: 503 });
    }
    const { error } = await admin.from("volunteer_signups").upsert(
      { ...row, submission_key: submissionKey },
      { onConflict: "submission_key", ignoreDuplicates: true }
    );
    if (error) {
      console.error("volunteer storage failed", error.code);
      return NextResponse.json({ ok: false, error: "storage" }, { status: 503 });
    }
  } catch {
    console.error("volunteer storage unavailable");
    return NextResponse.json({ ok: false, error: "storage" }, { status: 503 });
  }

  return NextResponse.json({ ok: true });
}
