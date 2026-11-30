"server-only";

import { db } from "@/db/db";
import { sql } from "kysely";
import type {
  FeedbackCategory,
  InsightEffort,
  InsightSignals,
} from "@/lib/typings";

export type InsightWrite = {
  /** Id of the insight this cluster continues, or null when it is new. */
  existingId: string | null;
  title: string;
  description: string;
  ids: string[];
  priority: number;
  reach: number;
  momentum: number;
  upvotes: number;
  commentCount: number;
  category: FeedbackCategory;
  effort: InsightEffort;
  signals: InsightSignals;
};

export type InsightsRunWrite = {
  postsTotal: number;
  postsAnalyzed: number;
  postsClustered: number;
  insightCount: number;
  newInsightCount: number;
  archivedInsightCount: number;
  model: string;
};

/**
 * Writes a generated insights without destroying the previous one.
 *
 * Insights that continue from a previous run are updated in place, which is what
 * keeps an insight's `firstSeenAt` and the deltas attached to it. Insights whose
 * feedback has gone (resolved, declined, or deleted) are archived rather than
 * deleted, so nothing is lost and the run log can report how many dropped off.
 */
export const saveInsightsQuery = async ({
  orgId,
  insights,
  archiveIds,
  run,
}: {
  orgId: string;
  insights: InsightWrite[];
  archiveIds: string[];
  run: InsightsRunWrite;
}) => {
  const payload = JSON.stringify({ insights, archiveIds, run });
  const createdAt = new Date().toISOString();
  await sql`INSERT INTO insight_run_command ("orgId","payload","createdAt")
    VALUES (${orgId},${payload},${createdAt})`.execute(db);
  return true;
};

/** Insights the generator matches against, including archived ones. */
export const getExistingInsightsQuery = async ({ orgId }: { orgId: string }) => {
  return await db
    .selectFrom("insights")
    .select([
      "insights.id",
      "insights.ids",
      "insights.title",
      "insights.priority",
      "insights.reach",
      "insights.isArchived",
      "insights.lastSeenAt",
      "insights.signals",
    ])
    .where("insights.orgId", "=", orgId)
    .execute();
};
