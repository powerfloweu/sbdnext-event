import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";

import { getSupabaseAdmin } from "@/lib/supabase/server";

// One-off endpoint for the SBD Next I -> SBD Next II circular (December 2026).
// Not linked from any UI; gated by a secret header so it can be triggered
// from outside a browser session. Safe to delete once the circular is sent.

const HEADER_HTML = `
<table cellpadding="0" cellspacing="0" width="100%" style="margin-bottom:24px;max-width:600px;">
  <tr>
    <td align="center" bgcolor="#000000" style="background:#000000;padding:20px 24px;">
      <img src="https://www.sbdnext.hu/small_sbd_next_logo_v4.0.png" alt="SBD Next II" width="160" style="display:block;width:160px;max-width:160px;height:auto;">
    </td>
  </tr>
  <tr>
    <td bgcolor="#e52428" style="background:#e52428;height:5px;line-height:5px;font-size:0;">&nbsp;</td>
  </tr>
</table>`;

const SIGNATURE_HTML = `
<div style="margin-top:24px">
    <table cellpadding="0" cellspacing="0" bgcolor="#000000" style="background:#000000;border-left:4px solid #e52428;border-radius:8px;color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
        <tbody>
            <tr>
                <td bgcolor="#000000" style="background:#000000;padding:12px 16px 12px 16px;vertical-align:middle;">
                    <img src="https://www.sbdnext.hu/small_sbd_next_logo_v4.0.png" alt="SBD Next II" style="display:block;width:130px;max-width:130px;height:auto;">
                </td>
                <td bgcolor="#000000" style="background:#000000;padding:12px 20px 12px 8px;vertical-align:middle;font-size:13px;line-height:1.5;">
                    <div style="font-weight:700;color:#ff3b3b;margin-bottom:4px;">SBD Next II – Nyílt erőemelő verseny</div>
                    <div>Budapest • Thor Gym (Újbuda)</div>
                    <div style="margin-top:10px;font-weight:700;color:#ff3b3b;">Kapcsolat:</div>
                    <div>powerlifting@sbdnext.hu<br><a href="https://www.sbdnext.hu" style="color:#ff3b3b;text-decoration:none;">www.sbdnext.hu</a></div>
                    <div style="margin-top:10px;">Instagram: <a href="https://instagram.com/sbd.hungary" style="color:#ff3b3b;text-decoration:none;">@sbd.hungary</a><br>Instagram: <a href="https://instagram.com/powerfloweu" style="color:#ff3b3b;text-decoration:none;">@powerfloweu</a></div>
                </td>
            </tr>
        </tbody>
    </table>
</div>`;

const BODY_HTML = `
<p style="font-size:13px;letter-spacing:0.5px;color:#e52428;font-weight:700;text-transform:uppercase;margin:0 0 4px 0;">Figyelem: hamarosan lejár a nevezési határidő</p>
<h1 style="font-size:22px;margin:0 0 16px 0;color:#111111;">SBD Next II</h1>
<p style="font-size:15px;line-height:1.5;color:#222222;">Idén februárban már velünk voltál az SBD Next I-en, szeretnénk 2027-ben is ott látni!</p>
<p style="font-size:15px;line-height:1.5;color:#222222;">Erőemelő versenyzés tapasztalat nélkül?</p>
<p style="font-size:15px;line-height:1.5;color:#222222;">Igen, a 2026-ban megtartott első SBD Next erőemelő verseny résztvevői szerint feledhetetlen élmény volt. A beszámolók szerint a legjobb döntés volt letenni a voksukat a részvétel mellett. Felszabadult, formalitásoktól mentes első lépés azoknak, akik csak ki akarják magukat próbálni, de nem rögtön mély vízben akarják megélni az erőemelő versenyzésük kezdeteit.</p>
<p style="font-size:15px;line-height:1.5;color:#222222;">Persze, voltak versenyzői kategóriás emelők is, de ők külön csoportban tudtak versenyezni.</p>
<p style="font-size:15px;line-height:1.5;color:#222222;">2027-ben a népszerű verseny visszatér! Jön az SBD Next II. 2027. február 13-án Budapesten.</p>
<p style="font-size:15px;line-height:1.5;color:#222222;">Azonban a regisztráció 2026. december 31-én lezárul! Ha nem akarsz lemaradni, a határidőig vagy a helyek beteltéig még benevezhetsz.</p>
<p style="font-size:15px;line-height:1.5;color:#222222;">Ingyenes profi fotócsomag minden indulónak, nemzetközi bírói és segítő csapat.</p>
<ul style="font-size:15px;line-height:1.6;color:#222222;padding-left:20px;margin:0 0 16px 0;">
  <li>A versenyző van középpontban, érted van a szervezés.</li>
  <li>IPF szabályrendszerű gyakorlatelbírálás és versenyfelszerelés, ami garantálja a sportértéket</li>
  <li>Versenyengedély és papírozás nélküli indulás</li>
  <li>Kezdő és versenyzői kategóriák</li>
  <li>Nemzetközi versenyzésből ízelítő</li>
  <li>Ajándéktárgyak, meglepetések</li>
  <li>Jó hangulat, ami örökre megmarad videón az élő közvetítés miatt és a profi fotós- és videostábnak köszönhetően</li>
</ul>
<p style="font-size:15px;line-height:1.5;color:#222222;">Regisztráció és részletek: <a href="https://www.sbdnext.hu/" style="color:#e52428;">www.sbdnext.hu</a></p>
<p style="font-size:15px;line-height:1.5;color:#222222;">Regisztrációs határidő: 2026. december 31.</p>
<table cellpadding="0" cellspacing="0" style="margin:20px 0;"><tr><td align="center" bgcolor="#e52428" style="background:#e52428;border-radius:8px;"><a href="https://www.sbdnext.hu/nevezes" style="display:inline-block;color:#ffffff;font-weight:700;padding:14px 28px;text-decoration:none;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">NEVEZZ MOST, hogy biztosítsd a helyed!</a></td></tr></table>
<p style="font-size:12px;line-height:1.5;color:#888888;margin-top:24px;">Ezt a levelet azért kaptad, mert idén februárban részt vettél az SBD Next I versenyen. Ha nem szeretnél több hasonló értesítést kapni, írj nekünk ide: <a href="mailto:powerlifting@sbdnext.hu" style="color:#888888;">powerlifting@sbdnext.hu</a>, és leveszünk a listáról.</p>`;

