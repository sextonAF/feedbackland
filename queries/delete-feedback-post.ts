import "server-only";
import { db } from "@/db/db";
import { deleteIndexedContent } from "@/lib/cloudflare-vectors";

export async function deleteFeedbackPostQuery({postId,userId,orgId}: {postId:string;userId:string;orgId:string}) {
  const children=await db.selectFrom("comment").innerJoin("feedback","feedback.id","comment.postId").select("comment.id").where("feedback.id","=",postId).where("feedback.orgId","=",orgId).execute();
  const deleted=await db.deleteFrom("feedback")
    .where("id","=",postId)
    .where("orgId","=",orgId)
    .where(eb=>eb.exists(eb.selectFrom("user_org").select("userId")
      .where("userId","=",userId).where("orgId","=",orgId)
      .where(inner=>inner.or([inner("role","=","admin"),inner("feedback.authorId","=",userId)]))))
    .returningAll().executeTakeFirstOrThrow();
  try { await deleteIndexedContent([deleted.id,...children.map(c=>c.id)]); } catch(error) { console.error("Vector deletion failed",error); }
  return deleted;
}
