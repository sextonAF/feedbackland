import "server-only";
import { db } from "@/db/db";

export async function deleteCommentQuery({commentId,userId,orgId}: {commentId:string;userId:string;orgId:string}) {
  return db.deleteFrom("comment")
    .where("id","=",commentId)
    .where(eb=>eb.exists(eb.selectFrom("feedback").select("id")
      .whereRef("feedback.id","=","comment.postId").where("orgId","=",orgId)))
    .where(eb=>eb.exists(eb.selectFrom("user_org").select("userId")
      .where("userId","=",userId).where("orgId","=",orgId)
      .where(inner=>inner.or([inner("role","=","admin"),inner("comment.authorId","=",userId)]))))
    .returningAll().executeTakeFirstOrThrow();
}
