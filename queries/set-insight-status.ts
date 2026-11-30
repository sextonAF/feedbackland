import "server-only";
import { db } from "@/db/db";
import { sql } from "kysely";
import type { FeedbackStatus } from "@/lib/typings";

export const setInsightStatusQuery = async ({orgId,insightId,status}: {
  orgId:string;insightId:string;status:FeedbackStatus;
}) => {
  const result=await db.updateTable("feedback").set({status})
    .where("feedback.orgId","=",orgId)
    .where("feedback.id","in",sql<string>`(SELECT j.value FROM insights i, json_each(i.ids) j
      WHERE i.id=${insightId} AND i."orgId"=${orgId})`)
    .executeTakeFirst();
  return {insightId,status,postsUpdated:Number(result.numUpdatedRows ?? 0)};
};
