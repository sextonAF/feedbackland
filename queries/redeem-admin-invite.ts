import "server-only";
import { db } from "@/db/db";
import { sql } from "kysely";

export async function redeemAdminInviteQuery({adminInviteToken,userId,orgId}: {
  adminInviteToken:string;userId:string;orgId:string;
}) {
  // The trigger verifies the recipient, grants the role and consumes the token atomically.
  await sql`INSERT INTO admin_invite_command ("orgId","userId","token")
    VALUES (${orgId},${userId},${adminInviteToken})`.execute(db);
  return true;
}
