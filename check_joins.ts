import { connectDatabase } from "@ghost-corp/database";
import { JoinRecord } from "@ghost-corp/database";

async function test() {
  await connectDatabase("mongodb://localhost:27017/ghost_corp");
  const records = await JoinRecord.find({});
  console.log("All Join Records:", records);
  process.exit(0);
}

test();
