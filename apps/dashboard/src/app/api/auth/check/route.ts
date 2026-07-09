import { NextResponse } from "next/server";
import { connectDatabase, DashboardUser } from "@ghost-corp/database";

const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb+srv://ghostcorporation:ghost123@ghost-corporation.lzoeeol.mongodb.net/ghost_corp?appName=Ghost-Corporation";

export async function GET() {
  try {
    await connectDatabase(MONGO_URI);
    const count = await DashboardUser.countDocuments();
    return NextResponse.json({ exists: count > 0 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}
