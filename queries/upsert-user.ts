import "server-only";
import { db } from "@/db/db";
import { sql } from "kysely";
import type { UpsertUser } from "@/lib/typings";

export const upsertUserQuery = async (args: UpsertUser) => {
  const {userId,orgSubdomain,name,photoURL}=args;
  const email=args.email.toLowerCase();
  const org=await db.selectFrom("org").selectAll()
    .where("orgSubdomain","=",orgSubdomain).executeTakeFirstOrThrow();
  // Repeated/concurrent sign-ins are safe: the unique keys arbitrate both writes.
  // Never replace an existing administrator role during provisioning.
  const user=await db.insertInto("user").values({id:userId,email,name,photoURL})
    .onConflict(oc=>oc.column("id").doUpdateSet({
      name:sql<string | null>`COALESCE(NULLIF("user"."name",''),excluded."name")`
    })).returningAll().executeTakeFirstOrThrow();
  await db.insertInto("user_org").values({userId,orgId:org.id,role:"user"})
    .onConflict(oc=>oc.columns(["userId","orgId"]).doNothing()).execute();
  const userOrg=await db.selectFrom("user_org").selectAll()
    .where("userId","=",userId).where("orgId","=",org.id).executeTakeFirstOrThrow();
  return {user,userOrg,org};
};
