import "server-only";
import { db } from "@/db/db";
import { deleteIndexedContent } from "@/lib/cloudflare-vectors";

export async function deleteCommentQuery({commentId,userId,orgId}: {commentId:string;userId:string;orgId:string}) {
  const deleted=await db.deleteFrom("comment")
    .where("id","=",commentId)
    .where(eb=>eb.exists(eb.selectFrom("feedback").select("id")
      .whereRef("feedback.id","=","comment.postId").where("orgId","=",orgId)))
    .where(eb=>eb.exists(eb.selectFrom("user_org").select("userId")
      .where("userId","=",userId).where("orgId","=",orgId)
      .where(inner=>inner.or([inner("role","=","admin"),inner("comment.authorId","=",userId)]))))
    .returningAll().executeTakeFirstOrThrow();
  try { await deleteIndexedContent([deleted.id]); } catch(error) { console.error("Vector deletion failed",error); }
  return deleted;
}
