import { NextRequest, NextResponse } from "next/server";
import { connectDatabase, DashboardUser } from "@ghost-corp/database";
import { hashPassword, signSession } from "@/lib/auth";

const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb+srv://ghostcorporation:ghost123@ghost-corporation.lzoeeol.mongodb.net/ghost_corp?appName=Ghost-Corporation";

export async function POST(req: NextRequest) {
  try {
    await connectDatabase(MONGO_URI);
    
    // Check if any admin account already exists
    const userCount = await DashboardUser.countDocuments();
    if (userCount > 0) {
      return NextResponse.json(
        { error: "Registration is locked. An admin account already exists." },
        { status: 403 }
      );
    }
    
    const body = await req.json();
    const { username, password } = body;
    
    if (!username || !password || username.length < 3 || password.length < 6) {
      return NextResponse.json(
        { error: "Username must be at least 3 chars, password at least 6 chars." },
        { status: 400 }
      );
    }
    
    const passwordHash = hashPassword(password);
    const newUser = new DashboardUser({
      username: username.toLowerCase().trim(),
      passwordHash,
    });
    
    await newUser.save();
    
    // Auto-login the newly created admin
    const token = signSession({ username: newUser.username });
    
    const response = NextResponse.json(
      { success: true, message: "Admin registered successfully", username: newUser.username },
      { status: 201 }
    );
    
    // Set HTTP-only session cookie
    response.cookies.set({
      name: "ghost_session",
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
      path: "/",
    });
    
    return response;
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}
