import { createHmac } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

type GoogleProfile = { sub: string; email: string; name?: string; picture?: string };

function redirectWithError(request: Request, error: string) {
  const url = new URL("/", request.url);
  url.searchParams.set("google_error", error);
  return NextResponse.redirect(url);
}

export async function GET(request: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const sessionSecret = process.env.GOOGLE_SESSION_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || new URL("/api/auth/google/callback", request.url).toString();
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");

  if (error) return redirectWithError(request, "ההתחברות בוטלה או נדחתה על ידי Google.");
  if (!clientId || !clientSecret || !sessionSecret) return redirectWithError(request, "יש להגדיר GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET ו-GOOGLE_SESSION_SECRET בקובץ .env.local.");

  const cookieStore = await cookies();
  const savedState = cookieStore.get("google_oauth_state")?.value;
  if (!code || !state || !savedState || state !== savedState) return redirectWithError(request, "אימות ההתחברות פג או שאינו תקין. נסו להתחבר מחדש.");

  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code" }),
      cache: "no-store",
    });
    if (!tokenResponse.ok) return redirectWithError(request, "Google לא אישר את קוד ההתחברות.");
    const token = await tokenResponse.json() as { access_token?: string };
    if (!token.access_token) return redirectWithError(request, "Google לא החזיר אסימון גישה תקין.");

    const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: `Bearer ${token.access_token}` }, cache: "no-store" });
    if (!profileResponse.ok) return redirectWithError(request, "לא ניתן היה לקרוא את פרטי חשבון Google.");
    const profile = await profileResponse.json() as GoogleProfile;
    if (!profile.sub || !profile.email) return redirectWithError(request, "Google לא החזיר פרטי משתמש מלאים.");

    // The access token is never stored in a cookie. This signed profile cookie
    // is a demo-site session marker, not a complete production auth system.
    const payload = Buffer.from(JSON.stringify({ sub: profile.sub, email: profile.email, name: profile.name ?? "", picture: profile.picture ?? "" })).toString("base64url");
    const signature = createHmac("sha256", sessionSecret).update(payload).digest("base64url");
    const next = cookieStore.get("google_oauth_next")?.value;
    const response = NextResponse.redirect(new URL(next === "/admin" || next === "/account" ? next : "/", request.url));
    response.cookies.set("google_session", `${payload}.${signature}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 8, path: "/" });
    response.cookies.delete("google_oauth_state");
    response.cookies.delete("google_oauth_next");
    return response;
  } catch {
    return redirectWithError(request, "אירעה שגיאה בתקשורת עם Google. נסו שוב.");
  }
}
