import "server-only";
import { sql } from "kysely";
import { db } from "@/db/db";

// One atomic statement. Fail closed when the database cannot enforce the limit.
export async function checkRateLimit({key,limit,windowSeconds}: {
  key:string;limit:number;windowSeconds:number;
}): Promise<{allowed:boolean}> {
  if (!Number.isSafeInteger(windowSeconds) || windowSeconds < 1 ||
      !Number.isSafeInteger(limit) || limit < 1) return {allowed:false};
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowSeconds * 1000).toISOString();
  const stamp = now.toISOString();
  try {
    const result = await sql<{count:number}>`
      INSERT INTO "rate_limit" ("key","count","windowStart")
      VALUES (${key},1,${stamp})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "rate_limit"."windowStart" <= ${cutoff}
          THEN 1 ELSE "rate_limit"."count" + 1 END,
        "windowStart" = CASE WHEN "rate_limit"."windowStart" <= ${cutoff}
          THEN ${stamp} ELSE "rate_limit"."windowStart" END
      RETURNING "count"
    `.execute(db);
    const count = Number(result.rows[0]?.count);
    return {allowed:Number.isFinite(count) && count <= limit};
  } catch (error) {
    console.error("Rate limit check failed", error);
    return {allowed:false};
  }
}
