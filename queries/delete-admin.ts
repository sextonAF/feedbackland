import "server-only";
import { db } from "@/db/db";

export async function deleteAdminQuery({adminId,userId,orgId}: {adminId:string;userId:string;orgId:string}) {
  if(adminId===userId) throw new Error("Not authorized to delete admin");
  return db.updateTable("user_org").set({role:"user"})
    .where("userId","=",adminId).where("orgId","=",orgId)
    .where(eb=>eb.exists(eb.selectFrom("user_org as actor").select("actor.userId")
      .where("actor.userId","=",userId).where("actor.orgId","=",orgId).where("actor.role","=","admin")))
    .returningAll().executeTakeFirstOrThrow();
}
