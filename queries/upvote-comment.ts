import "server-only";
import { sql } from "kysely";
import { db } from "@/db/db";

// D1 vote counters are maintained by database triggers. The upsert and
// after-update trigger together toggle an existing vote atomically.
export async function upvoteCommentQuery({userId,commentId,allowUndo=true}: {
  userId:string;commentId:string;allowUndo?:boolean;
}) {
  const target = await db.selectFrom("comment").select("id").where("id","=",commentId).executeTakeFirstOrThrow();
  if (allowUndo) {
    await sql`INSERT INTO user_upvote ("userId","contentId")
      SELECT ${userId}, id FROM "comment" WHERE id = ${target.id}
      ON CONFLICT ("userId","contentId") DO UPDATE SET "contentId"=excluded."contentId"`.execute(db);
  } else {
    await db.insertInto("user_upvote").values({userId,contentId:target.id})
      .onConflict(oc=>oc.columns(["userId","contentId"]).doNothing()).execute();
  }
  return {success:true};
}
