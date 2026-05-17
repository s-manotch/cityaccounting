import { NextResponse } from "next/server";

const AUTH_USER = process.env.ADMIN_USER || "admin";
const AUTH_PASSWORD = process.env.ADMIN_PASSWORD || "city123";

export async function POST(request) {
  const body = await request.json();
  const username = body?.username?.toString() || "";
  const password = body?.password?.toString() || "";

  if (username === AUTH_USER && password === AUTH_PASSWORD) {
    const response = NextResponse.json({ success: true });
    response.cookies.set({
      name: "market-city-auth",
      value: "true",
      httpOnly: true,
      path: "/",
      maxAge: 60 * 60 * 24,
      sameSite: "lax",
    });
    return response;
  }

  return NextResponse.json(
    { success: false, message: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" },
    { status: 401 }
  );
}
