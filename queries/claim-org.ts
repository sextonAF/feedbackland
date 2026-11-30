import "server-only";
import { db } from "@/db/db";
import { sql } from "kysely";

export async function claimOrgQuery({userId,orgId}: {userId:string;orgId:string}) {
  // The D1 trigger checks unclaimed status and grants admin in one statement.
  await sql`INSERT INTO org_claim_command ("orgId","userId") VALUES (${orgId},${userId})`.execute(db);
  return db.selectFrom("org").selectAll().where("id","=",orgId).executeTakeFirstOrThrow();
}
