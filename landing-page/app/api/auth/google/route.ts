import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || new URL("/api/auth/google/callback", request.url).toString();
  if (!clientId || !clientSecret) return NextResponse.json({ success: false, error: "כניסה עם Google טרם הוגדרה. יש להוסיף GOOGLE_CLIENT_ID ו-GOOGLE_CLIENT_SECRET בקובץ .env.local בצד השרת." }, { status: 503 });
  const state = crypto.randomUUID();
  const params = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, response_type: "code", scope: "openid email profile", access_type: "offline", prompt: "select_account", state });
  const response = NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", maxAge: 600, path: "/" };
  response.cookies.set("google_oauth_state", state, cookieOptions);
  // Only known pages of this site, so the sign-in cannot send anyone elsewhere.
  const next = new URL(request.url).searchParams.get("next");
  if (next === "/admin" || next === "/account") response.cookies.set("google_oauth_next", next, cookieOptions);
  else response.cookies.delete("google_oauth_next");
  return response;
}
