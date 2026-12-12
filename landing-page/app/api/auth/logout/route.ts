import { NextResponse } from "next/server";

export async function POST(request: Request) {
  // A plain form (the admin page) gets a page back; the store's script gets JSON.
  const fromForm = (request.headers.get("content-type") ?? "").includes("application/x-www-form-urlencoded");
  const response = fromForm ? NextResponse.redirect(new URL("/admin", request.url), 303) : NextResponse.json({ success: true });
  response.cookies.delete("google_session");
  return response;
}
