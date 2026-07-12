import { connectDatabase } from "@ghost-corp/database";
import { JoinRecord } from "@ghost-corp/database";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, ".env") });

async function test() {
  const uri = process.env.MONGO_URI || "";
  console.log("Connecting to:", uri.replace(/:([^:@]{3,})@/, ":***@"));
  await connectDatabase(uri);
  
  const records = await JoinRecord.find({}).sort({ createdAt: -1 }).limit(10);
  console.log("Latest 10 Join Records:");
  for (const record of records) {
    console.log(`Guild: ${record.guildId}, User: ${record.userId}, Inviter: ${record.inviterId}, Code: ${record.inviteCode}`);
  }
  process.exit(0);
}

test();
