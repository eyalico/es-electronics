import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

type SessionProfile = { sub: string; email: string; name?: string };

export async function GET() {
  const secret = process.env.GOOGLE_SESSION_SECRET;
  const raw = (await cookies()).get("google_session")?.value;
  if (!secret || !raw) return NextResponse.json({ authenticated: false }, { headers: { "Cache-Control": "no-store" } });
  const [payload, signature, extra] = raw.split(".");
  if (!payload || !signature || extra) return NextResponse.json({ authenticated: false }, { headers: { "Cache-Control": "no-store" } });
  const expected = createHmac("sha256", secret).update(payload).digest();
  let received: Buffer;
  try { received = Buffer.from(signature, "base64url"); } catch { received = Buffer.alloc(0); }
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return NextResponse.json({ authenticated: false }, { headers: { "Cache-Control": "no-store" } });
  try {
    const profile = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as SessionProfile;
    if (!profile.sub || !profile.email) throw new Error("Invalid profile");
    return NextResponse.json({ authenticated: true, user: { name: profile.name || "", email: profile.email } }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ authenticated: false }, { headers: { "Cache-Control": "no-store" } });
  }
}
