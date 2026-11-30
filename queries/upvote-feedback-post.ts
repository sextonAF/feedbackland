import "server-only";
import { sql } from "kysely";
import { db } from "@/db/db";

// D1 vote counters are maintained by database triggers. The upsert and
// after-update trigger together toggle an existing vote atomically.
export async function upvoteFeedbackPostQuery({userId,postId,allowUndo=true}: {
  userId:string;postId:string;allowUndo?:boolean;
}) {
  const target = await db.selectFrom("feedback").select("id").where("id","=",postId).executeTakeFirstOrThrow();
  if (allowUndo) {
    await sql`INSERT INTO user_upvote ("userId","contentId")
      SELECT ${userId}, id FROM "feedback" WHERE id = ${target.id}
      ON CONFLICT ("userId","contentId") DO UPDATE SET "contentId"=excluded."contentId"`.execute(db);
  } else {
    await db.insertInto("user_upvote").values({userId,contentId:target.id})
      .onConflict(oc=>oc.columns(["userId","contentId"]).doNothing()).execute();
  }
  return {success:true};
}
