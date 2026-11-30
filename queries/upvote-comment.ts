import "server-only";
import { sql } from "kysely";
import { db } from "@/db/db";

export async function upvoteCommentQuery({userId,orgId,commentId,allowUndo=true}: {
  userId:string;orgId:string;commentId:string;allowUndo?:boolean;
}) {
  const target = sql`SELECT comment.id FROM comment JOIN feedback ON feedback.id = comment."postId" WHERE comment.id = ${commentId} AND feedback."orgId" = ${orgId}`;
  const conflict = allowUndo
    ? sql`DO UPDATE SET "contentId"=excluded."contentId"`
    : sql`DO NOTHING`;
  await sql`INSERT INTO user_upvote ("userId","contentId")
    SELECT ${userId}, target.id FROM (${target}) AS target WHERE 1=1
    ON CONFLICT ("userId","contentId") ${conflict}`.execute(db);
  return {success:true};
}
