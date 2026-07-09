import { NextRequest, NextResponse } from "next/server";
import { connectDatabase, DashboardUser } from "@ghost-corp/database";
import { verifyPassword, signSession } from "@/lib/auth";

const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb+srv://ghostcorporation:ghost123@ghost-corporation.lzoeeol.mongodb.net/ghost_corp?appName=Ghost-Corporation";

export async function POST(req: NextRequest) {
  try {
    await connectDatabase(MONGO_URI);
    
    const body = await req.json();
    const { username, password } = body;
    
    if (!username || !password) {
      return NextResponse.json({ error: "Username and password are required" }, { status: 400 });
    }
    
    const user = await DashboardUser.findOne({ username: username.toLowerCase().trim() });
    if (!user) {
      return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    }
    
    const isValid = verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    }
    
    const token = signSession({ username: user.username });
    
    const response = NextResponse.json({
      success: true,
      username: user.username,
    });
    
    response.cookies.set({
      name: "ghost_session",
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: "/",
    });
    
    return response;
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}