const SUBJECT = "SBD Next II — hamarosan lezárul a nevezés";

function emailHtml(): string {
  return `${HEADER_HTML}${BODY_HTML}${SIGNATURE_HTML}`;
}

function checkSecret(req: NextRequest): boolean {
  const expected = process.env.CIRCULAR_SEND_SECRET;
  if (!expected) return false;
  return req.headers.get("x-send-secret") === expected;
}

async function eligibleRecipients(): Promise<string[]> {
  const admin = getSupabaseAdmin();
  if (!admin) throw new Error("Supabase nincs beállítva.");

  const { data: prior, error: priorErr } = await admin
    .from("prior_year_registrations")
    .select("email");
  if (priorErr) throw new Error(priorErr.message);

  const { data: already, error: regErr } = await admin
    .from("registrations")
    .select("email, status, is_preview_test")
    .in("status", ["paid", "pending"]);
  if (regErr) throw new Error(regErr.message);

  const excluded = new Set(
    (already ?? [])
      .filter((r) => !r.is_preview_test)
      .map((r) => (r.email as string).trim().toLowerCase())
  );

  return (prior ?? [])
    .map((r) => (r.email as string).trim())
    .filter((email) => !excluded.has(email.toLowerCase()));
}

export async function GET(req: NextRequest) {
  if (!checkSecret(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  try {
    const recipients = await eligibleRecipients();
    return NextResponse.json({ eligibleCount: recipients.length });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!checkSecret(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "RESEND_API_KEY missing" }, { status: 500 });
  const resend = new Resend(apiKey);
  const from = process.env.RESEND_FROM_EMAIL ?? "SBD Next <nevezes@sbdnext.hu>";

  const body = await req.json().catch(() => ({}));
  const mode = body?.mode === "test" ? "test" : "send";

  try {
    if (mode === "test") {
      const testEmail = typeof body?.testEmail === "string" ? body.testEmail : null;
      if (!testEmail) return NextResponse.json({ error: "testEmail required" }, { status: 400 });
      const { error } = await resend.emails.send({ from, to: testEmail, subject: SUBJECT, html: emailHtml() });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ sent: 1, mode: "test" });
    }

    const recipients = await eligibleRecipients();
    const html = emailHtml();
    const batches: string[][] = [];
    for (let i = 0; i < recipients.length; i += 100) batches.push(recipients.slice(i, i + 100));

    let sent = 0;
    const failed: { email: string; error: string }[] = [];

    for (const batch of batches) {
      const payload = batch.map((email) => ({ from, to: email, subject: SUBJECT, html }));
      const { data, error } = await resend.batch.send(payload);
      if (error) {
        // Whole-batch failure: mark every address in it as failed.
        batch.forEach((email) => failed.push({ email, error: error.message }));
        continue;
      }
      const results = data?.data ?? [];
      results.forEach((r: { id?: string }, idx: number) => {
        if (r?.id) sent += 1;
        else failed.push({ email: batch[idx], error: "no id returned" });
      });
    }

    return NextResponse.json({ total: recipients.length, sent, failed });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
