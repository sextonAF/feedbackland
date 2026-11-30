import { z } from "zod/v4";
import { userProcedure } from "@/lib/trpc";
import { upvoteFeedbackPostQuery } from "@/queries/upvote-feedback-post";

export const upvoteFeedbackPost = userProcedure
  .input(
    z.object({
      postId: z.uuid(),
      allowUndo: z.boolean().optional(),
    }),
  )
  .mutation(async ({ input: { postId, allowUndo }, ctx: { userId, orgId } }) => {
    try {
      return await upvoteFeedbackPostQuery({
        userId,
        orgId,
        postId,
        allowUndo,
      });
    } catch (error) {
      throw error;
    }
  });
