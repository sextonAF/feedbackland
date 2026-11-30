import "server-only";
import { db } from "@/db/db";

export async function deleteFeedbackPostQuery({postId,userId,orgId}: {postId:string;userId:string;orgId:string}) {
  return db.deleteFrom("feedback")
    .where("id","=",postId)
    .where("orgId","=",orgId)
    .where(eb=>eb.exists(eb.selectFrom("user_org").select("userId")
      .where("userId","=",userId).where("orgId","=",orgId)
      .where(inner=>inner.or([inner("role","=","admin"),inner("feedback.authorId","=",userId)]))))
    .returningAll().executeTakeFirstOrThrow();
}
