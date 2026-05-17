import { NextResponse } from "next/server";

export async function GET(request) {
  const authCookie = request.cookies.get("market-city-auth");
  const authenticated = authCookie?.value === "true";
  return NextResponse.json({ authenticated });
}
